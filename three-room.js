import * as T from './vendor/three.module.min.js';
import {createDeskDog} from './desk-dog.js';

// Actual 3D objects in a first-person room; low internal resolution is a selectable
// pixel-art rendering style, rather than flattened artwork. All meshes are built in code.
const room=document.getElementById('room');
const old=window.AnthologyRoom;
const V=(x,y,z)=>new T.Vector3(x,y,z);
let renderer;
try{renderer=new T.WebGLRenderer({antialias:false,alpha:false,powerPreference:'low-power'});}catch(e){console.warn('WebGL unavailable; using illustrated fallback',e);}
if(renderer){
const scene=new T.Scene();scene.background=new T.Color('#46372e');
const cam=new T.PerspectiveCamera(56,16/9,.03,30);
const homePos=V(0,2.19,2.12),homeLook=V(0,1.91,-1.02);
const fullViewport=document.body.classList.contains('viewport-fit');
let homeActive=true,viewYaw=0,viewPitch=0;
const baseFov=56,baseAspect=16/9;
function homeFraming(aspect){
  if(!fullViewport)return {pos:homePos.clone(),fov:baseFov};
  const required=2*Math.atan(Math.tan(baseFov*Math.PI/360)*baseAspect/Math.max(.25,aspect))*180/Math.PI;
  const fov=Math.max(baseFov,Math.min(82,required));
  const extra=required>82?Math.min(3.6,(Math.tan(required*Math.PI/360)/Math.tan(fov*Math.PI/360)-1)*3.4):0;
  return {pos:homePos.clone().add(V(0,0,extra)),fov};
}
let goalFov=baseFov;
function setHomeFraming(){
  const frame=homeFraming(cam.aspect);goalPos=frame.pos;goalFov=frame.fov;
  if(!fullViewport){goalLook=homeLook.clone();return;}
  const direction=homeLook.clone().sub(goalPos);
  const spherical=new T.Spherical().setFromVector3(direction);
  // In a tall window the room otherwise sits a little low. Aim down just
  // enough to balance the room's top and bottom surrounding space.
  const balance=Math.min(.074,Math.max(0,1.35-cam.aspect)*.105);
  spherical.theta+=viewYaw;
  spherical.phi=T.MathUtils.clamp(spherical.phi+balance+viewPitch,.3,Math.PI-.3);
  goalLook=goalPos.clone().add(V(0,0,0).setFromSpherical(spherical));
}
function leaveHome(){homeActive=false;goalFov=baseFov;}
let look=homeLook.clone(),goalPos=homePos.clone(),goalLook=homeLook.clone(),goalUp=V(0,1,0),renderMode='32',focusTimer=null;
cam.position.copy(homePos);cam.lookAt(look);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
renderer.domElement.className='room-canvas pixel';renderer.domElement.setAttribute('aria-label','Interactive first-person 3D media desk');
renderer.domElement.setAttribute('tabindex','0');room.querySelector('svg').classList.add('svg-fallback');room.append(renderer.domElement);room.classList.add('three-ready');
const clickable=[],mediaMeshes={books:[],music:[],movies:[],games:[],art:[]},collections={};
const contents={};let lightOn=true,activeScreen=null,selectedProp=null,bookOpen=null,propProgress=0,focusFollow=null;
const screenSelections={};
const motion=matchMedia('(prefers-reduced-motion: reduce)').matches;
function group(parent=scene,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
function mat(color,rough=.75,metal=0,extra={}){return new T.MeshStandardMaterial({color,roughness:rough,metalness:metal,...extra});}
const dark=mat('#242727',.6),charcoal=mat('#171c20',.65),black=mat('#0b1215',.52),metal=mat('#555551',.48,.45),cream=mat('#d3c3a2'),paper=mat('#ece0c3'),warm=mat('#b67b49'),green=mat('#2c5b50');
function texture(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.NearestFilter;tex.minFilter=T.LinearMipmapLinearFilter;return tex;}
function woodTexture(){return texture(512,128,(c,w,h)=>{c.fillStyle='#79513a';c.fillRect(0,0,w,h);let seed=44;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};for(let i=0;i<400;i++){const y=rand()*h;c.strokeStyle=i%3?'rgba(42,24,13,.16)':'rgba(218,156,93,.16)';c.beginPath();c.moveTo(0,y);c.bezierCurveTo(w*.25,y+rand()*5,w*.75,y-rand()*6,w,y+rand()*2);c.stroke();}for(let i=0;i<4;i++){const x=rand()*w,y=rand()*h;c.strokeStyle='#4b312b55';c.beginPath();c.ellipse(x,y,26,3,0,0,Math.PI*2);c.stroke();}});}
const woodMap=woodTexture();woodMap.wrapS=woodMap.wrapT=T.RepeatWrapping;woodMap.repeat.set(2,2);
const deskMat=mat('#c7a58c',.72,0,{map:woodMap});const shelfMat=mat('#745641',.78,0,{map:woodMap});
function mesh(parent,geo,m,x,y,z,cast=true){let a=new T.Mesh(geo,m);a.position.set(x,y,z);a.castShadow=cast;a.receiveShadow=true;parent.add(a);return a;}
function box(parent,w,h,d,x,y,z,m,cast=true){return mesh(parent,new T.BoxGeometry(w,h,d),m,x,y,z,cast);}
function cyl(parent,r1,r2,h,x,y,z,m,n=20){return mesh(parent,new T.CylinderGeometry(r1,r2,h,n),m,x,y,z);}
function sphere(parent,r,x,y,z,m,sx=1,sy=1,sz=1){const a=mesh(parent,new T.SphereGeometry(r,16,10),m,x,y,z);a.scale.set(sx,sy,sz);return a;}
function bar(parent,a,b,r,m){const d=b.clone().sub(a);const c=mesh(parent,new T.CylinderGeometry(r,r,d.length(),12),m,...a.clone().add(b).multiplyScalar(.5).toArray());c.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return c;}
function mark(g,k,id){g.userData.media=k;if(id)g.userData.entry=id;clickable.push(g);return g;}
function labelTexture(title,sub,bg='#172d36'){return texture(256,120,(c,w,h)=>{c.fillStyle=bg;c.fillRect(0,0,w,h);c.fillStyle='#e8d9b9';c.font='bold 19px Georgia';c.fillText(String(title).slice(0,23),10,45);c.fillStyle='#cab891';c.font='12px monospace';c.fillText(String(sub||'').slice(0,27),10,73);});}
function plane(parent,w,h,x,y,z,material){return mesh(parent,new T.PlaneGeometry(w,h),material,x,y,z,false);}
function frontLabel(parent,w,h,x,y,z,title,c='#182c2b',sub=''){return plane(parent,w,h,x,y,z,new T.MeshBasicMaterial({map:labelTexture(title,sub,c)}));}
const ambient=new T.HemisphereLight('#e3bca0','#44332e',.78);scene.add(ambient);
const mainLight=new T.DirectionalLight('#f8bd8a',.47);mainLight.position.set(-3.5,6,4.2);mainLight.castShadow=true;mainLight.shadow.mapSize.set(1536,1536);mainLight.shadow.camera.left=-5;mainLight.shadow.camera.right=5;mainLight.shadow.camera.top=5;mainLight.shadow.camera.bottom=-4;mainLight.shadow.bias=-.0003;mainLight.shadow.normalBias=.024;scene.add(mainLight);
const bounce=new T.PointLight('#8cb0bf',5,11,2);bounce.position.set(5,3.4,4);scene.add(bounce);
const wall=mat('#b58b6e',.97),floor=mat('#615044');
box(scene,12,5,.16,0,2.2,-2.27,wall);box(scene,12,.15,11,0,-.075,0,floor);
box(scene,.15,5,7,-5.2,2.1,.8,mat('#a4775e'));box(scene,.15,5,7,5.2,2.1,.8,mat('#a4775e'));
if(fullViewport){box(scene,20,.12,22,0,-.18,3,floor,false);box(scene,12,.12,15,0,4.70,3,mat('#82624d'),false);box(scene,.15,5,11,-5.2,2.1,7.8,mat('#a4775e'),false);box(scene,.15,5,11,5.2,2.1,7.8,mat('#a4775e'),false);}
// Worn woven rug beneath the chair: muted terracotta, olive and cream
// with a small repeating geometric border and visible short fringe.
const rug=group(scene,-.20,.012,.91);rug.rotation.y=-.025;rug.scale.set(1.20,1,1);
const rugTexture=texture(768,512,(c,w,h)=>{
 c.fillStyle='#80513e';c.fillRect(0,0,w,h);
 c.fillStyle='#a16b4e';c.fillRect(13,13,w-26,h-26);c.fillStyle='#414b3e';c.fillRect(23,23,w-46,h-46);
 c.strokeStyle='#ccb38b';c.lineWidth=4;c.strokeRect(30,30,w-60,h-60);
 c.fillStyle='#996a52';c.fillRect(48,48,w-96,h-96);c.fillStyle='#4c5b4d';c.fillRect(64,64,w-128,h-128);
 const diamond=(x,y,rx,ry,fill)=>{c.fillStyle=fill;c.beginPath();c.moveTo(x,y-ry);c.lineTo(x+rx,y);c.lineTo(x,y+ry);c.lineTo(x-rx,y);c.closePath();c.fill();};
 for(let y=112;y<h-63;y+=72)for(let x=104;x<w-63;x+=88){diamond(x,y,30,23,'#9b6a50');diamond(x,y,20,15,'#d0ae80');diamond(x,y,11,8,'#465347');}
 for(let x=45;x<w-30;x+=29){diamond(x,40,11,7,'#c7aa78');diamond(x,h-40,11,7,'#c7aa78');}
 for(let y=38;y<h-25;y+=29){diamond(40,y,7,11,'#c7aa78');diamond(w-40,y,7,11,'#c7aa78');}
 let seed=192;for(let i=0;i<18000;i++){seed=(seed*1664525+1013904223)>>>0;const x=seed%w;seed=(seed*1664525+1013904223)>>>0;const y=seed%h;c.fillStyle=i%3===0?'#efd6ad18':'#28282115';c.fillRect(x,y,1+(i%4),1);}
});
box(rug,3.76,.020,2.66,0,0,0,mat('#76624b',1));
const rugTop=plane(rug,3.73,2.63,0,.011,0,mat('#ffffff',1,0,{map:rugTexture}));rugTop.rotation.x=-Math.PI/2;
const tassel=mat('#b59c74',1);for(let i=0;i<100;i++)for(const side of [-1,1]){
 const x=-1.83+i*.037, z=side*(1.34+((i*7)%6)*.006);
 const strand=box(rug,.013,.009,.075,x,-.001,z,tassel);strand.rotation.y=(i%7-3)*.035;
}
const slats=group(),slatBacking=mat('#22201f'),slatWoods=['#7a4b2d','#a06c41','#8b5b37'].map(c=>mat(c,.77));
const slatWood=i=>slatWoods[i%5===0?0:i%3===0?1:2];
// Continuous acoustic panelling from the existing rear accent wall around
// the right-hand corner, including the full floor-plant alcove.
box(slats,4.425,4.5,.055,2.9125,2.25,-2.145,slatBacking);
for(let i=0;i<47;i++)box(slats,.065,4.5,.063,.72+i*.095,2.25,-2.09,slatWood(i));
box(slats,.055,4.5,6.40,5.10,2.25,1.08,slatBacking);
for(let i=0;i<67;i++)box(slats,.063,4.5,.065,5.045,2.25,-2.06+i*.095,slatWood(i+47));
box(slats,.025,4.5,.02,.70,2.25,-2.03,new T.MeshBasicMaterial({color:'#d69a55'}));
// A loose, warm string of tiny pixie lights along the ceiling perimeter
// and a few gently draped ceiling runs. Individual bulbs hang from the wire.
const pixies=group(),pixieWire=mat('#493b2b',.92),pixieBulbMat=new T.MeshBasicMaterial({color:'#ffcf89'});
const pixiePositions=[],pixieBulbSizes=[];
function pixieStrand(anchors,sag,spacing){
 for(let span=0;span<anchors.length-1;span++){
  const a=anchors[span],b=anchors[span+1],length=a.distanceTo(b),droop=sag*(.47+.93*(.5+.5*Math.sin(span*2.83+a.x*1.7+a.z*.8)));
  const point=t=>a.clone().lerp(b,t).add(V(0,-Math.sin(Math.PI*t)*droop*(1+.25*Math.sin(2*Math.PI*t+span)),0));
  const curve=new T.CatmullRomCurve3(Array.from({length:13},(_,i)=>point(i/12)));
  const wire=mesh(pixies,new T.TubeGeometry(curve,28,.0045,5,false),pixieWire,0,0,0,false);
  const count=Math.max(3,Math.round(length/spacing));
  for(let i=0;i<count;i++){
   const t=(i+.45+Math.sin(i*2.7+span)*.32)/count,root=point(t),drop=.023+.054*(.5+.5*Math.sin(i*4.31+span*2.6));
   const tip=root.clone().add(V(Math.sin(i*1.4)*.018,-drop,Math.cos(i*1.7)*.015));
   const pin=bar(pixies,root,tip,.0045,pixieWire);pin.castShadow=false;
   pixiePositions.push(tip);pixieBulbSizes.push(.009+(i%3)*.002);
  }
 }
}
// Fastened to the upper wall, with the wires deliberately not ruler-straight.
pixieStrand([V(-5.04,4.52,3.0),V(-5.04,4.36,1.51),V(-5.04,4.54,-.43),V(-5.04,4.52,-2.01)],.27,.24);
pixieStrand([V(-5.04,4.52,-2.01),V(-3.56,4.40,-2.01),V(-1.06,4.57,-2.01),V(.47,4.46,-2.01),V(3.08,4.55,-2.01),V(5.0,4.52,-2.01)],.28,.26);
pixieStrand([V(5.0,4.52,-2.01),V(4.98,4.41,-.85),V(4.98,4.56,1.60),V(4.98,4.49,3.1)],.26,.25);
if(fullViewport){
 // The ceiling runs are farther back so the front-facing desk remains uncluttered.
 pixieStrand([V(-4.98,4.50,.85),V(-2.46,4.62,.52),V(.10,4.57,.75),V(2.65,4.60,.52),V(4.98,4.51,.28)],.23,.30);
 pixieStrand([V(-5.0,4.52,2.50),V(-2.44,4.60,2.10),V(.16,4.60,2.37),V(2.47,4.57,2.04),V(4.98,4.52,1.72)],.22,.32);
}
const pixieBulbs=new T.InstancedMesh(new T.SphereGeometry(1,8,6),pixieBulbMat,pixiePositions.length);
const bulbMatrix=new T.Matrix4(),bulbQuat=new T.Quaternion();
pixiePositions.forEach((p,i)=>{const r=pixieBulbSizes[i];bulbMatrix.compose(p,bulbQuat,V(r,r*1.45,r));pixieBulbs.setMatrixAt(i,bulbMatrix);});
pixies.add(pixieBulbs);
const pixieGlowTex=texture(64,64,(c,w,h)=>{
 const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
 g.addColorStop(0,'#fff0bdff');g.addColorStop(.12,'#ffe09cd9');g.addColorStop(.35,'#ffa94b50');g.addColorStop(1,'#ff922500');
 c.fillStyle=g;c.fillRect(0,0,w,h);
});
const pixieGlowGeo=new T.BufferGeometry();pixieGlowGeo.setAttribute('position',new T.Float32BufferAttribute(pixiePositions.flatMap(p=>p.toArray()),3));
const pixieGlow=new T.Points(pixieGlowGeo,new T.PointsMaterial({map:pixieGlowTex,color:'#ffc77d',size:.135,sizeAttenuation:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.85}));pixies.add(pixieGlow);
const pixieAmbient=[[-3.2,4.29,-.6],[0,4.32,-1.7],[3.3,4.31,-.6]].map(([x,y,z])=>{
 const light=new T.PointLight('#ffc17d',.65,3.5,1.5);light.position.set(x,y,z);scene.add(light);return light;
});
function setPixies(on){pixieBulbMat.color.set(on?'#ffcf89':'#6f6657');pixieGlow.visible=on;pixieAmbient.forEach(l=>{l.intensity=on?.65:0;});}
// Rerender the art itself at a distinct native resolution, not merely
// the room framebuffer. 16-bit uses a reduced RGB565 palette.
const wallArtTextures=[];
function paintWallTexture(record){
 if(!record.image.complete||!record.image.naturalWidth)return;
 const {material,image,ratio,type,crop,gamma}=record;
 const mode=renderMode;
 const w=mode==='16'?(crop?64:48):mode==='32'?(crop?144:108):480;
 const h=Math.round(w*ratio);
 const map=texture(w,h,(ctx,W,H)=>window.AnthologyArtRasterize(ctx,image,W,H,mode,crop,gamma));
 if(mode==='smooth'){map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;}
 else{map.magFilter=T.NearestFilter;map.minFilter=T.NearestFilter;map.generateMipmaps=false;}
 material.map?.dispose();material.map=map;material.color.set('#ffffff');if(crop&&material.emissive){material.emissive.set('#ffffff');material.emissiveMap=map;material.emissiveIntensity=allLightOn?.22:0;}material.needsUpdate=true;
}
function registerWallTexture(material,source,ratio,type,crop=null,gamma=1){
 const image=new Image(),record={material,image,ratio,type,crop,gamma};wallArtTextures.push(record);image.onload=()=>paintWallTexture(record);image.src=crop?source:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(source);
}
function refreshWallTextures(){clearHover();wallArtTextures.forEach(paintWallTexture);}
// Solid, overlapping poster placeholders, with paper edges and pin tape.
const posters=group();
[[-3.98,2.73,1.24,1.78,-.055,'#465b70'],[-3.25,3.19,1.10,1.61,-.085,'#2c251d'],[-2.22,3.31,.98,1.48,.065,'#9b664b'],[-1.18,3.25,1.21,1.41,-.05,'#b49d79'],[-.22,3.29,1.13,1.56,.06,'#51656d'],[-3.23,1.94,1.06,1.24,-.045,'#849279'],[-2.70,2.63,1.41,.82,-.037,'#9b9471'],[-1.83,2.65,.94,1.18,.06,'#744e42'],[-.83,2.58,1.06,.81,-.075,'#7a8672'],[.24,2.40,.79,1.22,.03,'#a47f58']].forEach(([x,y,w,h,r,c],i)=>{
  // The paper dimensions follow the actual source aspect ratio; preserve the
  // same collage centers, rotations and wall-aligned depth.
  const artIndex=[0,1,2,4,3,5][i],art=window.AnthologyPosters?.[artIndex],reference=window.AnthologyPosterRefs?.[artIndex];
  if(reference){
    const ratio=reference.crop[3]/reference.crop[2];
    if(ratio===1){h=Math.min(w,h);}
    w=(h-.035)/ratio+.035;
  }
  const g=group(posters,x,y,i<5?-2.171+i*.0028:i===5?-2.173:-2.186+(i-5)*.0028);g.rotation.z=r;
  box(g,w+.012,h+.012,.0014,0,0,0,paper);box(g,w,h,.0007,0,0,.0011,mat(c));box(g,.17,.045,.0008,0,h/2-.012,.002,mat('#bca888',.9));
  if(art||reference){
    const pm=mat('#ffffff',.92),ratio=reference?reference.crop[3]/reference.crop[2]:1.5;
    plane(g,w-.035,h-.035,0,0,.0017,pm);
    registerWallTexture(pm,reference?.path||art,ratio,'poster',reference?.crop||null,reference?.gamma||1);
  }

});
// Framed atlas on the right acoustic wall; its pin positions are drawn
// from the same private collection as the interactive close-up map.
const mapBoard=group(scene,4.975,3.02,.45);mapBoard.rotation.y=-Math.PI/2;
const mapW=3.36,mapH=1.68;
const mapMount=mat('#d9c8a2',.95),tackMat=mat('#a7744d',.5,.3),mapPinMat=mat('#c5362c',.35),mapPinStem=mat('#7a2525',.55);
// A thin unframed, pinned paper sheet with tiny corner tacks.
box(mapBoard,mapW+.015,mapH+.015,.008,0,0,.043,mapMount);
for(const x of [-mapW/2+.055,mapW/2-.055])for(const y of [-mapH/2+.055,mapH/2-.055])mesh(mapBoard,new T.SphereGeometry(.016,9,7),tackMat,x,y,.068);
const mapPinGroup=group(mapBoard);const travelPinGeo=new T.SphereGeometry(.031,12,8),travelStemGeo=new T.CylinderGeometry(.008,.008,.042,8);
const mapBoardMat=new T.MeshBasicMaterial({color:'#7894a0'});plane(mapBoard,mapW,mapH,0,0,.052,mapBoardMat);
mapBoard.userData.action='travel';clickable.push(mapBoard);
let boardPins=[],boardSignature='',mapLoaded=false;
function drawTravelBoard(pins=boardPins,force=false){
 boardPins=pins;const signature=JSON.stringify(pins)+renderMode;if(!mapLoaded||(!force&&signature===boardSignature))return;
 boardSignature=signature;mapPinGroup.clear();for(const pin of pins){const x=pin.lon/180*mapW/2,y=pin.lat/90*mapH/2;const stem=mesh(mapPinGroup,travelStemGeo,mapPinStem,x,y,.074);stem.rotation.x=Math.PI/2;mesh(mapPinGroup,travelPinGeo,mapPinMat,x,y,.102);}const w=renderMode==='16'?256:renderMode==='32'?512:1024;
 mapBoardMat.map?.dispose();mapBoardMat.map=texture(w,w/2,(c,W,H)=>window.AnthologyTravel.draw(c,W,H,[]));if(renderMode==='smooth'){mapBoardMat.map.magFilter=T.LinearFilter;mapBoardMat.map.minFilter=T.LinearMipmapLinearFilter;}else{mapBoardMat.map.magFilter=T.NearestFilter;mapBoardMat.map.minFilter=T.NearestFilter;mapBoardMat.map.generateMipmaps=false;}mapBoardMat.color.set('#ffffff');mapBoardMat.needsUpdate=true;
}
window.AnthologyTravel.load().then(()=>{mapLoaded=true;drawTravelBoard(boardPins,true);}).catch(()=>{});
// Taller worktop, with all desktop objects and their animations sharing
// a single coordinate system. Scale around the rear edge to keep wall clearance.
const deskY=.91,worktopY=1.12,deskScale=1.06;
const deskSpace=group(scene,0,worktopY-deskY*deskScale,1.8*(deskScale-1));
deskSpace.scale.setScalar(deskScale);
const deskWorld=p=>deskSpace.localToWorld(p.clone());
box(deskSpace,7.1,.145,2.30,0,deskY-.073,-.80,deskMat);
box(deskSpace,7.12,.075,.045,0,.856,.37,mat('#60402d'));
const legHeight=worktopY-.145*deskScale;
for(const x of [-3.25,3.25]){
 const front=deskWorld(V(x,0,.18)),rear=deskWorld(V(x,0,-1.78));
 box(scene,.11*deskScale,legHeight,.12*deskScale,front.x,legHeight/2,front.z,dark);
 box(scene,.11*deskScale,legHeight,.12*deskScale,rear.x,legHeight/2,rear.z,dark);
 box(scene,.12*deskScale,.09*deskScale,1.85*deskScale,front.x,.15,(front.z+rear.z)/2,dark);
}
const deskDog=createDeskDog(scene,motion);
// Small fuzzy blue squeaky toy abandoned beside the dog's bed, face upward.
{
 const toy=group(scene,2.63,.018,.52);toy.rotation.y=-.57;
 const fuzzy=texture(96,96,(c,w,h)=>{c.fillStyle='#b2b2b2';c.fillRect(0,0,w,h);let seed=13;for(let i=0;i<2300;i++){seed=(seed*1664525+1013904223)>>>0;const x=seed%w;seed=(seed*1664525+1013904223)>>>0;const y=seed%h;c.fillStyle=i%3?'#74747485':'#efefef95';c.fillRect(x,y,1+(i%3),1+(i%2));}});
 const blue=mat('#236da2',.98,0,{map:fuzzy,bumpMap:fuzzy,bumpScale:.009}),blueHead=mat('#398cc4',.98,0,{map:fuzzy,bumpMap:fuzzy,bumpScale:.008}),navy=mat('#111c25',.9),teeth=mat('#eadbb8',.95);
 sphere(toy,1,0,.044,.028,blue,.062,.040,.113);sphere(toy,1,0,.058,-.104,blueHead,.080,.058,.081);
 for(const side of [-1,1]){
   const ear=sphere(toy,1,side*.076,.042,-.145,blue,.044,.028,.031);ear.rotation.y=side*.32;
   const arm=sphere(toy,1,side*.076,.036,-.019,blue,.045,.026,.030);arm.rotation.y=side*.22;
   sphere(toy,1,side*.053,.033,.135,blue,.040,.025,.029);
   sphere(toy,1,side*.026,.108,-.151,navy,.011,.004,.009);
 }
 sphere(toy,1,0,.115,-.111,navy,.034,.013,.025);
 sphere(toy,1,0,.101,-.067,navy,.051,.008,.019);
 // Individual stitches on the grin, matching the reference's comical teeth.
 for(let i=0;i<7;i++){const x=(i-3)*.0125;const t=sphere(toy,1,x,.107,-.067-Math.abs(i-3)*.0018,teeth,.0061,.0039,.012-Math.abs(i-3)*.0015);t.rotation.y=(i-3)*.06;}
}

// Soft reflected light from the floor makes the dog's dark coat legible.
const dogBounce=new T.PointLight('#dcba91',1.25,2.6,1.8);dogBounce.position.set(1.55,.43,.87);scene.add(dogBounce);
function shelf(x,y,w){const g=group(scene,x,y,-1.85);box(g,w,.10,.64,0,0,0,shelfMat);for(const i of [-1,1])box(g,.09,.23,.08,i*(w*.36),-.13,-.22,dark);mark(g,'books');return g;}
const shelves=[shelf(-2.05,2.68,2.95),shelf(1.38,3.28,3.13)];
// Vintage orange dome lamp: weighted base, slim upright brass stem and curved neck.
const lamp=group(scene,-3.98,0,-1.18),lampMetal=mat('#a77a48',.43,.52),lampBase=mat('#805339',.64,.16);lamp.rotation.y=-.54;lamp.scale.y=1.10;
cyl(lamp,.145,.17,.045,0,.024,0,lampBase,32);cyl(lamp,.126,.139,.018,0,.054,0,lampMetal,32);
bar(lamp,V(0,.062,0),V(0,2.10,0),.014,lampMetal);
for(const y of [.38,.86,1.40,1.95])cyl(lamp,.021,.021,.023,0,y,0,lampMetal,16);
const neck=new T.CubicBezierCurve3(V(0,2.10,0),V(0,2.56,.02),V(.70,2.65,.13),V(1.58,2.65,.18));
mesh(lamp,new T.TubeGeometry(neck,36,.014,10,false),lampMetal,0,0,0);
bar(lamp,V(1.56,2.65,.18),V(1.56,2.55,.18),.012,lampMetal);
const shade=group(lamp,1.56,2.43,.18),orangeShell=mat('#e97b21',.32,.07,{emissive:'#d55008',emissiveIntensity:.46,side:T.DoubleSide});
shade.scale.set(2.12,1.80,2.12);shade.rotation.x=-.26;shade.rotation.z=.15;
const shadeProfile=[[.03,.09],[.075,.082],[.121,.057],[.151,.018],[.157,-.027],[.151,-.059],[.141,-.071],[.133,-.068],[.143,-.042],[.128,.017],[.07,.065],[.03,.074]].map(([x,y])=>new T.Vector2(x,y));
mesh(shade,new T.LatheGeometry(shadeProfile,40),orangeShell,0,0,0);
cyl(shade,.034,.034,.038,0,.097,0,lampMetal,20);
const glowing=new T.MeshBasicMaterial({color:'#ffd28a'});cyl(shade,.133,.133,.007,0,-.065,0,glowing,32);
const taskLight=new T.SpotLight('#ff952f',42,4.5,Math.PI/3,.85,1.65);taskLight.position.set(-2.74,2.53,-.22);taskLight.target.position.copy(deskWorld(V(-2.48,.92,.03)));scene.add(taskLight,taskLight.target);
const lampWash=new T.PointLight('#ff8427',11,2.7,1.65);lampWash.position.set(-2.74,2.46,-.42);scene.add(lampWash);
lamp.userData.action='lamp';clickable.push(lamp);
// Basketball-hoop inspired wastebasket from the reference: open woven
// cream lattice, vivid orange lip, and a few softly crumpled paper balls.
const wastebasket=group(scene,-4.29,0,-.12);
wastebasket.rotation.y=.15;
const basketCream=mat('#e0d4b9',.78),basketOrange=mat('#e26419',.55);
const basketHeight=.62,bottomR=.225,topR=.285;
cyl(wastebasket,bottomR+.02,bottomR+.015,.038,0,.019,0,basketCream,40);
const basketRim=[[topR-.014,basketHeight-.05],[topR+.028,basketHeight-.05],[topR+.032,basketHeight+.008],[topR+.025,basketHeight+.019],[topR-.016,basketHeight+.019],[topR-.014,basketHeight-.05]].map(([x,y])=>new T.Vector2(x,y));
mesh(wastebasket,new T.LatheGeometry(basketRim,48),basketOrange,0,0,0);
const rimFoot=mesh(wastebasket,new T.TorusGeometry(bottomR,.017,8,40),basketCream,0,.042,0);rimFoot.rotation.x=Math.PI/2;
for(const sign of [-1,1])for(let i=0;i<12;i++){
 const pts=Array.from({length:26},(_,j)=>{
  const t=j/25, y=.042+t*(basketHeight-.085),r=bottomR+(topR-bottomR)*t;
  const a=i*Math.PI*2/12+sign*t*Math.PI*.70;
  return V(Math.cos(a)*r,y,Math.sin(a)*r);
 });
 mesh(wastebasket,new T.TubeGeometry(new T.CatmullRomCurve3(pts),32,.0135,7,false),basketCream,0,0,0);
}
const crumpleMats=['#e8ddc5','#d0c6b4','#e0d7c5'].map(c=>mat(c,.98,0,{flatShading:true}));
function crumpledPaper(parent,x,y,z,size,index){
 const geo=new T.IcosahedronGeometry(size,2),pos=geo.attributes.position;
 for(let i=0;i<pos.count;i++){
  const a=V(pos.getX(i),pos.getY(i),pos.getZ(i));
  const k=.84+.15*Math.sin(a.x*79+a.y*33+a.z*61+index*2.1)+.09*Math.cos(a.z*119-a.x*47+index);
  a.multiplyScalar(k);pos.setXYZ(i,a.x,a.y,a.z);
 }
 geo.computeVertexNormals();const wad=mesh(parent,geo,crumpleMats[index%3],x,y,z);
 wad.scale.set(1.1,.75,.94);wad.rotation.set(index*.71,index*1.42,index*.23);
 return wad;
}
for(let i=0;i<13;i++){
 const level=Math.floor(i/4),a=i*2.399, r=.08+(i%3)*.035;
 crumpledPaper(wastebasket,Math.cos(a)*r,.12+level*.125,Math.sin(a)*r,.105+(i%3)*.014,i);
}
crumpledPaper(wastebasket,-.28,.075,.31,.105,14);
crumpledPaper(wastebasket,.23,.060,.32,.085,15);
// Crumpled cotton socks on the exposed floor between the rug and wastebasket.
{
 const sockMat=mat('#ffffff',.99,0,{vertexColors:true,side:T.DoubleSide});
 function droppedSock(x,z,yaw,seed){
   const g=group(scene,x,.004,z);g.rotation.y=yaw;
   const shape=[[-.19,.026,.013,.019],[-.155,.032,.058,.026],[-.090,.024,.068,.017],[-.02,.030,.065,.022],[.048,.046,.074,.035],[.118,.034,.059,.025],[.176,.022,.056,.014],[.216,.027,.062,.016]];
   const verts=[],colors=[],indices=[],n=20;
   for(let j=0;j<shape.length;j++){
     const [s,y,r,h]=shape[j],bend=j<4?0:(j-3)*.020,prev=shape[Math.max(0,j-1)][0],next=shape[Math.min(shape.length-1,j+1)][0];
     for(let i=0;i<n;i++){const a=i/n*Math.PI*2,fold=1+.11*Math.sin(a*3+seed+j*.8)+.06*Math.sin(a*6-j*1.9);const dx=r*Math.cos(a)*fold;
       verts.push(bend+dx,Math.max(.006,y+h*Math.sin(a)*fold+.004*Math.cos(a*5+seed+j)),s+(j>3?-.15*dx:0));
       const grey=j<2||(j===4&&Math.cos(a)>.26);const col=new T.Color(grey?'#999c9a':'#dad9d0');col.multiplyScalar(.90+.075*Math.sin(i*2.8+j*4.3+seed)+.034*Math.cos(i*3.7+j));colors.push(col.r,col.g,col.b);
     }
   }
   for(let j=0;j<shape.length-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n,c=(j+1)*n+i,d=(j+1)*n+(i+1)%n;indices.push(a,b,c,b,d,c);}
   const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(verts,3));geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.setIndex(indices);geom.computeVertexNormals();mesh(g,geom,sockMat,0,0,0);
   const cuff=mat('#bcbfb7',.98),opening=mat('#777a75',.99);
   const lip=mesh(g,new T.TorusGeometry(.055,.006,5,22),cuff,.080,.026,.216);lip.scale.y=.27;lip.rotation.y=-.15;
   const hole=mesh(g,new T.CircleGeometry(.049,22),opening,.080,.026,.215);hole.scale.y=.28;
   for(let i=0;i<7;i++){const xx=.080+(i-3)*.013;const ridge=box(g,.003,.002,.028,xx,.038-(Math.abs(i-3)*.001),.195,cuff);ridge.rotation.y=.15;}
 }
 droppedSock(-3.02,.94,1.05,3);droppedSock(-2.85,1.18,-.50,8);
}

// A glimpse of a real bedroom: the foot of an unmade bed along the
// left wall, a rounded padded mattress, and loosely draped textiles.
const bedroomBed=group(scene,-3.76,0,3.63);bedroomBed.scale.x=1.28;
// Subtle cool ambient bounce preserves the bedding's blue under the warm lamp.
const bedFill=new T.PointLight('#b5d1ff',3.4,2.8,1.7);bedFill.position.set(-3.40,2.1,3.31);scene.add(bedFill);
const bedFrame=mat('#73513d',.75,0,{map:woodMap}),mattressMat=mat('#c4b8a1',.90);
function roundedBox(parent,w,h,d,r,x,y,z,material){
 const geo=new T.BoxGeometry(w,h,d,8,5,12),v=geo.attributes.position;
 const inner=V(w/2-r,h/2-r,d/2-r);
 for(let i=0;i<v.count;i++){
  const p=V(v.getX(i),v.getY(i),v.getZ(i));
  const q=V(T.MathUtils.clamp(p.x,-inner.x,inner.x),T.MathUtils.clamp(p.y,-inner.y,inner.y),T.MathUtils.clamp(p.z,-inner.z,inner.z));
  p.sub(q).normalize().multiplyScalar(r).add(q);v.setXYZ(i,p.x,p.y,p.z);
 }
 geo.computeVertexNormals();return mesh(parent,geo,material,x,y,z);
}
// Red lacquered two-column, four-tier floor bookcase, based on the reference.
// It sits directly below the paper travel atlas, alongside the floor fig.
const floorBookcase=mark(group(scene,4.64,0,1.35),'books');floorBookcase.rotation.y=-Math.PI/2;
const caseW=3.10,caseH=1.50,caseDepth=.70,caseRail=.068,caseBottom=.085,caseRow=(caseH-5*caseRail)/4,caseBay=(caseW-3*caseRail)/2;
const lacquer=mat('#9d302b',.62,.04),backRed=mat('#772820',.86),plinthRed=mat('#5a2925',.78);
function cubbyOutline(target,x0,y0,w,h,r){target.moveTo(x0+r,y0);target.lineTo(x0+w-r,y0);target.quadraticCurveTo(x0+w,y0,x0+w,y0+r);target.lineTo(x0+w,y0+h-r);target.quadraticCurveTo(x0+w,y0+h,x0+w-r,y0+h);target.lineTo(x0+r,y0+h);target.quadraticCurveTo(x0,y0+h,x0,y0+h-r);target.lineTo(x0,y0+r);target.quadraticCurveTo(x0,y0,x0+r,y0);target.closePath();}
const caseShape=new T.Shape();cubbyOutline(caseShape,-caseW/2,0,caseW,caseH,.09);
const floorCubby=[];for(let row=0;row<4;row++)for(let col=0;col<2;col++){const x=-caseW/2+caseRail+col*(caseBay+caseRail),y=caseRail+row*(caseRow+caseRail);const hole=new T.Path();cubbyOutline(hole,x,y,caseBay,caseRow,row===0||row===3?.033:.015);caseShape.holes.push(hole);floorCubby.push({x,y:y+caseBottom,w:caseBay,h:caseRow});}
mesh(floorBookcase,new T.ExtrudeGeometry(caseShape,{depth:caseDepth-.045,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.009,bevelThickness:.009,curveSegments:6}),lacquer,0,caseBottom,-caseDepth/2);
roundedBox(floorBookcase,caseW-.026,caseH-.026,.042,.019,0,caseBottom+caseH/2,-caseDepth/2-.015,backRed);
roundedBox(floorBookcase,caseW-.08,.075,caseDepth-.055,.022,0,.045,-.015,plinthRed);
// Wide five-tier opal-glass bubble lamp on the far-right top of the bookcase.
const bubbleLamp=group(floorBookcase,1.04,caseBottom+caseH+.012,.045);bubbleLamp.userData.action='bubblelamp';clickable.push(bubbleLamp);
const bubbleGlass=mat('#e99035',.24,.015,{emissive:'#ff7c18',emissiveIntensity:.54,side:T.DoubleSide}),bubbleRim=mat('#ffab48',.32,.015,{emissive:'#ff9e36',emissiveIntensity:.64}),bubbleBase=mat('#bf7334',.52,.10),bubbleCord=mat('#4d2c1b',.85);
const bubbleHeight=.58,bubbleProfile=[new T.Vector2(0,.004),new T.Vector2(.176,.004)];
for(let tier=0;tier<5;tier++)for(let i=0;i<=14;i++){if(tier&&i===0)continue;const t=i/14,y=.016+(tier+t)*.1115;const radius=(.179+.057*(.5-.5*Math.cos(Math.PI*2*t)))*(1-.045*tier/4);bubbleProfile.push(new T.Vector2(radius,y));}
bubbleProfile.push(new T.Vector2(.173,bubbleHeight-.002),new T.Vector2(.142,bubbleHeight+.002),new T.Vector2(.136,bubbleHeight-.038),new T.Vector2(.128,bubbleHeight-.055));
mesh(bubbleLamp,new T.LatheGeometry(bubbleProfile,56),bubbleGlass,0,0,0);
const glassLip=mesh(bubbleLamp,new T.TorusGeometry(.151,.012,10,48),bubbleRim,0,bubbleHeight-.004,0);glassLip.rotation.x=Math.PI/2;
cyl(bubbleLamp,.129,.129,.008,0,bubbleHeight-.052,0,bubbleRim,40);
cyl(bubbleLamp,.167,.176,.024,0,.012,0,bubbleBase,40);
const bubblePoint=new T.PointLight('#ff982c',4.8,2.7,1.9);bubblePoint.position.set(0,.29,-.045);bubbleLamp.add(bubblePoint);
const cord=new T.CatmullRomCurve3([V(.13,.015,-.10),V(.19,.017,-.19),V(.28,.016,-.22),V(.36,.017,-.28),V(.39,.012,-.31)]);mesh(bubbleLamp,new T.TubeGeometry(cord,24,.007,6,false),bubbleCord,0,0,0,false);
let bubbleOn=true;function setBubbleOn(on){bubbleOn=on;bubbleGlass.emissiveIntensity=on?.54:0;bubbleRim.emissiveIntensity=on?.64:0;bubblePoint.intensity=on?4.8:0;}
// Two slightly staggered tabletop frames on the left end of the media case.
const shelfFrameBlack=mat('#211f20',.62),shelfFrameMat=mat('#e0d6c3',.89);
function shelfPhotoFrame(index,x,z,w,h,yaw,tilt){
  const root=group(floorBookcase,x,caseBottom+caseH+.018,z);root.rotation.y=yaw;
  const face=group(root,0,.005,0);face.rotation.x=-tilt;
  box(face,w,h,.035,0,h/2,0,shelfFrameBlack);
  box(face,w-.048,h-.048,.008,0,h/2,.021,shelfFrameMat);
  const imageW=w-.11,imageH=imageW*.75,photoMaterial=new T.MeshBasicMaterial({color:'#a59b8c'});
  plane(face,imageW,imageH,0,h/2,.027,photoMaterial);
  window.AnthologyMemoryImage(index,image=>{const record={material:photoMaterial,image,ratio:.75,type:'photo',crop:window.AnthologyMemoryCrop(image,.75),gamma:1};wallArtTextures.push(record);paintWallTexture(record);});
  // The top tilts toward the rear, and the folding kickstand spreads on the shelf.
  const hinge=V(0,h*.60,-.018);face.updateMatrix();hinge.applyMatrix4(face.matrix);
  bar(root,hinge,V(0,.011,-.205),.018,shelfFrameBlack);
  box(root,.085,.013,.055,0,.009,-.205,shelfFrameBlack);
  root.userData.action='photo';root.userData.photo=index;root.userData.photoFace=face;root.userData.photoCenter=h/2;clickable.push(root);
}
shelfPhotoFrame(3,-1.08,.015,.49,.395,.09,.40);
shelfPhotoFrame(4,-.59,.105,.45,.365,-.13,.35);
// A little everyday clutter between the framed photos and the amber lamp.
{
const caseTop=caseBottom+caseH+.012;
const keyDish=group(floorBookcase,-.015,caseTop,.095);keyDish.rotation.y=.18;keyDish.scale.z=.91;
const dishGlass=mat('#164e50',.18,.17,{side:T.DoubleSide}),dishEdge=mat('#286768',.18,.14);
const dishProfile=[[0,.008],[.12,.008],[.164,.016],[.194,.036],[.219,.065],[.233,.088],[.237,.105],[.232,.117],[.220,.121],[.207,.116],[.205,.103],[.197,.082],[.179,.061],[.150,.043],[.115,.033],[0,.032]].map(p=>new T.Vector2(...p));
mesh(keyDish,new T.LatheGeometry(dishProfile,64),dishGlass,0,0,0);
const rim=mesh(keyDish,new T.TorusGeometry(.224,.011,10,56),dishEdge,0,.109,0);rim.rotation.x=Math.PI/2;
const keyMetal=mat('#aea99c',.29,.62),keyBrass=mat('#b6a06e',.4,.48),fobRubber=mat('#191c1c',.72);
const ring=mesh(keyDish,new T.TorusGeometry(.045,.0045,8,24),keyMetal,.030,.061,.038);ring.rotation.x=Math.PI/2;ring.rotation.z=-.18;
function dishKey(x,z,angle,col){
 const k=group(keyDish,x,.048,z);k.rotation.y=angle;
 const kHead=mesh(k,new T.TorusGeometry(.020,.007,7,20),col,0,.007,.02);kHead.rotation.x=Math.PI/2;
 box(k,.022,.007,.084,0,.007,-.034,col);for(let i=0;i<3;i++)box(k,.011,.007,.011,-.015,.007,-.046-i*.013,col);
 return k;
}
dishKey(.016,.009,-.72,keyMetal);dishKey(-.003,.014,.49,keyBrass);
const carFob=group(keyDish,.099,.065,-.041);carFob.rotation.y=-.48;carFob.rotation.x=-.48;
roundedBox(carFob,.064,.027,.117,.009,0,.013,0,fobRubber);
roundedBox(carFob,.047,.003,.069,.0014,0,.028,-.004,mat('#343b3c',.82));
for(let i=0;i<3;i++)roundedBox(carFob,.034,.003,.015,.0014,0,.031,-.024+i*.023,mat('#69716c',.88));
const fobRing=mesh(carFob,new T.TorusGeometry(.015,.003,6,18),keyMetal,0,.018,.069);fobRing.rotation.x=Math.PI/2;
const receipt=group(keyDish,-.089,.070,-.042);receipt.rotation.y=.4;receipt.rotation.x=.70;
box(receipt,.085,.004,.102,0,0,0,mat('#dad5bd'));box(receipt,.076,.005,.053,.005,.003,-.017,mat('#c7c8b2'));for(let i=0;i<4;i++)box(receipt,.045-(i%2)*.01,.001,.002,0,.007,-.034+i*.012,mat('#817f71'));
// Small closed Newport menthol-gold pack with a cream-and-green closed lighter.
const pack=group(floorBookcase,.431,caseTop+.030,.14);pack.rotation.y=-.30;
const packGreen=mat('#087b68',.61),packCream=mat('#ede8cc',.65);
roundedBox(pack,.136,.058,.225,.005,0,0,0,packGreen);box(pack,.137,.057,.063,0,0,-.001,packCream);
box(pack,.135,.055,.077,0,0,-.073,packGreen);box(pack,.135,.055,.087,0,0,.067,packGreen);
const packFace=texture(128,210,(c,w,h)=>{
 c.fillStyle='#f7f0da';c.fillRect(0,0,w,h);c.fillStyle='#087c69';c.fillRect(4,4,w-8,52);c.fillRect(4,104,w-8,h-108);
 c.fillStyle='#b0b27c';for(let y=9;y<52;y+=7)c.fillRect(29,y,w-35,1);for(let y=110;y<h-9;y+=7)c.fillRect(29,y,w-35,1);
 c.fillStyle='#c3b564';c.fillRect(26,4,2,52);c.fillRect(26,104,2,h-108);
 c.fillStyle='#8f7c39';c.font='bold 24px Arial';c.textAlign='center';c.fillText('Newport',w/2,80);c.font='bold 10px Arial';c.fillText('MENTHOL GOLD',w/2,96);
 c.fillStyle='#ccbd77';c.beginPath();c.moveTo(49,176);c.quadraticCurveTo(113,130,111,171);c.quadraticCurveTo(109,161,49,176);c.fill();c.fillStyle='#f6f4e3';c.font='bold 12px Arial';c.fillText('CIGARETTES',w/2,200);
});
const packLabel=plane(pack,.132,.221,0,.030,0,new T.MeshBasicMaterial({map:packFace}));packLabel.rotation.x=-Math.PI/2;
const lighter=group(pack,.021,.044,.028);lighter.rotation.y=.66;
const lighterIvory=mat('#dbd9c9',.34,.12),lighterSeam=mat('#77796f',.34,.35);
roundedBox(lighter,.092,.026,.142,.009,0,0,0,lighterIvory);
box(lighter,.087,.001,.002,0,.014,-.025,lighterSeam);
const hingePin=cyl(lighter,.005,.005,.023,-.047,.002,-.025,keyMetal,12);hingePin.rotation.x=Math.PI/2;
const lighterTop=texture(88,136,(c,w,h)=>{c.fillStyle='#dedccf';c.fillRect(0,0,w,h);c.strokeStyle='#8a8b82';c.lineWidth=1;c.beginPath();c.moveTo(2,43);c.lineTo(w-2,43);c.stroke();c.save();c.translate(w-10,6);c.rotate(Math.PI/2);c.fillStyle='#659a86';c.font='bold 14px Arial';c.fillText('ZIPPO',2,3);c.restore();});
const lighterArt=plane(lighter,.087,.135,0,.0143,0,new T.MeshBasicMaterial({map:lighterTop}));lighterArt.rotation.x=-Math.PI/2;
}
// A freestanding garment rail barely enters the far-right edge of the view.
// The end hoodie turns outward on its hanger, exposing the supplied back print.
{
 const rail=group(scene,4.54,0,3.76);rail.rotation.y=-Math.PI/2;
 const tube=mat('#a3a29b',.34,.57),railFoot=mat('#383936',.68),hangerWood=mat('#b88b56',.66),hook=mat('#959896',.32,.57);
 const railH=2.54,railW=1.48;
 for(const x of [-railW/2,railW/2]){
   bar(rail,V(x,.10,0),V(x,railH,0),.021,tube);
   bar(rail,V(x,.065,-.30),V(x,.065,.30),.026,tube);
   for(const z of [-.29,.29])cyl(rail,.032,.032,.04,x,.02,z,railFoot,12);
   sphere(rail,.024,x,railH,0,tube);
 }
 bar(rail,V(-railW/2,railH,0),V(railW/2,railH,0),.020,tube);
 // Drape elliptical rings with irregular hems and subtle folds; fabric is not a rigid box.
 function fabricForm(parent,rings,material,seed=0){
   const points=[],idx=[],n=26;
   rings.forEach(([y,rx,rz,cx=0,cz=0],j)=>{for(let k=0;k<n;k++){const a=k/n*Math.PI*2,fold=(1+.022*Math.sin(a*7+seed+j*.64)+.012*Math.cos(a*11+seed));points.push(cx+rx*Math.cos(a)*fold,y+.007*Math.sin(a*5+seed+j),cz+rz*Math.sin(a)*fold);}});
   for(let j=0;j<rings.length-1;j++)for(let k=0;k<n;k++){const a=j*n+k,b=j*n+(k+1)%n,c=(j+1)*n+k,d=(j+1)*n+(k+1)%n;idx.push(a,b,c,b,d,c);}
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setIndex(idx);geo.computeVertexNormals();return mesh(parent,geo,material,0,0,0);
 }
 function garment(x,yaw,col,kind,seed){
   const g=group(rail,x,railH-.13,0);g.rotation.y=yaw;
   const cloth=mat(col,.98,0,{side:T.DoubleSide}),shade=mat(new T.Color(col).multiplyScalar(.72),.98,0,{side:T.DoubleSide}),trim=mat(new T.Color(col).multiplyScalar(1.12),.93,0,{side:T.DoubleSide});
   // visible metal hooks wrap over the rail and support wooden shoulders
   const hookCurve=new T.CatmullRomCurve3([V(0,.002,0),V(0,.11,0),V(0,.162,.024),V(0,.172,-.025),V(0,.124,-.043)]);
   mesh(g,new T.TubeGeometry(hookCurve,18,.005,6,false),hook,0,0,0);
   bar(g,V(0,.00,0),V(-.255,-.155,0),.018,hangerWood);bar(g,V(0,.00,0),V(.255,-.155,0),.018,hangerWood);
   const torso=group(g,0,-.09,0);torso.scale.set(.94,kind==='work'?1.09:kind==='jacket'?1.25:1.22,.64);
   fabricForm(torso,[[0,.105,.072],[-.045,.21,.104],[-.124,.287,.122],[-.24,.273,.124],[-.40,.252,.112],[-.60,.246,.110],[-.78,.238,.106],[-.81,.246,.112]],cloth,seed);
   fabricForm(torso,[[-.766,.25,.122],[-.825,.244,.112]],shade,seed);
   for(const side of [-1,1]){
     const sleeve=group(torso,side*.257,-.126,0);sleeve.rotation.z=side*.10;sleeve.rotation.x=.035*side;sleeve.scale.set(.78,1.08,.77);
     fabricForm(sleeve,[[.025,.096,.096],[-.09,.116,.10],[-.23,.106,.094],[-.43,.087,.080],[-.61,.069,.066],[-.68,.064,.06]],cloth,seed+side);
     fabricForm(sleeve,[[-.62,.071,.068],[-.69,.065,.059]],shade,seed);
     const foldCurve=new T.CatmullRomCurve3([V(side*.044,-.15,.091),V(side*.055,-.35,.081),V(side*.037,-.56,.064)]);
     mesh(sleeve,new T.TubeGeometry(foldCurve,10,.004,5,false),shade,0,0,0,false);
   }
   if(kind==='hood'){
     // Rounded folded hood hangs over the upper back, with seam and collar dip.
     const hood=group(torso,0,-.041,.058);hood.scale.set(.94,.82,.79);
     fabricForm(hood,[[.105,.063,.06], [.071,.157,.10],[-.045,.194,.13],[-.16,.176,.132],[-.235,.093,.095],[-.255,.036,.034]],cloth,seed+.7);
     const seam=new T.CatmullRomCurve3([V(0,.10,.057),V(.012,.05,.112),V(.004,-.07,.139),V(0,-.17,.13),V(-.018,-.245,.045)]);
     mesh(hood,new T.TubeGeometry(seam,16,.004,5,false),trim,0,0,0,false);
   }else{
     const collar=group(torso,0,-.04,.078),collarMat=kind==='work'?mat('#795d42',.99):shade;
     for(const side of [-1,1]){const c=box(collar,.12,.13,.025,side*.068,-.04,.026,collarMat);c.rotation.z=side*.40;}
     box(torso,.011,.68,.009,0,-.44,.14,shade);box(torso,.007,.66,.006,0,-.44,.147,hook);
     if(kind==='work'){box(torso,.061,.043,.004,.142,-.29,.143,mat('#b78a4c'));for(let side of [-1,1]){const pocket=box(torso,.14,.015,.007,side*.136,-.56,.137,shade);pocket.rotation.z=side*.32;}}
   }
   return torso;
 }
 garment(.57,1.12,'#5e6054','work',1);
 garment(.38,1.34,'#322c29','jacket',6);
 garment(.18,1.22,'#7e776c','hood',3);
 garment(-.012,1.34,'#4b5149','hood',7);
 const highLife=garment(-.43,-.10,'#27252a','hood',0);
 const printMat=mat('#ffffff',.94,0,{transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1});
 const print=plane(highLife,.415,.427,0,-.47,.142,printMat);
 const img=new Image();img.onload=()=>{
   const map=texture(130,152,(c,w,h)=>{c.drawImage(img,0,0,w,h);const pixels=c.getImageData(0,0,w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,r=pixels.data[i],g=pixels.data[i+1],b=pixels.data[i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b);const edge=Math.min(1,x/5,(w-1-x)/5,y/5,(h-1-y)/5);pixels.data[i+3]=255*edge*Math.min(1,Math.max(0,(mx-45)/38,(mx-mn-12)/22));}c.putImageData(pixels,0,0);});
   printMat.map=map;printMat.emissive.set('#d8bca2');printMat.emissiveMap=map;printMat.emissiveIntensity=.22;printMat.needsUpdate=true;
 };img.src='assets/posters/high-life-print.png';
}
// Bookends stay in the book bays, leaving the other cubbies clear for cases.
const bookendMat=mat('#836d4c',.56,.29);for(const j of [4,7]){const c=floorCubby[j];const x=c.x+c.w-.22;box(floorBookcase,.12,.018,.21,x,c.y+.011,-.13,bookendMat);box(floorBookcase,.018,.14,.21,x+.045,c.y+.082,-.13,bookendMat);}
box(bedroomBed,1.76,.20,3.22,0,.37,0,bedFrame);
for(const x of [-.74,.74])for(const z of [-1.40,1.40])box(bedroomBed,.12,.33,.12,x,.165,z,bedFrame);
roundedBox(bedroomBed,1.74,.26,3.18,.105,0,.60,0,mattressMat);
const plaidMap=texture(256,256,(c,w,h)=>{
 c.fillStyle='#345779';c.fillRect(0,0,w,h);
 c.fillStyle='#aebdd0b8';c.fillRect(0,0,72,h);c.fillRect(0,0,w,72);
 c.fillStyle='#122238ca';c.fillRect(124,0,57,h);c.fillRect(0,124,w,57);
 for(const x of [8,58,114,194,232]){c.fillStyle='#d2d5cf9a';c.fillRect(x,0,4,h);c.fillRect(0,x,w,4);}
 for(const x of [77,83,184,190]){c.fillStyle='#c09362a0';c.fillRect(x,0,3,h);c.fillRect(0,x,w,2);}
 for(let i=0;i<w;i+=4){c.fillStyle='#f0dfbe0e';c.fillRect(i,0,1,h);c.fillRect(0,i,w,1);}
});plaidMap.wrapS=plaidMap.wrapT=T.RepeatWrapping;
const comforterMat=mat('#e5eaf6',.98,0,{map:plaidMap,side:T.DoubleSide});
// A continuous cloth surface with curved drooping edges and uneven,
 // pillowy quilt channels, not a flat textured box.
function clothMesh(parent,cols,rows,point,material,repeatX=1,repeatY=1){
 const positions=[],uv=[],indices=[];
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const u=i/cols,v=j/rows;positions.push(...point(u,v).toArray());uv.push(u*repeatX,v*repeatY);
 }
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b=a+cols+1;indices.push(a,b,a+1,b,b+1,a+1);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
 return mesh(parent,geo,material,0,0,0);
}
const sideFall=t=>T.MathUtils.smoothstep(Math.abs(t),.84,1);
const footFall=t=>T.MathUtils.smoothstep(Math.abs(t),.91,1);
function quiltPoint(u,v){
 const p=u*2-1,q=v*2-1,drop=Math.max(sideFall(p),footFall(q));
 // Broad, uneven low folds and a few narrow wrinkles rather than uniform pillows.
 const fold=.018*Math.sin(p*10+q*4)+.012*Math.cos(q*13-p*3)+.008*Math.sin(p*29+q*15);
 const puff=.025*Math.pow(Math.abs(Math.sin(u*Math.PI*5)*Math.sin(v*Math.PI*8)),.8)*(1-.72*drop);
 const x=p*1.04+.026*Math.sin(v*15)*sideFall(p),z=q*1.76+.035*Math.sin(u*11)*footFall(q);
 return V(x,.80+puff+fold-drop*(.50+.040*Math.sin(u*15+v*7)),z);
}
clothMesh(bedroomBed,54,84,quiltPoint,comforterMat,7.8,10.3);
const throwMap=texture(128,128,(c,w,h)=>{
 c.fillStyle='#243b5a';c.fillRect(0,0,w,h);
 for(const at of [0,64]){c.fillStyle='#859dbc64';c.fillRect(at,0,15,h);c.fillRect(0,at,w,15);}
 for(const at of [22,86]){c.fillStyle='#a1b5cb74';c.fillRect(at,0,2,h);c.fillRect(0,at,w,2);}
 for(let y=0;y<h;y+=6)for(let x=0;x<w;x+=5){c.fillStyle=(x+y)%3?'#cbd8e01c':'#0c172a38';c.fillRect(x+(y%12?2:0),y,3,4);}
 c.fillStyle='#65809b44';c.fillRect(0,0,w,2);
});throwMap.wrapS=throwMap.wrapT=T.RepeatWrapping;
const throwMat=mat('#c1d1e5',1,0,{map:throwMap,side:T.DoubleSide});
function throwPoint(u,v){
 // Sample the actual duvet surface so the throw hugs its rumples all the
 // way over the foot. Only the loose last few inches hang free.
 const t=u*2-1,hang=T.MathUtils.smoothstep(v,.87,1);
 const x=-.55+.98*Math.min(v/.87,1)+t*(.60-.085*hang)+.035*Math.sin(v*7)+.022*hang*Math.sin(u*11);
 const su=T.MathUtils.clamp((x/1.04+1)/2,0,1);
 const sv=.43*(1-Math.min(v/.87,1));
 const p=quiltPoint(su,sv),eps=.002;
 const dx=quiltPoint(Math.min(1,su+eps),sv).sub(quiltPoint(Math.max(0,su-eps),sv));
 const dz=quiltPoint(su,Math.min(1,sv+eps)).sub(quiltPoint(su,Math.max(0,sv-eps)));
 const normal=dz.cross(dx).normalize();
 p.addScaledVector(normal,.018+.009*Math.sin(u*18+v*7)+.006*Math.sin(u*31-v*4));
 p.y-=hang*(.10+.026*Math.sin(u*8));p.z-=.043*hang;
 return p;
}
clothMesh(bedroomBed,48,65,throwPoint,throwMat,4.25,4.1);
const fringeMat=mat('#5c7391');
for(let i=0;i<=30;i++){const p=throwPoint(i/30,1),end=p.clone().add(V(.008*Math.sin(i*3),-.045-.018*Math.sin(i*2),-.013));bar(bedroomBed,p,end,.0027,fringeMat);}
// Tall three-panel apartment window on the left wall. A hand-drawn
// layered nighttime cityscape sits behind actual recessed sash geometry.
const cityWindow=group(scene,-5.07,2.40,1.76);cityWindow.rotation.y=Math.PI/2;
const windowW=2.86,windowH=2.30;
const cityFlicker=[];
const nightCity=texture(1024,824,(c,w,h)=>{
 let seed=71419;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#080f25');sky.addColorStop(.48,'#192d46');sky.addColorStop(.73,'#475361');sky.addColorStop(1,'#252f40');c.fillStyle=sky;c.fillRect(0,0,w,h);
 const polygon=(pts,color)=>{c.fillStyle=color;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
 for(let i=0;i<84;i++){c.fillStyle=i%9===0?'#cad4ea8f':'#a6b6d32f';c.fillRect(rand()*w,rand()*h*.38,i%9===0?2:1,1);}
 for(let i=0;i<9;i++){const x=rand()*w,y=h*(.42+rand()*.23);const glow=c.createRadialGradient(x,y,0,x,y,w*.2);glow.addColorStop(0,'#d2af7820');glow.addColorStop(1,'#a18a6600');c.fillStyle=glow;c.fillRect(0,0,w,h);}
 // Each building has three visible planes, stepped rooftop structures,
 // irregular lit offices/apartments and a distinct scale with distance.
 const layers=[
  {bottom:.77,minW:18,maxW:45,minH:40,maxH:180,base:'#495a70',shade:'#35465e',roof:'#56677b',grid:7,lit:.40},
  {bottom:.93,minW:37,maxW:96,minH:90,maxH:340,base:'#2f4057',shade:'#1c2c42',roof:'#43536a',grid:12,lit:.38},
  {bottom:1.12,minW:76,maxW:145,minH:260,maxH:590,base:'#192c45',shade:'#0f1c32',roof:'#2b405a',grid:17,lit:.45}
 ];
 function tower(x,bw,top,bottom,l,i){
  const dx=bw*(.18+rand()*.08),rise=-dx*(.22+rand()*.22),gx=l.grid,gy=gx*.72+2;
  const bg=c.createLinearGradient(x,top,x+bw,bottom);bg.addColorStop(0,l.base);bg.addColorStop(1,l.shade);
  c.fillStyle=bg;c.fillRect(x,top,bw,bottom-top);
  polygon([[x+bw,top],[x+bw+dx,top+rise],[x+bw+dx,bottom+rise],[x+bw,bottom]],l.shade);
  polygon([[x,top],[x+dx,top+rise],[x+bw+dx,top+rise],[x+bw,top]],l.roof);
  c.fillStyle=l.roof;c.fillRect(x,top,bw,2+i);
  if(rand()<.48){const tw=bw*(.28+rand()*.22),tx=x+bw*.30,ty=top-9-i*5;c.fillStyle=l.shade;c.fillRect(tx,ty,tw,top-ty);polygon([[tx,ty],[tx+dx*.35,ty+rise*.35],[tx+tw+dx*.35,ty+rise*.35],[tx+tw,ty]],l.roof);}
  if(rand()<.25){const ax=x+bw*.55;c.fillStyle='#56677d';c.fillRect(ax,top-17-i*9,2,17+i*9);c.fillStyle='#dd6e62';c.fillRect(ax-1,top-18-i*9,4,3);}
  const windowColor=()=>{const t=rand();return t<.37?'#f6d795':t<.64?'#c5ae79':t<.85?'#9dbbda':'#65809d';};
  for(let wx=x+gx*.30;wx<x+bw-3;wx+=gx){
   c.fillStyle='#101d3033';c.fillRect(wx+gx*.65,top+4,1,bottom-top-4);
   for(let wy=top+gy*.7;wy<bottom-4;wy+=gy){
    c.fillStyle='#07142455';c.fillRect(wx,wy,gx*.50,gy*.52);
    if(rand()>l.lit){if(i===2&&rand()>.96)cityFlicker.push([wx+.6,wy+.7,gx*.42,gy*.43,rand()*50]);continue;}
    c.globalAlpha=i===0?.59:i===1?.81:.96;c.fillStyle=windowColor();c.fillRect(wx+.6,wy+.7,gx*.42,gy*.43);c.globalAlpha=1;
    if(i===2&&rand()>.93){c.fillStyle='#f6d79530';c.fillRect(wx-1,wy-1,gx*.52+2,gy*.56+2);}
   }
  }
  for(let f=.24;f<.99;f+=.35)for(let wy=top+gy*.7;wy<bottom-8;wy+=gy){
   const sx=x+bw+dx*f,sy=wy+rise*f;
   if(rand()<l.lit*.72){polygon([[sx,sy],[sx+dx*.16,sy+rise*.16],[sx+dx*.16,sy+gy*.46+rise*.16],[sx,sy+gy*.46]],windowColor());}
  }
  if(i>0)for(let yy=top+gy*4;yy<bottom;yy+=gy*4){c.fillStyle='#73849c25';c.fillRect(x,yy,bw,1.3);}
 }
 for(let i=0;i<2;i++){const l=layers[i];let x=-40;while(x<w+40){const bw=l.minW+rand()*(l.maxW-l.minW),bh=l.minH+rand()*(l.maxH-l.minH),bottom=h*l.bottom;tower(x,bw,bottom-bh,bottom,l,i);x+=bw*1.12+4+rand()*12;}}
 // A street canyon descends from the skyline toward the foreground.
 const vp=w*.59,hy=h*.65;
 polygon([[vp-13,hy],[vp+13,hy],[w*.74,h],[w*.44,h]],'#303b50');
 polygon([[vp-17,hy],[vp-13,hy],[w*.44,h],[w*.415,h]],'#3e4653');
 polygon([[vp+13,hy],[vp+19,hy],[w*.765,h],[w*.74,h]],'#394452');
 for(let i=0;i<11;i++){const p=(i/11)**1.65,q=Math.min(1,p+.02+.015*p);polygon([[vp+(w*.59-vp)*p-1-p,hy+(h-hy)*p],[vp+(w*.59-vp)*p+1+p,hy+(h-hy)*p],[vp+1+q,hy+(h-hy)*q],[vp-1-q,hy+(h-hy)*q]],'#aea98c8b');}
 // Warm pools from streetlights and shop fronts, alternating along both sides.
 for(let i=0;i<9;i++){const p=(i/9)**1.5+.03,y=hy+(h-hy)*p;
  for(const sign of [-1,1]){const x=vp+sign*(12+146*p);const radius=3+24*p;const g=c.createRadialGradient(x,y,0,x,y,radius);g.addColorStop(0,'#e2b77361');g.addColorStop(1,'#e2b77300');c.fillStyle=g;c.fillRect(x-radius,y-radius,radius*2,radius*2);c.fillStyle='#e3c78f';c.fillRect(x-1-p,y-2,2+p*3,2);}
 }
 // Nearest silhouettes on each side leave the distant street in view.
 const l=layers[2];
 [[-42,118,.64],[83,108,.53],[197,94,.74],[297,63,.46],[367,64,.40],[765,96,.50],[885,142,.68]].forEach(([x,bw,frac])=>tower(x,bw,h*(1-frac),h*1.08,l,2));
 // Rooftop obstruction lights, tiny antennas, and subtle glass vignette.
 const vignette=c.createRadialGradient(w*.5,h*.50,w*.12,w*.5,h*.5,w*.69);vignette.addColorStop(0,'#00000000');vignette.addColorStop(1,'#02091655');c.fillStyle=vignette;c.fillRect(0,0,w,h);
});
nightCity.generateMipmaps=false;nightCity.minFilter=T.LinearFilter;
const cityBase=document.createElement('canvas');cityBase.width=nightCity.image.width;cityBase.height=nightCity.image.height;cityBase.getContext('2d').drawImage(nightCity.image,0,0);
let lastCityFrame=-1;
// Individual vehicles have distinct arrival offsets, lane choices, speeds,
// body size and light colors instead of evenly spaced identical lights.
const cityTraffic=[
 [true,.055,.042,.28,.82],[false,.17,.057,.62,1.05],
 [true,.20,.071,.57,1.22],[true,.235,.066,.35,.89],
 [false,.48,.034,.30,1.29],[true,.61,.048,.69,.93],
 [false,.69,.063,.56,.79],[false,.745,.054,.29,1.12],
 [true,.80,.073,.32,1.16],[false,.94,.039,.64,.87],
 [true,.967,.036,.65,.75]
];
function animateCity(t,force=false){
 // Reuse the static cityscape; change only the small passing car lights.
 // The 8 fps texture refresh has no cost while looking away from the window.
 if(!force&&(motion||!homeActive||viewYaw<.22||t-lastCityFrame<.125))return;
 lastCityFrame=t;
 const c=nightCity.image.getContext('2d'),w=cityBase.width,h=cityBase.height;
 c.clearRect(0,0,w,h);c.drawImage(cityBase,0,0);
 const vp=w*.59,hy=h*.65;
 for(let i=0;i<cityTraffic.length;i++){
  const [inbound,offset,speed,lane,size]=cityTraffic[i];
  const phase=((offset+(inbound?1:-1)*t*speed)%1+1)%1;
  const p=.045+.93*phase*phase,x=vp+(inbound?-1:1)*(5+128*lane*p),y=hy+(h-hy)*p;
  const cw=(2.6+13*p)*size,ch=(1.5+8*p)*size,spread=2+7*p*size;
  c.fillStyle=['#24303d','#463b39','#303d52','#4e504b'][i%4];c.fillRect(x-cw/2,y-ch-(p*2),cw,ch);
  const light=inbound?['#fff3d2','#e0e9ff','#ffd396'][i%3]:['#f15d55','#ff776b','#d34340'][i%3],halo=inbound?'#ffdfa565':'#f16a5b60';
  for(const side of [-1,1]){
   const px=x+side*cw*.32;const g=c.createRadialGradient(px,y,0,px,y,spread);g.addColorStop(0,halo);g.addColorStop(1,'#00000000');c.fillStyle=g;c.fillRect(px-spread,y-spread,spread*2,spread*2);
   c.fillStyle=light;c.fillRect(px-1-p,y-1,2+2.3*p,1.5+1.8*p);
  }
 }
 // A few offices slowly switch on and off over a minute.
 for(const [x,y,ww,hh,offset] of cityFlicker){
  const level=T.MathUtils.smoothstep(Math.sin((t+offset)*.13),.35,.85);
  if(level>.03){c.globalAlpha=level*.86;c.fillStyle='#e9c985';c.fillRect(x,y,ww,hh);c.globalAlpha=1;}
 }
 // Occasional slow red aircraft beacon drifting along the skyline.
 const airX=w*(.12+((t*.008)% .77)),airY=h*.235+Math.sin(t*.05)*4;
 c.fillStyle='#8294ae88';c.fillRect(airX,airY,2,1);if(Math.floor(t*1.2)%3===0){c.fillStyle='#de7865';c.fillRect(airX+3,airY,2,2);}
 nightCity.needsUpdate=true;
}
animateCity(0,true);
const windowTrim=mat('#b8ad98',.76),windowRecess=mat('#514c46',.86);
box(cityWindow,windowW+.18,windowH+.18,.09,0,0,-.003,windowRecess);
plane(cityWindow,windowW,windowH,0,0,.051,new T.MeshBasicMaterial({map:nightCity,color:'#dce6f4'}));
// Window frame, transom, white sill, and vertical metal/wood sashes.
for(const x of [-windowW/2,windowW/2])box(cityWindow,.078,windowH+.09,.13,x,0,.092,windowTrim);
for(const y of [-windowH/2,windowH/2,.68])box(cityWindow,windowW+.09,.072,.13,0,y,.092,windowTrim);
for(const x of [-windowW/6,windowW/6])box(cityWindow,.06,windowH,.11,x,0,.09,windowTrim);
box(cityWindow,windowW+.19,.075,.25,0,-windowH/2-.053,.13,windowTrim);
const reflectionMat=new T.MeshBasicMaterial({color:'#a1bad7',transparent:true,opacity:.06,depthWrite:false});
for(const x of [-.95,0,.95]){
 const glint=plane(cityWindow,.09,1.79,x-.23,-.23,.057,reflectionMat);glint.rotation.z=-.09;
}
// Window air conditioner installed in the lower-left sash, protruding
// inside the apartment with a dark grille, louvers, knobs and status light.
const ac=group(cityWindow,-.95,-.85,.35);ac.scale.set(1.07,1.34,1.19);
const acHousing=mat('#b8b6a8',.76),acFace=mat('#c3c2b4',.79),acGrille=mat('#50534f',.87);
box(ac,.84,.40,.46,0,0,0,acHousing);box(ac,.825,.38,.035,0,0,.247,acFace);
box(ac,.77,.12,.02,0,.096,.268,acGrille);
for(let i=0;i<5;i++)box(ac,.76,.010,.035,0,.054+i*.022,.284,acHousing);
box(ac,.60,.16,.017,-.077,-.074,.270,acGrille);
for(let i=0;i<19;i++)box(ac,.013,.157,.019,-.355+i*.030,-.074,.282,acFace);
box(ac,.135,.175,.025,.327,-.065,.27,acHousing);
for(const y of [-.098,.020]){const knob=cyl(ac,.034,.034,.029,.324,y,.293,acGrille,18);knob.rotation.x=Math.PI/2;}
sphere(ac,.012,.326,-.153,.290,new T.MeshBasicMaterial({color:'#6da785'}),1,1,.25);
for(const x of [-.45,.45])box(ac,.060,.35,.035,x,0,-.16,windowRecess);
const cityBounce=new T.PointLight('#8aaddf',2.1,4.2,1.8);cityBounce.position.set(-4.75,2.15,1.76);scene.add(cityBounce);
// Chicago Bears paper poster, mounted on the left wall beside the window.
const bearsPoster=group(scene,-5.105,2.64,-.86);bearsPoster.rotation.y=Math.PI/2;bearsPoster.rotation.z=-.087;
const bearsCrop=[12,37,420,611],bearsH=2.13,bearsW=bearsH*bearsCrop[2]/bearsCrop[3];
box(bearsPoster,bearsW+.021,bearsH+.021,.006,0,0,0,paper);
const bearsPaper=mat('#ffffff',.91);plane(bearsPoster,bearsW,bearsH,0,0,.004,bearsPaper);
registerWallTexture(bearsPaper,'assets/posters/chicago-bears.png',bearsCrop[3]/bearsCrop[2],'poster',bearsCrop,.78);
for(const x of [-bearsW/2+.055,bearsW/2-.055]){const tape=box(bearsPoster,.105,.047,.007,x,bearsH/2-.025,.008,mat('#bca888',.92));tape.rotation.z=x>0?.12:-.12;}
// Slightly smaller vintage Illinois print, irregularly layered over the Bears print's upper corner.
const illinoisPoster=group(scene,-5.083,3.25,-1.66);illinoisPoster.rotation.y=Math.PI/2;illinoisPoster.rotation.z=.115;
const illinoisCrop=[24,42,488,702],illinoisH=1.30,illinoisW=illinoisH*illinoisCrop[2]/illinoisCrop[3];
box(illinoisPoster,illinoisW+.018,illinoisH+.018,.004,0,0,0,paper);
const illinoisPaper=mat('#ffffff',.94);plane(illinoisPoster,illinoisW,illinoisH,0,0,.004,illinoisPaper);
registerWallTexture(illinoisPaper,'assets/posters/illinois.png',illinoisCrop[3]/illinoisCrop[2],'poster',illinoisCrop,.95);
const illinoisTape=box(illinoisPoster,.16,.052,.007,.09,illinoisH/2-.022,.008,mat('#bca888',.9));illinoisTape.rotation.z=-.12;
const plant=group(scene,2.75,3.34,-1.76);
const clay=mat('#9d7c57',.91);cyl(plant,.20,.145,.25,0,.125,0,clay);const potRim=mesh(plant,new T.TorusGeometry(.189,.026,6,24),mat('#b99d77'),0,.25,0);potRim.rotation.x=Math.PI/2;cyl(plant,.169,.169,.025,0,.255,0,mat('#3e3b2d'));
const shades=['#375639','#466c43','#66814a','#7d8b4d','#4b704d'].map(c=>mat(c,.83,0,{side:T.DoubleSide}));
function leaf(parent,p,dir,size,index){
  const shape=new T.Shape();shape.moveTo(0,0);shape.bezierCurveTo(-.065,.030,-.085,.12,0,.24);shape.bezierCurveTo(.085,.12,.073,.028,0,0);
  const l=mesh(parent,new T.ShapeGeometry(shape,8),shades[index%shades.length],p.x,p.y,p.z);l.scale.setScalar(size);
  const norm=dir.clone().normalize();l.quaternion.setFromUnitVectors(V(0,1,0),norm);l.rotateY(.17+(index%4)*.31);l.rotateX((index%2?1:-1)*.23);
  // central vein, kept subtle in both smooth and pixel render modes
  const vein=mesh(l,new T.PlaneGeometry(.003,.15),mat('#9aab6b',.94,0,{side:T.DoubleSide}),0,.079,.001,false);
  return l;
}
function vine(points,index){
  const curve=new T.CatmullRomCurve3(points);mesh(plant,new T.TubeGeometry(curve,30,.009,5,false),green,0,0,0);
  const n=10+(index%3);for(let i=0;i<n;i++){const t=(i+.35)/n,p=curve.getPoint(t),tangent=curve.getTangent(t);const side=i%2?1:-1;
    const end=p.clone().add(V(side*(.09+.016*(i%3)),-.07,.035+(i%2)*.03));
    bar(plant,p,end,.004,green);leaf(plant,end,V(side*.52,-.75+t*.2,.12).add(tangent.multiplyScalar(.11)),.72+(i%3)*.16,i+index);
  }
}
vine([V(0,.25,0),V(-.14,.45,.09),V(-.22,.32,.21),V(-.21,.06,.29),V(-.30,-.36,.30),V(-.39,-.66,.23)],0);
vine([V(0,.25,0),V(.10,.49,.10),V(.23,.35,.27),V(.31,.04,.33),V(.32,-.50,.27),V(.25,-.82,.20)],1);
vine([V(0,.25,0),V(.05,.52,-.03),V(.18,.60,.01),V(.30,.33,.13),V(.38,.11,.27),V(.49,-.29,.32)],2);
vine([V(0,.25,0),V(-.12,.48,-.04),V(-.28,.52,.03),V(-.39,.25,.13)],3);
for(let i=0;i<9;i++){const a=i*2.4,end=V(Math.cos(a)*(.14+(i%3)*.08),.34+(i%4)*.07,Math.sin(a)*.16);bar(plant,V(0,.26,0),end,.008,green);leaf(plant,end,V(Math.cos(a)*.62,.54,Math.sin(a)*.38),.85+(i%3)*.10,i);}
// Floor-standing fiddle-leaf fig, based on the reference's upright woody
// trunk, broad sculpted leaves and weathered reddish terracotta planter.
const floorFig=group(scene,4.43,0,-.88);
floorFig.rotation.y=.26;floorFig.scale.set(1.20,1.22,1.20);
const terracottaTex=texture(256,256,(c,w,h)=>{
 c.fillStyle='#a35b40';c.fillRect(0,0,w,h);
 let seed=311;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<4200;i++){const x=rand()*w,y=rand()*h,r=rand();c.fillStyle=r<.5?'#d18b6840':'#5f302923';c.fillRect(x,y,1+rand()*3,1+rand()*3);}
});
const terracotta=mat('#d19a7b',.91,0,{map:terracottaTex}),figSoil=mat('#332c23',1);
const potProfile=[[.209,.013],[.225,.018],[.252,.10],[.282,.332],[.289,.360],[.303,.368],[.303,.405],[.275,.410],[.266,.376],[.250,.09],[.212,.013]].map(([x,y])=>new T.Vector2(x,y));
mesh(floorFig,new T.LatheGeometry(potProfile,42),terracotta,0,0,0);
cyl(floorFig,.265,.265,.028,0,.365,0,figSoil,36);
const bark=mat('#65523a',.92);
const veinPoints=[],veinColors=[];
function veinSegment(a,b,color){veinPoints.push(...a.toArray(),...b.toArray());const c=new T.Color(color);veinColors.push(c.r,c.g,c.b,c.r,c.g,c.b);}
// Natural leftward lean begins above the pot, with increasing overhang
// toward the desk as the branches reach the light.
const figLean=y=>-.36*Math.pow(Math.max(0,(y-.47)/1.66),1.35);
const stemPoints=[V(-.02,.36,0),V(.013,.72,.008),V(-.032,1.06,.008),V(.024,1.43,-.024),V(-.018,1.79,.0),V(.02,2.13,.02)].map(p=>{p.x+=figLean(p.y);return p;});
for(let i=0;i<stemPoints.length-1;i++)bar(floorFig,stemPoints[i],stemPoints[i+1],.023-i*.0032,bark);
const figLeafMats=['#294b25','#355b28','#3d652e','#497334','#264e2e','#50763a'].map(col=>mat(col,.52,0,{side:T.DoubleSide}));
const leafWidths=[.025,.29,.52,.63,.55,.55,.77,.98,1,.80,.43,.018];
function figLeaf(base,azimuth,length,width,rise,index){
 const outward=V(Math.cos(azimuth),rise+.42,Math.sin(azimuth)).normalize();
 const across=V(-Math.sin(azimuth),0,Math.cos(azimuth)).applyAxisAngle(outward,Math.sin(index*1.7)*.42);
 const normal=across.clone().cross(outward).normalize();
 const petiole=base.clone().addScaledVector(outward,.11);
 bar(floorFig,base,petiole,.009,bark);
 const samples=leafWidths.length-1,cols=6,positions=[],indices=[];
 function surface(t,u){
  const s=t*samples,i=Math.min(samples-1,Math.floor(s)),f=s-i;
  const w=T.MathUtils.lerp(leafWidths[i],leafWidths[i+1],f)*width;
  const center=petiole.clone().addScaledVector(outward,t*length);
  center.y-=.11*t*t;
  const ripple=1+.055*Math.sin(t*22+index+u*3);
  return center.addScaledVector(across,u*w*ripple)
   .addScaledVector(normal,(1-u*u)*.032*Math.sin(t*Math.PI)+Math.abs(u)*.018*Math.sin(t*16+index));
 }
 for(let j=0;j<=samples;j++)for(let k=0;k<=cols;k++)positions.push(...surface(j/samples,2*k/cols-1).toArray());
 for(let j=0;j<samples;j++)for(let k=0;k<cols;k++){const a=j*(cols+1)+k,b=a+cols+1;indices.push(a,b,a+1,b,b+1,a+1);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();
 mesh(floorFig,geo,figLeafMats[index%figLeafMats.length],0,0,0);
 // Raised center rib and fine branching veins follow the curved surface.
 const ribPts=Array.from({length:10},(_,j)=>surface(j/9,0).addScaledVector(normal,.003));
 for(let j=0;j<ribPts.length-1;j++)veinSegment(ribPts[j],ribPts[j+1],'#79884d');
 const secondary=index%2?'#4e6737':'#526e3b';
 for(let j=1;j<=5;j++)for(const sign of [-1,1]){
  const t=.12+j*.125,root=surface(t,0).addScaledVector(normal,.003);
  const mid=surface(t+.045,sign*.49).addScaledVector(normal,.003);
  const tip=surface(Math.min(.98,t+.09),sign*.89).addScaledVector(normal,.003);
  veinSegment(root,mid,secondary);veinSegment(mid,tip,secondary);
 }
}
[
 [.49,2.8,.48,.19,.42],[.60,.3,.47,.18,.36],[.70,4.7,.50,.18,.30],
 [.80,1.0,.54,.20,.28],[.91,3.4,.59,.22,.36],[1.03,5.64,.57,.22,.32],
 [1.15,1.8,.58,.23,.48],[1.27,3.8,.57,.22,.40],[1.39,.18,.64,.235,.40],
 [1.50,2.36,.58,.22,.55],[1.64,5.0,.57,.22,.62],[1.76,.8,.59,.22,.65],
 [1.87,3.17,.57,.23,.73],[2.00,5.45,.48,.20,1.13],[2.09,1.7,.47,.19,1.75]
].forEach(([y,a,l,w,r],i)=>{
 const pt=V(figLean(y)+Math.sin(i*1.9)*.028,y,Math.cos(i*1.7)*.015);
 figLeaf(pt,a,l*(y>1.1?1.08:1),w*1.07,r,i);
});
const veinGeo=new T.BufferGeometry();
veinGeo.setAttribute('position',new T.Float32BufferAttribute(veinPoints,3));
veinGeo.setAttribute('color',new T.Float32BufferAttribute(veinColors,3));
floorFig.add(new T.LineSegments(veinGeo,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.66})));
const mug=group(deskSpace,-2.55,deskY,-.02);mug.scale.setScalar(.78);let profile=[V(.15,0,0),V(.17,0,0),V(.18,.29,0),V(.17,.30,0),V(.153,.29,0),V(.146,.035,0),V(0,.035,0)];mesh(mug,new T.LatheGeometry(profile.map(v=>new T.Vector2(v.x,v.y)),24),cream,0,0,0);cyl(mug,.146,.146,.01,0,.245,0,mat('#38241d'));const handle=mesh(mug,new T.TorusGeometry(.105,.029,8,20),cream,-.18,.15,0);cyl(mug,.225,.225,.022,0,.011,0,warm);
// A small, already-open silver Diet Coke can behind the coffee mug.
const soda=group(deskSpace,-3.30,deskY,-.55);soda.rotation.y=-Math.PI/2+.16;soda.scale.set(1.12,.88,1.12);
const canLabel=texture(512,256,(c,w,h)=>{
 const sheen=c.createLinearGradient(0,0,w,0);
 for(const [t,col] of [[0,'#929a9b'],[.14,'#e5e7e5'],[.34,'#b9c4c5'],[.53,'#909b9e'],[.70,'#e3e6e4'],[.88,'#b2bfc2'],[1,'#929a9b']])sheen.addColorStop(t,col);
 c.fillStyle=sheen;c.fillRect(0,0,w,h);c.fillStyle='#a0a9ac';c.fillRect(0,0,w,8);c.fillRect(0,h-11,w,11);
 for(const center of [w*.25,w*.75]){
  c.save();c.translate(center,0);c.textAlign='center';
  c.fillStyle='#c51c26';c.font='bold 88px Georgia';c.fillText('Coke',0,128,242);
  c.fillStyle='#171d20';c.font='italic bold 32px Georgia';c.fillText('Diet',64,50);
  c.fillStyle='#d31a29';c.beginPath();c.moveTo(-127,167);c.bezierCurveTo(-46,186,69,163,127,143);c.bezierCurveTo(90,189,-24,216,-127,192);c.closePath();c.fill();
  c.fillStyle='#b61929';c.font='bold 26px Georgia';c.fillText('Coke',12,239);c.fillStyle='#292b2a';c.font='italic bold 14px Georgia';c.fillText('Diet',32,218);c.restore();
 }
});
const canMat=mat('#b8d1df',.52,.24,{map:canLabel,emissiveMap:canLabel,emissive:'#ffffff',emissiveIntensity:.12}),aluminum=mat('#b8bbb5',.34,.67),canDark=mat('#575e5d',.5,.45);
cyl(soda,.081,.081,.25,0,.142,0,canMat,36);cyl(soda,.068,.081,.025,0,.282,0,aluminum,36);cyl(soda,.081,.069,.023,0,.005,0,aluminum,36);
cyl(soda,.073,.073,.010,0,.299,0,aluminum,36);
const rim=mesh(soda,new T.TorusGeometry(.073,.005,8,36),aluminum,0,.305,0);rim.rotation.x=Math.PI/2;
sphere(soda,.019,.024,.306,-.022,canDark,1.05,.10,1.3);
const tab=mesh(soda,new T.TorusGeometry(.017,.004,6,16),aluminum,-.015,.309,.012);tab.rotation.x=Math.PI/2;tab.scale.y=1.38;
// Faint vapor drawn as two widely separated, slowly rising translucent wisps.
const steamTexture=texture(80,160,(c,w,h)=>{
 c.clearRect(0,0,w,h);c.lineCap='round';const g=c.createLinearGradient(0,h,0,0);g.addColorStop(0,'rgba(230,223,207,0)');g.addColorStop(.24,'rgba(230,223,207,.7)');g.addColorStop(.57,'rgba(230,223,207,.36)');g.addColorStop(1,'rgba(230,223,207,0)');
 c.strokeStyle=g;c.lineWidth=12;c.shadowColor='#eadcc580';c.shadowBlur=8;c.beginPath();c.moveTo(39,h);c.bezierCurveTo(59,h*.72,13,h*.59,37,h*.38);c.bezierCurveTo(60,h*.20,35,h*.11,43,0);c.stroke();
 c.shadowBlur=0;c.lineWidth=4;c.stroke();
});
const steamWisps=[0,4.8].map((offset,i)=>{
 const m=new T.SpriteMaterial({map:steamTexture,color:'#e8ddc8',transparent:true,opacity:0,depthWrite:false});const spr=new T.Sprite(m);spr.renderOrder=4;spr.scale.set(.11,.23,1);deskSpace.add(spr);return {spr,m,offset,i};});
function animateSteam(t){
 for(const {spr,m,offset,i} of steamWisps){
  const phase=(t+offset)%9.6,p=phase/3.3,visible=phase<3.3;
  if(motion){spr.visible=i===0;spr.position.set(mug.position.x,mug.position.y+.37,mug.position.z);m.opacity=.13;continue;}
  spr.visible=visible;if(!visible)continue;
  const f=Math.sin(Math.PI*p);m.opacity=.48*f; spr.position.set(mug.position.x+Math.sin(p*4+i)*.036+p*.045,mug.position.y+.28+p*.32,mug.position.z-p*.028);
  spr.scale.set(.09+p*.055,.17+p*.075,1);m.rotation=Math.sin(p*4+i)*.13;
 }
}
const matTex=texture(512,256,(c,w,h)=>{c.fillStyle='#235b53';c.fillRect(0,0,w,h);c.strokeStyle='#a6b5a566';for(let x=0;x<w;x+=22){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();}for(let y=0;y<h;y+=22){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}c.strokeStyle='#e3cc9866';c.strokeRect(8,8,w-16,h-16);});
box(deskSpace,2.82,.015,1.00,-.10,deskY+.008,-.18,mat('#ffffff',.92,0,{map:matTex}));
// Compact 75% ANSI board: function row, staggered alphanumeric rows,
// integrated arrows and narrow navigation column, no number pad.
const kb=group(deskSpace,-.12,deskY+.022,-.40);kb.rotation.y=-.018;kb.scale.setScalar(.86);
const rowPitch=.091,boardW=1.72,boardD=.60,baseY=.027,keyMargin=.045;
const unit=(boardW-2*keyMargin)/16;
box(kb,boardW,.054,boardD,0,baseY,0,mat('#b9ad94'));
box(kb,boardW-.012,.012,boardD-.012,0,.055,0,mat('#c8bea5'));
const keyLight=mat('#dfd4ba'),keyMod=mat('#bbb9aa'),keyAccent=mat('#a46f37');
const keyRows=[
 [['Esc',1],['F1',1],['F2',1],['F3',1],['F4',1],['F5',1],['F6',1],['F7',1],['F8',1],['F9',1],['F10',1],['F11',1],['F12',1],['Del',1],['Home',1]],
 [['~',1],...Array.from('1234567890',v=>[v,1]),['-',1],['=',1],['Back',2],['PgUp',1]],
 [['Tab',1.5],...Array.from('QWERTYUIOP',v=>[v,1]),['[',1],[']',1],['\\',1.5],['PgDn',1]],
 [['Caps',1.75],...Array.from('ASDFGHJKL',v=>[v,1]),[';',1],["'",1],['Enter',2.25],['End',1]],
 [['Shift',2.25],...Array.from('ZXCVBNM',v=>[v,1]),[',',1],['.',1],['/',1],['Shift',1.75],['↑',1],['',1]],
 [['Ctrl',1.25],['Win',1.25],['Alt',1.25],[' ',6.25],['Alt',1],['Fn',1],['Ctrl',1],['←',1],['↓',1],['→',1]]
];
const keyLabels=new Map();
function keyCap(label,x,z,w,material){
 box(kb,w-.012,.039,.073,x,.075,z,material);
 if(!label.trim())return;
 if(!keyLabels.has(label)){const tex=texture(80,60,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='#4b473c';c.font='bold '+(label.length>2?15:23)+'px monospace';c.fillText(label,6,26);});keyLabels.set(label,new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));}
 const top=plane(kb,Math.min(w-.014,.082),.065,x,.096,z,keyLabels.get(label));top.rotation.x=-Math.PI/2;
}
keyRows.forEach((row,r)=>{let cursor=-boardW/2+keyMargin;row.forEach(([label,u])=>{
 if(label!=='')keyCap(label,cursor+unit*u/2,-.25+r*rowPitch+(r? .025:0),unit*u,label==='Esc'||label===' '?keyAccent:label.length>2||'↑←↓→'.includes(label)?keyMod:keyLight);
 cursor+=unit*u;
 });});
const mouse=group(deskSpace,1.06,deskY+.02,-.35);mouse.rotation.y=.60;sphere(mouse,.17,0,.052,0,cream,.60,.36,1.08);box(mouse,.012,.028,.082,0,.104,-.02,dark);
const notebook=group(deskSpace,2.08,deskY+.018,.11);notebook.rotation.y=-.15;notebook.userData.action='log';clickable.push(notebook);box(notebook,.45,.028,.31,0,0,0,warm);box(notebook,.43,.02,.29,0,.025,0,paper);
const notebookTexture=texture(384,256,(c,w,h)=>{c.fillStyle='#e2cda6';c.fillRect(0,0,w,h);c.fillStyle='#60523f';c.font='bold 37px Georgia';c.fillText('+ New entry',19,63);c.strokeStyle='#9a9b8977';for(let y=88;y<h;y+=29){c.beginPath();c.moveTo(18,y);c.lineTo(w-18,y);c.stroke();}});
const notebookPage=plane(notebook,.42,.28,0,.036,0,new T.MeshStandardMaterial({map:notebookTexture,roughness:1}));notebookPage.rotation.x=-Math.PI/2;
bar(deskSpace,V(2.30,deskY+.04,.28),V(2.48,deskY+.04,-.02),.012,mat('#cf9a3f'));
const statsNote=group(deskSpace,1.56,deskY+.017,.10);statsNote.rotation.y=.10;statsNote.userData.action='stats';clickable.push(statsNote);
box(statsNote,.37,.012,.37,0,0,0,mat('#d9ac54'));
const statsMaterial=new T.MeshStandardMaterial({color:'#ffffff',roughness:.95});
const statsPage=plane(statsNote,.36,.36,0,.008,0,statsMaterial);statsPage.rotation.x=-Math.PI/2;
function paintStats(data){
 statsMaterial.map?.dispose();statsMaterial.map=texture(512,512,(c,w,h)=>{
  c.fillStyle='#efd791';c.fillRect(0,0,w,h);c.fillStyle='#dfbd66';c.fillRect(0,0,w,45);
  c.fillStyle='#504326';c.font='bold 44px Georgia';c.fillText('My collection',28,96);c.font='35px monospace';
  const rows=[['Books','books'],['Film / TV','movies'],['Music','music'],['Games','games']];
  rows.forEach(([label,key],i)=>{const y=162+i*73;c.fillText(label,30,y);c.textAlign='right';c.fillText(String(data[key]?.length||0),w-32,y);c.textAlign='left';});
  c.strokeStyle='#9b783877';c.beginPath();c.moveTo(28,417);c.lineTo(w-28,417);c.stroke();
  c.font='bold 38px Georgia';c.fillText(Object.values(data).reduce((n,a)=>n+a.length,0)+' logged',30,474);
 });statsMaterial.needsUpdate=true;
}
// Four real sticky-note lists, resting at slightly different angles outside the working mat.
const queueNotes={};
[
 ['movies','To watch','#dca571',-2.65,-.58,-.18],
 ['music','To listen','#9ab87b',-2.18,.15,.16],
 ['books','To read','#e0c760',-1.78,.10,-.12],
 ['games','To play','#8eafcf',1.78,-.45,.23]
].forEach(([key,label,color,x,z,angle])=>{
 const g=group(deskSpace,x,deskY+.012,z);g.rotation.y=angle;g.userData.action='queue';g.userData.queue=key;clickable.push(g);
 box(g,.27,.012,.26,0,0,0,mat(color));const m=new T.MeshStandardMaterial({color:'#d0d0d0',roughness:1});const p=plane(g,.268,.258,0,.007,0,m);p.rotation.x=-Math.PI/2;
 queueNotes[key]={g,m,label,color};
});
function drawQueues(data){
 for(const [key,n] of Object.entries(queueNotes)){n.m.map?.dispose();const entries=data[key]||[];n.m.map=texture(384,368,(c,w,h)=>{
 c.fillStyle=n.color;c.fillRect(0,0,w,h);c.fillStyle='#523c2c22';c.fillRect(0,0,w,25);c.fillStyle='#493b2b';c.font='bold 47px Georgia';c.fillText(n.label,20,85);c.font='32px Georgia';
 for(let i=0;i<3;i++){const y=143+i*66;c.strokeStyle='#534329';c.strokeRect(23,y-23,21,21);c.fillStyle='#493b2b';c.fillText(entries[i]?.title.slice(0,18)||'____________',57,y);}
 c.font='bold 29px Georgia';c.fillText(entries.length+' planned',20,343);
 });n.m.needsUpdate=true;}
}
// A few loose receipts, a capped pen and a folded scrap for a worked-in desk.
const receipts=group(deskSpace,-2.30,deskY+.009,-.37);receipts.rotation.y=-.43;
box(receipts,.16,.004,.26,0,0,0,mat('#d5ccb4'));box(receipts,.12,.004,.19,.085,.004,.02,mat('#e1cda5'));
for(let i=0;i<7;i++)box(receipts,.081,.001,.003,.08,.007,-.052+i*.018,mat('#a99778'));
const pen=group(deskSpace,-1.70,deskY+.023,-.35);pen.rotation.y=.52;const penBody=cyl(pen,.012,.012,.28,0,0,0,mat('#52665c'),12);penBody.rotation.z=Math.PI/2;const penCap=cyl(pen,.015,.015,.09,.105,0,0,metal,12);penCap.rotation.z=Math.PI/2;
const scrap=group(deskSpace,1.54,deskY+.013,-.88);scrap.rotation.y=-.28;box(scrap,.16,.013,.13,0,0,0,mat('#bcb09b'));box(scrap,.07,.008,.075,.055,.01,.025,mat('#cfc2aa'));
// Single clamp and genuinely articulated monitor arms.
box(deskSpace,.32,.055,.24,.94,deskY+.03,-1.63,dark);bar(deskSpace,V(.94,deskY+.06,-1.63),V(.94,2.20,-1.63),.045,metal);
const joint=(a,b,c)=>{bar(deskSpace,a,b,.048,dark);bar(deskSpace,b,c,.048,dark);sphere(deskSpace,.067,...b.toArray(),metal);};
joint(V(.94,1.77,-1.63),V(.24,1.50,-1.52),V(-.2,1.95,-1.25));joint(V(.94,2.03,-1.63),V(1.21,2.04,-1.43),V(1.60,1.98,-1.18));
const screenTex={};let monitorFocus=null,objectFocus=null;const monitorInterface=document.getElementById("monitorInterface"),objectInterface=document.getElementById('objectInterface');
function monitor(name,x,y,z,w,h,angle){
  const g=group(deskSpace,x,y,z);g.rotation.y=angle;mark(g,name==='main'?'games':'movies');
  box(g,w+.10,h+.10,.12,0,0,0,dark);box(g,w+.018,h+.018,.018,0,0,.069,black);box(g,.12,.08,.08,0,0,-.10,metal);
  const screenMaterial=new T.MeshBasicMaterial({color:'#101c20'});plane(g,w,h,0,0,.084,screenMaterial);screenTex[name]={material:screenMaterial,w,h,group:g};
  sphere(g,.013,w*.45,-h/2-.023,.067,mat('#6f9c6a',.55,0,{emissive:'#284827'}));return g;
}
const mainMonitor=monitor('main',-.22,1.91,-1.20,2.42,1.36,.015),portraitMonitor=monitor('portrait',1.57,1.98,-1.08,.94,1.64,-Math.PI/12);
// Slim monitor-mounted front/rear light bar, inspired by dual-illumination
// ScreenBar Halo designs rather than a freestanding lamp.
const screenBar=group(mainMonitor,0,.772,.035);
screenBar.userData.action='barlight';clickable.push(screenBar);
const barBody=cyl(screenBar,.034,.034,1.66,0,0,.030,mat('#252b2d',.48,.32),20);barBody.rotation.z=Math.PI/2;
box(screenBar,.19,.065,.12,0,.005,-.045,dark);box(screenBar,.11,.095,.055,0,-.035,-.078,metal);
const barEmit=new T.MeshBasicMaterial({color:'#ffc07c'});box(screenBar,1.56,.013,.029,0,-.023,.052,barEmit,false);
const barBackEmit=new T.MeshBasicMaterial({color:'#f49a48'});box(screenBar,1.38,.014,.023,0,.005,-.006,barBackEmit,false);
const barDown=new T.SpotLight('#ffb16a',25,5,Math.PI/3,.8,1.45);barDown.position.set(-.22,2.71,-1.06);barDown.target.position.set(-.25,.96,-.12);deskSpace.add(barDown,barDown.target);
const barRear=new T.PointLight('#ff9846',10.5,3.2,1.8);barRear.position.set(-.22,2.56,-1.69);deskSpace.add(barRear);
const warmBias=new T.PointLight('#e89049',3.5,3.5,1.8);warmBias.position.set(.86,1.92,-1.80);deskSpace.add(warmBias);
const underShelf=new T.PointLight('#f7a35c',3.8,2.4,1.7);underShelf.position.set(1.66,2.98,-1.76);deskSpace.add(underShelf);
const rightWash=new T.PointLight('#eaa465',9,3.4,1.8);rightWash.position.set(2.92,2.16,-1.60);deskSpace.add(rightWash);
const rightFill=new T.PointLight('#dcb181',5,3.2,1.9);rightFill.position.set(3.22,1.65,.47);deskSpace.add(rightFill);
const biasTex=texture(128,128,(c,w,h)=>{const grad=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);grad.addColorStop(0,'rgba(251,164,83,.25)');grad.addColorStop(.55,'rgba(246,155,74,.10)');grad.addColorStop(1,'rgba(246,155,74,0)');c.fillStyle=grad;c.fillRect(0,0,w,h);});
const biasGlow=new T.MeshBasicMaterial({map:biasTex,transparent:true,depthWrite:false,opacity:.85,blending:T.AdditiveBlending,color:'#f4b474'});
const wallHalo=plane(scene,3.05*deskScale,1.84*deskScale,-.18*deskScale,deskWorld(V(0,2.30,0)).y,-2.055,biasGlow);wallHalo.renderOrder=1;
let barOn=true;
function switchBar(){barOn=!barOn;barDown.intensity=barOn?25:0;barRear.intensity=barOn?10.5:0;barEmit.color.set(barOn?'#ffc07c':'#242d2e');barBackEmit.color.set(barOn?'#f49a48':'#34302d');wallHalo.visible=barOn;const b=document.getElementById('barToggle');if(b){b.textContent=barOn?'▰ Bar on':'▰ Bar off';b.setAttribute('aria-pressed',String(barOn));}}
let allLightOn=true;
function toggleAllLights(){
 const any=barOn||bubbleOn||!room.classList.contains('is-dark')||allLightOn;const next=!any;
 if(next!==!room.classList.contains('is-dark'))window.Anthology.toggleLamp();
 if(barOn!==next)switchBar();
 allLightOn=next;setBubbleOn(next);setPixies(next);smiskiMaterial.emissiveIntensity=next?.14:.48;wallArtTextures.forEach(r=>{if(r.crop&&r.material.emissive)r.material.emissiveIntensity=next?.22:0;});warmBias.intensity=next?3.5:0;underShelf.intensity=next?3.8:0;rightWash.intensity=next?9:0;rightFill.intensity=next?5:0;bedFill.intensity=next?3.4:0;ambient.intensity=next?.78:.28;mainLight.intensity=next?.47:.13;bounce.intensity=next?5:1.2;
 const b=document.getElementById('lampToggle');b.textContent=next?'☀ Lights on':'☾ Lights off';b.setAttribute('aria-pressed',String(next));
}
const deck=mark(group(deskSpace,-.25,deskY+.105,-1.12),'movies');box(deck,1.88,.21,.53,0,0,0,dark);box(deck,1.85,.17,.016,0,0,.273,black);box(deck,.76,.067,.019,-.44,.022,.284,metal);box(deck,.75,.065,.019,.47,.022,.284,dark);frontLabel(deck,.56,.055,.47,.023,.296,'DVD VIDEO','#141d20','');frontLabel(deck,.53,.043,-.44,-.057,.296,'00:00','#26392f','');for(let i=0;i<4;i++)box(deck,.063,.026,.025,.42+i*.105,-.057,.291,metal);
const xbox=mark(group(deskSpace,2.42,deskY+.45,-1.01),'games');box(xbox,.43,.90,.43,0,0,0,charcoal);for(let i=0;i<6;i++)for(let j=0;j<6;j++)cyl(xbox,.014,.014,.006,-.16+i*.063,.453,-.16+j*.062,black,8);box(xbox,.023,.37,.012,-.15,-.15,.223,black);sphere(xbox,.037,-.134,.34,.226,new T.MeshBasicMaterial({color:'#91b990'}),1,1,.2);
// Bevelled, recognisable Xbox-style wireless controller. Its face stays
// detailed from above as well as from the chair.
const controller=mark(group(deskSpace,2.67,deskY+.020,-.34),'games');controller.rotation.y=.28;controller.scale.setScalar(.77);
const controllerShell=mat('#252d33',.55,.06),controllerGrip=mat('#182026',.84),rubber=mat('#171d20',.86),trim=mat('#68716c',.62,.18);
const outline=new T.Shape();
outline.moveTo(-.22,.105);outline.bezierCurveTo(-.17,.155,-.08,.137,0,.116);outline.bezierCurveTo(.08,.137,.17,.155,.22,.105);
outline.bezierCurveTo(.26,.077,.27,.012,.279,-.047);outline.bezierCurveTo(.29,-.13,.292,-.24,.249,-.264);outline.bezierCurveTo(.206,-.28,.183,-.226,.158,-.167);outline.lineTo(.105,-.084);
outline.bezierCurveTo(.080,-.066,-.080,-.066,-.105,-.084);outline.lineTo(-.166,-.16);outline.bezierCurveTo(-.183,-.226,-.206,-.28,-.249,-.264);outline.bezierCurveTo(-.292,-.24,-.29,-.13,-.279,-.047);outline.bezierCurveTo(-.27,.012,-.26,.077,-.22,.105);
const controllerGeometry=new T.ExtrudeGeometry(outline,{depth:.056,bevelEnabled:true,bevelThickness:.031,bevelSize:.028,bevelSegments:6,curveSegments:24});
const shellPositions=controllerGeometry.attributes.position;
for(let i=0;i<shellPositions.count;i++){const x=shellPositions.getX(i),y=shellPositions.getY(i),z=shellPositions.getZ(i);if(z>.048){const crown=Math.max(0,1-(x/.33)**2-(y/.26)**2);shellPositions.setZ(i,z+.019*crown*Math.min(1,(z-.048)/.039));}}
controllerGeometry.computeVertexNormals();const body=mesh(controller,controllerGeometry,controllerShell,0,.040,0);body.rotation.x=-Math.PI/2;
for(const sign of [-1,1]){
 const grip=sphere(controller,.097,sign*.208,.061,.145,controllerGrip,.78,.77,1.48);grip.rotation.y=sign*.24;
 const bumper=box(controller,.154,.035,.052,sign*.139,.093,-.124,controllerGrip);bumper.rotation.y=sign*.095;
 const trigger=box(controller,.115,.043,.076,sign*.155,.047,-.151,trim);trigger.rotation.x=.15;trigger.rotation.y=sign*.12;
}
const controls=group(controller,0,.046,0);
function stick(x,z){
 cyl(controls,.052,.052,.012,x,.101,z,controllerGrip,28);
 cyl(controls,.027,.030,.038,x,.120,z,rubber,20);
 cyl(controls,.046,.040,.016,x,.146,z,trim,28);
 cyl(controls,.039,.039,.005,x,.157,z,rubber,28);
 const ring=mesh(controls,new T.TorusGeometry(.039,.003,6,28),trim,x,.159,z);ring.rotation.x=Math.PI/2;
}
stick(-.149,-.039);stick(.071,.059);
const dpad=group(controls,-.068,.103,.055);cyl(dpad,.049,.049,.008,0,0,0,controllerGrip,24);
box(dpad,.078,.010,.027,0,.009,0,trim);box(dpad,.027,.010,.078,0,.009,0,trim);
for(const [x,z] of [[-.036,0],[.036,0],[0,-.036],[0,.036]])box(dpad,.008,.006,.008,x,.015,z,rubber);
function controllerSymbol(label,color,x,y,z,w=.026){
 const t=texture(64,64,(c,W,H)=>{c.clearRect(0,0,W,H);c.fillStyle=color;c.font='bold 42px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(label,W/2,H/2);});
 const p=plane(controls,w,w,x,y,z,new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));p.rotation.x=-Math.PI/2;
}
for(const [label,x,z,color] of [['Y',.175,-.079,'#e9c95f'],['X',.136,-.040,'#82b9df'],['B',.214,-.040,'#e07e72'],['A',.175,-.001,'#88c68b']]){
 cyl(controls,.022,.022,.008,x,.102,z,controllerGrip,24);cyl(controls,.018,.018,.010,x,.111,z,mat('#32383a',.34),24);controllerSymbol(label,color,x,.117,z);
}
cyl(controls,.024,.024,.010,0,.103,-.075,mat('#c3c7bc',.55));controllerSymbol('X','#465e4f',0,.110,-.075,.032);
for(const [x,label] of [[-.039,'▣'],[.039,'≡']]){cyl(controls,.011,.011,.008,x,.102,-.034,trim,16);controllerSymbol(label,'#242d2e',x,.108,-.034,.017);}
box(controls,.038,.006,.018,0,.102,.016,controllerGrip);
// Motorized flip-style CD tower: exposed, pivoting jewel-case banks and a narrow control spine.
const rack=mark(group(deskSpace,-2.03,deskY+.59,-1.15),'music');rack.rotation.y=.10;
const rackBlack=mat('#23272b',.43,.10),rackTrim=mat('#626972',.39,.42),rackRail=mat('#3b4148',.52,.24),rackRubber=mat('#16191d',.78),rackLight=new T.MeshBasicMaterial({color:'#f6b36a'});
const rackBase=cyl(rack,.35,.39,.052,0,-.565,0,rackBlack,36);rackBase.scale.z=.80;
const rackFoot=cyl(rack,.285,.31,.025,0,-.592,0,rackRubber,36);rackFoot.scale.z=.78;
roundedBox(rack,.145,1.105,.17,.065,0,.00,.185,rackBlack);
roundedBox(rack,.078,.845,.024,.011,0,-.058,.278,rackTrim);
const rackControl=group(rack,0,.370,.28);
for(let i=0;i<2;i++){const button=cyl(rackControl,.028,.028,.011,0,-i*.075,0,rackRubber,20);button.rotation.x=Math.PI/2;const edge=cyl(rackControl,.022,.022,.008,0,-i*.075,.009,rackTrim,20);edge.rotation.x=Math.PI/2;}
box(rackControl,.035,.013,.013,0,-.154,.011,rackLight);
roundedBox(rack,.105,.11,.16,.036,0,.54,.18,rackBlack);
box(rack,.078,.019,.022,0,.565,.265,rackLight);
const rackSlots=[];let activeRackFlip=null;
for(let row=0;row<16;row++)for(const side of [-1,1]){
 const y=-.49+row*.060,wing=group(rack,side*.155,y,-.12);wing.rotation.y=side*.40;
 // Individual hinged open trays fan outward, revealing the motorized center.
 const tray=group(wing,0,0,0),rest=row>=13?[-.12,-.29,-.52][row-13]:0;tray.rotation.x=rest;
 box(tray,.304,.010,.034,0,0,.025,rackRail);
 for(const x of [-.145,.145])box(tray,.013,.012,.32,x,0,.178,rackTrim);
 box(tray,.304,.012,.025,0,0,.335,rackRubber);
 const hinge=cyl(wing,.018,.018,.28,0,0,.002,rackBlack,8);hinge.rotation.z=Math.PI/2;
 rackSlots.push({tray,rest,entry:null});
}
rackSlots.reverse(); // Begin at the upper flip trays, then fill downward.
function mountRackCase(slot,entry){slot.entry=entry;updateRackCase(slot);}
function updateRackCase(slot){if(!slot.entry)return;slot.tray.updateWorldMatrix(true,false);const q=slot.tray.getWorldQuaternion(new T.Quaternion()),base=deskSpace.getWorldQuaternion(new T.Quaternion());slot.entry.position.copy(deskSpace.worldToLocal(slot.tray.localToWorld(V(0,.021,.17))));slot.entry.quaternion.copy(base.invert().multiply(q));}
function triggerRackFlip(entry){if(activeRackFlip){const old=activeRackFlip.slot;old.tray.rotation.x=old.rest;updateRackCase(old);}const slot=rackSlots.find(s=>s.entry?.userData.entry===entry?.id)||rackSlots[0];activeRackFlip={slot,time:0};}
function animateRackFlip(dt){if(!activeRackFlip)return;const f=activeRackFlip;f.time+=dt;const t=motion?1:Math.min(1,f.time/.84);f.slot.tray.rotation.x=f.slot.rest-.89*Math.sin(Math.PI*t);updateRackCase(f.slot);if(t>=1){f.slot.tray.rotation.x=f.slot.rest;updateRackCase(f.slot);activeRackFlip=null;}}
// Personal frames use the same texture-resolution pipeline as the posters.
// The lower frame is portrait-shaped to fit the new Arch memory.
function picture(x,y,w,h,index){
 const g=group(scene,x,y,-2.003);box(g,w+.065,h+.065,.052,0,0,0,mat('#382a24'));box(g,w+.015,h+.015,.012,0,0,.035,paper);
 const m=new T.MeshBasicMaterial({color:'#c2b19a'});plane(g,w-.065,h-.065,0,0,.044,m);
 if(index<3){
   const ratio=(h-.065)/(w-.065);
   window.AnthologyMemoryImage(index,image=>{const record={material:m,image,ratio,type:'photo',crop:window.AnthologyMemoryCrop(image,ratio),gamma:1};wallArtTextures.push(record);paintWallTexture(record);});
   g.userData.action='photo';g.userData.photo=index;clickable.push(g);
 }
 return g;
}
// Small glow-in-the-dark Smiski-inspired desk figures, sculpted to match
// the reference's poses with round heads and soft, tiny limbs.
const smiskiMaterial=mat('#c5d4a0',.90,0,{emissive:'#99bb65',emissiveIntensity:.14});
const smiskiFace=mat('#66734f',.92);
function smiski(kind,x,z,yaw=0,parent=deskSpace,baseY=deskY){
 const g=group(parent,x,baseY,z);g.rotation.y=yaw;
 const body=(x,y,z,sx,sy,sz)=>sphere(g,1,x,y,z,smiskiMaterial,sx,sy,sz);
 const limb=(a,b,r=.011)=>{
   const d=V(...b).sub(V(...a));const c=mesh(g,new T.CapsuleGeometry(r,Math.max(.001,d.length()-2*r),5,9),smiskiMaterial,...V(...a).add(V(...b)).multiplyScalar(.5).toArray());c.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());
 };
 const face=(x,y,z,turn=0,tilt=0)=>{
   const h=group(g,x,y,z);h.rotation.y=turn;h.rotation.z=tilt;
   sphere(h,1,0,0,0,smiskiMaterial,.036,.037,.034);
   for(const side of [-1,1])sphere(h,.0036,side*.012,.004,.032,smiskiFace,1,1,.48);
   sphere(h,.003,0,-.012,.033,smiskiFace,1,.68,.42);
 };
 if(kind==='lay'){
   body(.018,.029,0,.058,.023,.027);face(-.054,.038,.013,-.10,.22);
   limb([-.01,.032,.020],[-.041,.012,.039]);limb([-.041,.012,.039],[-.072,.011,.031]);
   limb([.061,.027,-.013],[.101,.014,-.018]);limb([.061,.027,.013],[.096,.016,.024]);
 }else if(kind==='push'){
   const torso=body(-.010,.088,0,.027,.045,.022);torso.rotation.z=-.28;
   face(.008,.148,0,.37,-.10);
   limb([-.022,.065,-.013],[-.049,.027,-.015]);limb([-.049,.027,-.015],[-.060,.010,.002]);
   limb([-.006,.064,.014],[.006,.027,.019]);limb([.006,.027,.019],[.025,.010,.024]);
   limb([.009,.107,-.018],[.046,.122,-.020]);limb([.046,.122,-.020],[.067,.139,-.019]);
   limb([.009,.105,.018],[.046,.115,.030]);limb([.046,.115,.030],[.067,.135,.031]);
 }else if(kind==='sit'){
   body(0,.053,-.008,.027,.037,.022);face(0,.107,-.005,.02,-.12);
   limb([-.015,.045,0],[-.029,.015,.024]);limb([.015,.045,0],[.029,.015,.024]);
   limb([-.024,.069,0],[-.031,.031,.013]);limb([.024,.069,0],[.031,.031,.013]);
 }else if(kind==='skate'){
   const boardMat=mat('#51864a',.78),wheelMat=mat('#3a4936',.72);
   roundedBox(g,.15,.011,.065,.004,0,.026,0,boardMat);
   for(const x of [-.047,.047]){box(g,.012,.007,.063,x,.017,0,metal);for(const z of [-.029,.029]){const w=cyl(g,.013,.013,.011,x,.012,z,wheelMat,12);w.rotation.x=Math.PI/2;}}
   body(.005,.113,0,.028,.047,.025);face(-.005,.175,0,-.12,.06);
   const cap=mat('#609451',.85);sphere(g,1,-.005,.196,-.002,cap,.039,.020,.036);const brim=roundedBox(g,.066,.009,.043,.004,-.005,.188,.033,cap);brim.rotation.x=-.12;
   limb([-.009,.086,0],[-.023,.039,.006],.014);
   limb([.016,.088,-.005],[.052,.063,-.011],.013);limb([.052,.063,-.011],[.062,.095,-.019],.012);
   limb([-.014,.136,0],[-.065,.120,.005]);limb([.021,.137,0],[.071,.123,.017]);
 }else if(kind==='carry'){
   body(0,.078,0,.026,.046,.024);face(-.005,.136,0,-.20,-.07);
   limb([-.011,.057,.009],[-.033,.015,.027],.013);limb([.014,.057,-.005],[.035,.024,-.024],.013);
   limb([-.020,.108,0],[-.031,.163,.012],.012);limb([.020,.109,0],[.034,.166,.011],.012);
 }else if(kind==='peek'){
   body(0,.064,0,.026,.037,.022);face(.006,.115,0,-.23,.12);
   limb([-.016,.047,0],[-.026,.011,.010]);limb([.018,.047,0],[.026,.011,.010]);
   limb([-.02,.080,0],[-.024,.044,.017]);limb([.021,.08,0],[.038,.057,.020]);
 }else{
   body(0,.092,0,.026,.039,.022);face(0,.146,0,.12,-.09);
   limb([-.013,.064,0],[-.018,.010,.005]);limb([.013,.064,0],[.021,.010,.005]);
   limb([-.022,.108,0],[-.032,.071,.005]);limb([.022,.108,0],[.033,.080,.018]);
 }
 return g;
}
const recliningSmiski=smiski('lay',.33,-.91,.25);recliningSmiski.position.y=deskY+.214;
const pushingSmiski=smiski('push',soda.position.x-.148,soda.position.z,.02);
const peekingSmiski=smiski('peek',1.84,-.77,-.43);
peekingSmiski.scale.setScalar(.85);
// Two tiny reference-inspired poses on the cabinet top.
{
 const top=caseBottom+caseH+.015;
 const skateboarder=smiski('skate',-1.36,.205,.27,floorBookcase,top);skateboarder.scale.setScalar(.87);
 const team=group(floorBookcase,.685,top,.214);team.rotation.y=-.10;team.scale.setScalar(.83);
 smiski('carry',-.061,0,-.16,team,0);smiski('carry',.061,0,-.08,team,0);
 const parcel=mat('#90ac51',.85);roundedBox(team,.255,.053,.084,.005,0,.192,.011,parcel);
 const text=texture(128,32,(c,w,h)=>{c.fillStyle='#8fac52';c.fillRect(0,0,w,h);c.fillStyle='#47683e';c.textAlign='center';c.font='bold 22px monospace';c.fillText('SMISKI',64,23);});
 plane(team,.246,.046,0,.192,.054,new T.MeshBasicMaterial({map:text}));
}

const pictures=[picture(2.70,2.85,.63,.46,0),picture(3.43,2.61,.56,.42,1),picture(2.89,2.24,.48,.62,2)];
for(const k of Object.keys(mediaMeshes))contents[k]=group(k==='books'||k==='art'?scene:deskSpace);
function discard(g){for(const m of [...g.children]){g.remove(m);m.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material?.userData?.owned){o.material.map?.dispose();o.material.dispose();}});}for(let i=clickable.length-1;i>=0;i--)if(clickable[i].userData.media===g.userData.category&&(clickable[i].userData.entry||clickable[i].userData.overflowMarker))clickable.splice(i,1);}
const palette=['#4f6356','#ac7247','#344a60','#ae914f','#893f35','#60776c'];
const cOf=(e,i)=>/^#[\da-f]{6}$/i.test(e.color)?e.color:palette[i%palette.length];
function caseBox(parent,e,i,w,h,d){let g=group(parent);const color=cOf(e,i);box(g,w,h,d,0,0,0,mat(color));frontLabel(g,w*.94,h*.87,0,0,d/2+.002,e.title,color);return g;}
function drawEntries(data){if(typeof clearHover==='function')clearHover();Object.assign(collections,data);paintStats(data);
  for(const k of Object.keys(mediaMeshes)){contents[k].userData.category=k;discard(contents[k]);mediaMeshes[k]=[];}
  const books=data.books||[],wallBooks=books.slice(0,12);let ranges=[wallBooks.slice(0,Math.ceil(wallBooks.length*.58)),wallBooks.slice(Math.ceil(wallBooks.length*.58))];
  ranges.forEach((row,r)=>{
    const shelf=shelves[r],stack=row.filter((e,i)=>i%4===3).slice(0,5),upright=row.filter(e=>!stack.includes(e));
    const available=stack.length?1.94:2.48;const width=Math.min(.17,available/Math.max(1,upright.length));
    upright.forEach((e,i)=>{
      const h=.30+(i*13%24)/100,d=.23+(i%3)*.025;
      const g=group(contents.books,shelf.position.x-1.24+i*width,shelf.position.y+.05+h/2,-1.70+(i%3)*.012);
      g.rotation.z=i%7===4?.12:i%6===1?-.07:0;g.rotation.y=(i%3-1)*.045;
      box(g,width*.92,h,d,0,0,0,mat(cOf(e,i)));box(g,width*.78,h*.91,d*.66,0,0,-.016,paper);
      const title=texture(96,300,(c,w,h)=>{c.fillStyle=cOf(e,i);c.fillRect(0,0,w,h);c.strokeStyle='#f2dbad88';c.strokeRect(7,8,w-14,h-16);c.translate(w/2,15);c.rotate(Math.PI/2);c.fillStyle='#fff2d3';c.font='bold 22px Georgia';c.fillText(e.title.slice(0,22),0,5);});
      plane(g,width*.89,h*.95,0,0,d/2+.003,new T.MeshBasicMaterial({map:title}));mark(g,'books',e.id);mediaMeshes.books.push(g);
    });
    let height=0;
    stack.forEach((e,i)=>{
      const h=.048+(i%3)*.012,g=group(contents.books,shelf.position.x+.96+(i%2)*.04,shelf.position.y+.05+height+h/2,-1.69+(i%3)*.01);
      g.rotation.y=(i%3-1)*.11;const c=cOf(e,i);box(g,.46,h,.29,0,0,0,mat(c));box(g,.428,h*.60,.257,0,0,-.007,paper);
      frontLabel(g,.44,h*.81,0,0,.15,e.title,c);height+=h;mark(g,'books',e.id);mediaMeshes.books.push(g);
    });
  });
  // Additional logged books fill the new floor case; no invented titles are added.
  const lowerBooks=books.slice(12,48);const shelfOrder=[6,7,4];
  for(let j=0;j<shelfOrder.length;j++){
    const row=lowerBooks.slice(j*12,j*12+12),cubby=floorCubby[shelfOrder[j]];const stacked=row.length>5&&j%2===1?row.slice(-3):[],standing=row.slice(0,row.length-stacked.length);
    let offset=.052;const available=cubby.w-(stacked.length?.29:.085),width=Math.min(.107,available/Math.max(1,standing.length));
    const make=(e,x,y,z,tilt=0)=>{const pos=floorBookcase.localToWorld(V(x,y,z)),g=group(contents.books,pos.x,pos.y,pos.z);g.rotation.y=-Math.PI/2;g.rotation.z=tilt;mark(g,'books',e.id);g.userData.floorShelf=true;mediaMeshes.books.push(g);return g;};
    standing.forEach((e,i)=>{const h=Math.min(cubby.h-.037,.196+((j*17+i*13)%10)/100),d=.225+(i%3)*.02,w=width*.91,g=make(e,cubby.x+offset+width/2,cubby.y+h/2+.01,.145+(i%3)*.009,i%7===5?.045:0);offset+=width;const color=cOf(e,i+j);box(g,w,h,d,0,0,0,mat(color));box(g,w*.78,h*.9,d*.72,0,0,-.01,paper);const title=texture(80,250,(c,W,H)=>{c.fillStyle=color;c.fillRect(0,0,W,H);c.strokeStyle='#ead4a766';c.strokeRect(6,7,W-12,H-14);c.translate(W/2,14);c.rotate(Math.PI/2);c.fillStyle='#fff2d3';c.font='bold 19px Georgia';c.fillText(e.title.slice(0,23),0,5);});plane(g,w*.89,h*.95,0,0,d/2+.003,new T.MeshBasicMaterial({map:title}));});
    let stackY=cubby.y+.014;stacked.forEach((e,i)=>{const h=.036+(i%3)*.009,g=make(e,cubby.x+cubby.w-.17+(i%2)*.012,stackY+h/2,.13);const color=cOf(e,i+j);box(g,.265,h,.25,0,0,0,mat(color));box(g,.24,h*.67,.22,0,0,-.007,paper);frontLabel(g,.25,h*.85,0,0,.128,e.title,color);stackY+=h;});
  }
  // Albums populate real slots only; empty trays remain visibly open.
  for(const slot of rackSlots){slot.entry=null;slot.tray.rotation.x=slot.rest;}activeRackFlip=null;
  (data.music||[]).slice(0,rackSlots.length).forEach((e,i)=>{const g=caseBox(contents.music,e,i,.275,.025,.285);box(g,.284,.008,.291,0,.012,0,mat('#b1b5b7',.26,.14));mark(g,'music',e.id);mediaMeshes.music.push(g);mountRackCase(rackSlots[i],g);});
  const extras=(data.music||[]).slice(rackSlots.length, rackSlots.length+16);
  extras.forEach((e,i)=>{const g=caseBox(contents.music,e,i,.40,.032,.37),row=i%8,col=Math.floor(i/8);g.position.set(-1.99+col*.43+(row%3-1)*.017,deskY+.016+row*.032,-.64+(row%3-1)*.02);g.rotation.y=.18+(row%4-1.5)*.034;mark(g,'music',e.id);mediaMeshes.music.push(g);});
  // One grounded, inward-facing, uneven vertical stack per medium. All
  // remaining entries are available on their monitor rather than overflowing the desk.
  for(const k of ['movies','games']){
    const entries=data[k]||[],film=k==='movies',max=film?10:8;
    let height=0;const x=film?-2.66:2.98,z=film?-1.23:-.99;
    entries.slice(0,max).forEach((e,i)=>{
      const h=.028+(i%4)*.003,w=film?.48:.43,d=film?.34:.31;
      const g=caseBox(contents[k],e,i,w,h,d);g.position.set(x+(i%3-1)*.026,deskY+height+h/2,z+(i*7%5-2)*.013);
      g.rotation.y=(film?Math.PI/4:-Math.PI/4)+(i*13%9-4)*.025; // front spine turns toward the seated viewer
      height+=h;mark(g,k,e.id);mediaMeshes[k].push(g);
    });
    // Overflow lives in its own floor cubbies rather than towering on the desk.
    const bays=film?[5,2,3]:[0,1],capacity=18,overflow=entries.slice(max);
    const plastic=film?charcoal:mat('#416c39',.46,.02);
    for(let j=0;j<bays.length;j++){
      const cubby=floorCubby[bays[j]],row=overflow.slice(j*capacity,(j+1)*capacity);
      const stack=row.length>=6&&j%2===0?row.slice(-3):[],standing=row.slice(0,row.length-stack.length);
      const h=film?.249:.224,depth=film?.18:.172,available=cubby.w-(stack.length?.32:.10),width=Math.min(.060,available/Math.max(1,standing.length));
      const put=(e,xx,yy,zz,angle=0)=>{const g=group(floorBookcase,xx,yy,zz);g.rotation.z=angle;contents[k].attach(g);mark(g,k,e.id);g.userData.floorShelf=true;mediaMeshes[k].push(g);return g;};
      standing.forEach((e,i)=>{
        const w=width*.95,g=put(e,cubby.x+.055+i*width+w/2,cubby.y+h/2+.01,.21+(i%3)*.005,i%9===7?.027:0),color=cOf(e,i+j);
        box(g,w,h,depth,0,0,0,plastic);
        const spine=texture(64,300,(c,W,H)=>{c.fillStyle=color;c.fillRect(0,0,W,H);c.fillStyle=film?'#d5d3ca':'#668e48';c.fillRect(0,0,W,45);c.fillStyle=film?'#24282a':'#e9eed8';c.font='bold 13px sans-serif';c.textAlign='center';c.fillText(film?'DVD':'GAME',W/2,27);c.textAlign='left';c.translate(W/2,55);c.rotate(Math.PI/2);c.font='bold 19px sans-serif';c.fillStyle='#fff1da';c.fillText(e.title.slice(0,23),0,6);});
        plane(g,w*.92,h*.94,0,0,depth/2+.002,new T.MeshBasicMaterial({map:spine}));
      });
      let stackH=0;stack.forEach((e,i)=>{const thickness=.038,g=put(e,cubby.x+cubby.w-.18+(i%2)*.013,cubby.y+.01+stackH+thickness/2,.20+(i%3)*.012);g.rotation.y+=.04*(i-1);box(g,.27,thickness,.22,0,0,0,plastic);frontLabel(g,.25,.032,0,0,.112,e.title,cOf(e,i+j));stackH+=thickness;});
    }
    if(overflow.length>bays.length*capacity){const cubby=floorCubby[bays[bays.length-1]],g=group(floorBookcase,cubby.x+cubby.w-.13,cubby.y+.042,.31);contents[k].attach(g);box(g,.20,.064,.024,0,0,0,dark);frontLabel(g,.18,.055,0,0,.014,'+'+(overflow.length-bays.length*capacity)+' more','#182c34');mark(g,k);g.userData.overflowMarker=true;}
  }

}
// Paint an Xbox-generation-inspired tile dashboard onto the physical screen.
const gameScreenCovers=new Map();function gameScreenCover(e){if(!e?.cover)return null;let url;try{url=new URL(e.cover,location.href);if(!['http:','https:'].includes(url.protocol)||url.username||url.password)return null;}catch{return null;}if(!gameScreenCovers.has(url.href)){const im=new Image();im.crossOrigin='anonymous';gameScreenCovers.set(url.href,im);im.onload=()=>{if(screenSelections.games||screenSelections.movies)updateScreens(activeScreen||'games',collections[activeScreen]?.find(x=>x.id===screenSelections[activeScreen]?.entryId),collections[activeScreen]?.length||0);};im.src=url.href;}const im=gameScreenCovers.get(url.href);return im.complete&&im.naturalWidth?im:null;}
function drawGameHome(c,w,h,list){const font=renderMode==='smooth'?'system-ui':'Pixelify, monospace';c.fillStyle='#101214';c.fillRect(0,0,w,h);c.fillStyle='#e7eae2';c.beginPath();c.arc(30,25,11,0,Math.PI*2);c.fill();c.fillStyle='#1d952a';c.font='bold 17px '+font;c.textAlign='center';c.fillText('×',30,31);c.textAlign='left';c.fillStyle='#fbfcf7';c.font='bold 19px '+font;c.fillText('Home',52,31);c.fillStyle='#7e8980';c.font='15px '+font;c.fillText('My games',120,31);c.textAlign='right';c.fillStyle='#e0e6df';c.fillText('Anthology',w-16,30);c.textAlign='left';
 const x=16,y=52,gap=5,profileW=93,largeW=230,tileW=110,tileH=99;const solid=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};solid(x,y,profileW,211,'#188d29');c.fillStyle='#e2f4dd';c.font='bold 35px '+font;c.fillText('◈',x+12,y+45);c.font='bold 16px '+font;c.fillText('Anthology',x+10,y+158);c.font='13px '+font;c.fillText(list.length+' logged',x+10,y+184);solid(x,y+216,profileW,58,'#147f23');c.fillStyle='#fff';c.font='bold 15px '+font;c.fillText('+ Log game',x+6,y+251);
 function tile(e,x,y,tw,th,feature=false){solid(x,y,tw,th,e?cOf(e,0):'#262c28');const im=gameScreenCover(e);if(im){const scale=Math.max(tw/im.naturalWidth,th/im.naturalHeight),iw=im.naturalWidth*scale,ih=im.naturalHeight*scale;c.save();c.beginPath();c.rect(x,y,tw,th);c.clip();c.drawImage(im,x+(tw-iw)/2,y+(th-ih)/2,iw,ih);c.restore();}else{c.fillStyle='#ffffff36';c.font='bold '+(feature?70:42)+'px '+font;c.textAlign='center';c.fillText(e?.title?.slice(0,1).toUpperCase()||'▣',x+tw/2,y+th/2+10);c.textAlign='left';}solid(x,y+th-29,tw,29,'#080c0cbb');c.fillStyle='#f6f8f2';c.font='bold '+(feature?16:11)+'px '+font;const title=e?.title||'Your game library';let shown=title;while(c.measureText(shown).width>tw-12&&shown.length>1)shown=shown.slice(0,-1);c.fillText(shown,x+6,y+th-11);}
 tile(list[0],x+profileW+gap,y,largeW,211,true);const xx=x+profileW+gap+largeW+gap;for(let i=0;i<4;i++){const e=list[i+1],tx=xx+(i%2)*(tileW+gap),ty=y+Math.floor(i/2)*(tileH+gap);if(e)tile(e,tx,ty,tileW,tileH);else{solid(tx,ty,tileW,tileH,i===0?'#168d25':'#262c28');c.fillStyle='#e9f4e7';c.font='bold 14px '+font;c.fillText(i===0?'＋ Add game':i===1?'My games':i===2?'Library':'',tx+9,ty+tileH-15);}}
 const rest=list.slice(5,8);for(let i=0;i<3;i++){const tx=x+profileW+gap+i*154;if(rest[i])tile(rest[i],tx,y+216,149,58);else{solid(tx,y+216,149,58,i===0?'#11791e':'#232726');c.fillStyle='#d3e7cf';c.font='13px '+font;c.fillText(i===0?'My collection':i===1?(list.length+' Games'):'',tx+10,y+249);}}
}
function drawFilmHome(c,w,h,list){const font=renderMode==='smooth'?'system-ui':'Pixelify, monospace';c.fillStyle='#171c23';c.fillRect(0,0,w,h);c.fillStyle='#101417';c.fillRect(0,0,w,68);for(let i=0;i<3;i++){c.fillStyle=['#ff9b3a','#57c94c','#38a5e4'][i];c.beginPath();c.arc(73+i*9,22,6,0,Math.PI*2);c.fill();}c.font='bold 19px '+font;c.fillStyle='#edf0ef';c.fillText('Anthology',105,29);c.font='11px '+font;c.fillStyle='#ccd5d9';['Films / TV','Reviews','Watchlist','Diary'].forEach((s,i)=>c.fillText(s,12+i*75,57));c.fillStyle='#48cd70';c.fillRect(8,65,70,3);c.fillStyle='#29323b';c.fillRect(10,79,280,29);c.font='bold 13px '+font;c.fillStyle='#e8eeed';c.fillText(list.length+' logged',18,98);
 const latest=[...list].sort((a,b)=>(b.date||'').localeCompare(a.date||'')||a.title.localeCompare(b.title)),rated=latest.filter(e=>e.rating!=null).sort((a,b)=>b.rating-a.rating);const cardW=87,cardH=126;function label(title,y){c.font='bold 15px '+font;c.fillStyle='#edf1ef';c.fillText(title,11,y);}function card(e,x,y){c.fillStyle=e?cOf(e,0):'#2b343b';c.fillRect(x,y,cardW,cardH);const im=gameScreenCover(e);if(im){const scale=Math.max(cardW/im.naturalWidth,cardH/im.naturalHeight),iw=im.naturalWidth*scale,ih=im.naturalHeight*scale;c.save();c.beginPath();c.rect(x,y,cardW,cardH);c.clip();c.drawImage(im,x+(cardW-iw)/2,y+(cardH-ih)/2,iw,ih);c.restore();}else{c.fillStyle='#ffffff33';c.fillRect(x+6,y+10,cardW-12,cardH-20);c.fillStyle='#e4e5dd';c.font='bold 13px '+font;c.textAlign='center';const words=(e?.title||'Poster').split(' ');let line='',row=0;words.forEach(word=>{const next=line?line+' '+word:word;if(c.measureText(next).width>cardW-10&&line){c.fillText(line,x+cardW/2,y+42+row++*15);line=word;}else line=next;});if(line)c.fillText(line.slice(0,18),x+cardW/2,y+42+row*15);c.textAlign='left';}c.fillStyle='#61cf7b';c.font='11px '+font;c.fillText(e?.rating==null?'—':'★'.repeat(Math.round(e.rating)),x+2,y+cardH+13);}
 label('Recently logged',130);if(latest.length)latest.slice(0,3).forEach((e,i)=>card(e,12+i*96,141));else{c.font='13px '+font;c.fillStyle='#9ba9b0';c.fillText('Your film diary is empty.',14,164);}label('Highest rated',306);if(rated.length)rated.slice(0,3).forEach((e,i)=>card(e,12+i*96,317));else{c.font='13px '+font;c.fillStyle='#9ba9b0';c.fillText('No rated entries yet.',14,340);}c.fillStyle='#2d3944';c.fillRect(0,465,w,35);c.font='bold 14px '+font;c.fillStyle='#a9bdc9';c.fillText('▤ Films',13,487);c.fillText('◉ All',90,487);c.fillStyle='#55d36d';c.fillText('＋ Log',160,487);c.fillStyle='#a9bdc9';c.fillText('▣ Diary',230,487);
}
function updateScreens(category,entry,count){activeScreen=category;
  if(category){screenSelections[category]={entryId:entry?.id};}else{delete screenSelections.games;delete screenSelections.movies;}
  for(const [name,info] of Object.entries(screenTex)){
    const category=name==='main'?'games':'movies';const active=Object.hasOwn(screenSelections,category);
    const list=collections[category]||[],entry=list.find(e=>e.id===screenSelections[category]?.entryId)||list[0],count=list.length;
    info.material.map?.dispose();info.material.map=null;info.material.color.set(active?'#ffffff':'#142327');
    if(active){const isFilm=category==='movies';info.material.map=texture(isFilm?300:600,isFilm?500:338,(c,w,h)=>{
      if(!isFilm){drawGameHome(c,w,h,list);return;}drawFilmHome(c,w,h,list);return;
      c.fillStyle='#071c26';c.fillRect(0,0,w,h);c.fillStyle='#ff9a4c';c.fillRect(0,0,w,5);c.fillStyle='#f8e0b5';c.font='bold 17px monospace';c.fillText(isFilm?'FILM / TV':'GAME LIBRARY',18,31);c.fillStyle='#8aafa8';c.font='13px monospace';c.fillText(count+' LOGGED',18,50);
      if(isFilm){list.slice(0,11).forEach((e,i)=>{c.fillStyle=e.id===entry?.id?'#38565b':'#142d36';c.fillRect(12,65+i*36,w-24,30);c.fillStyle=cOf(e,i);c.fillRect(18,70+i*36,19,20);c.fillStyle='#ffe6c3';c.font='bold 11px sans-serif';c.fillText(e.title.slice(0,27),44,84+i*36);c.fillStyle='#e8ae6e';c.fillText(e.rating==null?'—':e.rating+'★',w-46,84+i*36);});}
      else{c.fillStyle=cOf(entry||{},0);c.fillRect(20,72,150,230);c.fillStyle='#fff2cf';c.font='bold 22px Georgia';c.fillText((entry?.title||'Your game library').slice(0,23),195,118);c.font='15px monospace';c.fillText((entry?.creator||'Choose a game').slice(0,30),195,148);c.fillStyle='#ffa64b';c.fillText(entry?.rating==null?'UNRATED':entry.rating+'/5  ★',195,178);c.strokeStyle='#658b86';c.strokeRect(195,204,170,36);c.font='13px sans-serif';c.fillText('VIEW COLLECTION',209,226);}
      if(!list.length){c.fillStyle='#b7cdc8';c.font='14px sans-serif';c.fillText('No entries yet',18,90);}
    });}
    info.material.needsUpdate=true;
  }
}
// When a book is selected, a physical two-page prop comes forward onto the desk.
function popProp(category,entry){
  if(selectedProp){selectedProp.removeFromParent();selectedProp=null;}if(!['books','music'].includes(category))return;
  const item=entry||{title:category==='books'?'Your book':'Your CD',creator:'',color:'#17616d'};if(category==='music')triggerRackFlip(entry);
  selectedProp=group(deskSpace);propProgress=0;
  const width=category==='books'?.28:.27,depth=category==='books'?.37:.30;
  const left=group(selectedProp,-width/2,0,0),right=group(selectedProp,width/2,0,0);
  const binding=category==='books'?mat(cOf(item,0)):charcoal;
  for(const panel of [left,right]){
    box(panel,width,.017,depth,0,0,0,binding);
    box(panel,width*.94,.016,depth*.95,0,.018,0,category==='books'?paper:mat('#b4b6ac',.55));
  }
  if(category==='books'){
    for(let i=0;i<7;i++)box(left,.19,.001,.003,0,.028,-.12+i*.032,mat('#a2977d'));
    const p=plane(right,.22,.31,0,.029,0,new T.MeshBasicMaterial({map:labelTexture(item.title,item.creator,'#e4d0a7')}));p.rotation.x=-Math.PI/2;
  }else{
    const cd=cyl(left,.116,.116,.006,0,.030,0,mat('#98a9a8',.25,.7));cyl(left,.021,.021,.008,0,.036,0,black);const ring=mesh(left,new T.TorusGeometry(.079,.002,6,30),cream,0,.035,0);ring.rotation.x=Math.PI/2;
  }
  bookOpen={left,right};
  const origin=mediaMeshes[category].find(o=>o.userData.entry===item.id);
  selectedProp.userData.start=origin?deskSpace.worldToLocal(origin.getWorldPosition(V(0,0,0))):
    category==='books'?deskSpace.worldToLocal(V(-2.0,2.68,-1.5)):V(-2.03,1.5,-1.5);
  selectedProp.userData.end=V(-.35,deskY+.043,.115);selectedProp.userData.category=category;
  selectedProp.position.copy(selectedProp.userData.start);
}
function zoomObject(category,entry){
  leaveHome();clearTimeout(focusTimer);clearTimeout(focusFollow);monitorFocus=null;monitorInterface.hidden=true;monitorInterface.classList.remove('ready');
  objectFocus=category;objectInterface.hidden=false;objectInterface.classList.remove('ready');
  const located=mediaMeshes[category]?.find(m=>m.userData.entry===entry?.id);const pair=category==='books'&&located?.userData.floorShelf?[V(2.3,1.55,1.45),located.getWorldPosition(V(0,0,0))]:targets[category];goalPos=pair[0].clone();goalLook=pair[1].clone();goalUp=V(0,1,0);
  popProp(category,entry);
  const continueZoom=()=>{const width=category==='books'?.56:.54,depth=category==='books'?.37:.30;const f=Math.tan(goalFov*Math.PI/360);const height=Math.max(depth,width/cam.aspect)/(2*f*.85);
    const end=selectedProp.userData.end;goalPos=deskWorld(V(end.x,end.y+.029+height,end.z+.001));goalLook=deskWorld(V(end.x,end.y+.029,end.z));goalUp=V(0,0,-1);
  };
  if(motion)continueZoom();else focusFollow=setTimeout(continueZoom,490);
}
function alignObject(){
  if(!objectFocus||!selectedProp)return;
  const w=objectFocus==='books'?.56:.54,d=objectFocus==='books'?.37:.30;
  const corners=[V(-w/2,.031,-d/2),V(w/2,.031,-d/2),V(-w/2,.031,d/2),V(w/2,.031,d/2)].map(p=>selectedProp.localToWorld(p).project(cam));
  const rw=room.clientWidth,rh=room.clientHeight;
  const xs=corners.map(p=>(p.x+1)*rw/2),ys=corners.map(p=>(1-p.y)*rh/2);
  const x=Math.min(...xs),y=Math.min(...ys),width=Math.max(...xs)-x,height=Math.max(...ys)-y;
  if(width<40||height<40)return;
  Object.assign(objectInterface.style,{left:x+'px',top:y+'px',width:width+'px',height:height+'px'});
  objectInterface.classList.toggle('ready',propProgress>.94&&cam.position.distanceTo(goalPos)<.07&&look.distanceTo(goalLook)<.04&&cam.up.distanceTo(goalUp)<.08);
}
const targets={books:[V(-1.63,2.66,1.75),V(-1.70,2.58,-1.72)],music:[V(-2.0,1.65,1.12),V(-2.03,1.48,-1.10)].map(deskWorld),movies:[V(.75,1.98,2.05),V(1.55,1.98,-1.08)].map(deskWorld),games:[V(.04,2.10,2.08),V(-.20,1.90,-1.18)].map(deskWorld),art:[V(-1.94,2.90,1.45),V(-1.94,2.90,-2.0)]};
function focusTravel(){
 leaveHome();clearTimeout(focusTimer);clearTimeout(focusFollow);goalUp=V(0,1,0);
 const fit=Math.max(mapH,mapW/cam.aspect)/(2*Math.tan(goalFov*Math.PI/360)*.81);
 mapBoard.updateWorldMatrix(true,false);goalPos=mapBoard.localToWorld(V(0,0,fit+.1));goalLook=mapBoard.localToWorld(V(0,0,.052));
 focusTimer=setTimeout(()=>window.Anthology.openTravel(),motion?0:620);
}
function focusNote(kind,action){
 leaveHome();clearTimeout(focusTimer);clearTimeout(focusFollow);const item=kind==='stats'?statsNote:queueNotes[kind]?.g||notebook;const p=item.position;
 goalUp=V(0,1,0);goalPos=deskWorld(V(p.x,1.80,1.28));goalLook=deskWorld(V(p.x,1.0,p.z));
 const overhead=()=>{goalUp=V(0,0,-1);goalPos=deskWorld(V(p.x,1.85,p.z+.001));goalLook=deskWorld(p);};
 if(motion){overhead();action();}else{focusFollow=setTimeout(overhead,380);focusTimer=setTimeout(action,1040);}
}
function returnHome(){
  clearTimeout(focusTimer);clearTimeout(focusFollow);monitorFocus=null;objectFocus=null;monitorInterface.hidden=true;objectInterface.hidden=true;monitorInterface.classList.remove('ready');objectInterface.classList.remove('ready');
  homeActive=true;setHomeFraming();goalUp=V(0,1,0);
}
function zoomMonitor(category,entry,count){
  leaveHome();clearTimeout(focusTimer);clearTimeout(focusFollow);
  updateScreens(category,entry,count);
  objectFocus=null;objectInterface.hidden=true;objectInterface.classList.remove('ready');goalUp=V(0,1,0);const name=category==='games'?'main':'portrait';const info=screenTex[name];
  monitorFocus=name;monitorInterface.hidden=false;monitorInterface.classList.remove('ready');
  // Align the camera to the actual display's normal, then fill the viewport.
  const v=Math.tan(goalFov*Math.PI/360), fit=Math.max(info.h,info.w/cam.aspect)/(2*v*0.86);
  info.group.updateWorldMatrix(true,false);
  goalPos=info.group.localToWorld(V(0,0,fit+.084));goalLook=info.group.localToWorld(V(0,0,.084));
}
function alignMonitor(){
  if(!monitorFocus)return;
  const info=screenTex[monitorFocus],corners=[V(-info.w/2,-info.h/2,.087),V(info.w/2,-info.h/2,.087),V(info.w/2,info.h/2,.087),V(-info.w/2,info.h/2,.087)].map(p=>info.group.localToWorld(p).project(cam));
  const w=room.clientWidth,h=room.clientHeight;
  const xs=corners.map(p=>(p.x+1)*w/2),ys=corners.map(p=>(1-p.y)*h/2);
  const x=Math.min(...xs),y=Math.min(...ys),width=Math.max(...xs)-x,height=Math.max(...ys)-y;
  if(width<40||height<40)return;
  Object.assign(monitorInterface.style,{left:x+'px',top:y+'px',width:width+'px',height:height+'px'});
  monitorInterface.classList.toggle('ready',cam.position.distanceTo(goalPos)<.09&&look.distanceTo(goalLook)<.06);
}
function focus(category,id,action){
  leaveHome();const pair=targets[category];if(!pair){action();return;}clearTimeout(focusTimer);clearTimeout(focusFollow);
  const entry=(collections[category]||[]).find(e=>e.id===id)||(collections[category]||[])[0];goalUp=V(0,1,0);goalPos=pair[0].clone();goalLook=pair[1].clone();if(category==='books'||category==='music')popProp(category,entry);
  if(['movies','games'].includes(category))updateScreens(category,entry,(collections[category]||[]).length);
  if(entry&&['books','music'].includes(category)&&!motion){
    const x=-.35;
    focusFollow=setTimeout(()=>{goalPos=deskWorld(V(x,1.82,1.37));goalLook=deskWorld(V(x,1.02,.115));},440);
    focusTimer=setTimeout(action,1260);
  }else focusTimer=setTimeout(action,motion?0:660);
}
const ray=new T.Raycaster();
let dragState=null;
function resetView(){viewYaw=0;viewPitch=0;if(!homeActive)returnHome();else setHomeFraming();}
renderer.domElement.addEventListener('pointerdown',ev=>{
  if(!fullViewport||!homeActive||ev.button!==0||!ev.isPrimary)return;
  dragState={id:ev.pointerId,x:ev.clientX,y:ev.clientY,yaw:viewYaw,pitch:viewPitch,active:false};
});
function dragMove(ev){
  if(!dragState||dragState.id!==ev.pointerId||!homeActive)return false;
  const dx=ev.clientX-dragState.x,dy=ev.clientY-dragState.y;
  if(!dragState.active&&Math.hypot(dx,dy)<7)return false;
  if(!dragState.active){
    dragState.active=true;clearHover();
    try{renderer.domElement.setPointerCapture(ev.pointerId);}catch{}
    renderer.domElement.style.cursor='grabbing';
  }
  const scale=1.15/Math.max(350,Math.min(room.clientWidth,room.clientHeight));
  viewYaw=T.MathUtils.clamp(dragState.yaw+dx*scale,-1.13,.99);
  viewPitch=T.MathUtils.clamp(dragState.pitch-dy*scale,-.25,.25);
  setHomeFraming();return true;
}
function endDrag(ev){
  if(!dragState||dragState.id!==ev.pointerId)return false;
  const dragged=dragState.active;dragState=null;
  if(renderer.domElement.hasPointerCapture(ev.pointerId))renderer.domElement.releasePointerCapture(ev.pointerId);
  if(dragged)renderer.domElement.style.cursor='grab';
  return dragged;
}
renderer.domElement.addEventListener('pointercancel',endDrag);
renderer.domElement.addEventListener('lostpointercapture',endDrag);
renderer.domElement.addEventListener('keydown',ev=>{if(fullViewport&&homeActive&&ev.key==='Home'){ev.preventDefault();resetView();}});
renderer.domElement.addEventListener('pointerup',ev=>{if(endDrag(ev))return;clearHover();const rect=renderer.domElement.getBoundingClientRect();ray.setFromCamera(new T.Vector2((ev.clientX-rect.left)/rect.width*2-1,-(ev.clientY-rect.top)/rect.height*2+1),cam);const hits=ray.intersectObjects(clickable,true);for(const h of hits){let o=h.object;while(o&&!o.userData.media&&!o.userData.action)o=o.parent;if(!o)continue;if(o.userData.action==='lamp'){window.Anthology.toggleLamp();return;}if(o.userData.action==='barlight'){switchBar();return;}if(o.userData.action==='bubblelamp'){setBubbleOn(!bubbleOn);return;}if(o.userData.action==='log'){window.Anthology.openLog();return;}if(o.userData.action==='queue'){window.Anthology.openQueue(o.userData.queue);return;}if(o.userData.action==='stats'){window.Anthology.openStats();return;}if(o.userData.action==='travel'){focusTravel();return;}if(o.userData.action==='photo'){leaveHome();if(o.userData.photoFace){const face=o.userData.photoFace,y=o.userData.photoCenter;goalPos=face.localToWorld(V(0,y,.88));goalLook=face.localToWorld(V(0,y,.03));goalUp=V(0,1,0);}else{const p=pictures[o.userData.photo].position;goalPos=V(p.x,p.y,.15);goalLook=p.clone();}setTimeout(()=>window.Anthology.openPhoto(o.userData.photo),motion?0:580);return;}window.Anthology.selectObject(o.userData.media,o.userData.entry);return;}});
let hovered=null,hoverMaterials=[];
const mediaHint=document.createElement('div');mediaHint.className='media-hint';mediaHint.hidden=true;room.append(mediaHint);
const names={books:'Bookshelf',movies:'Film / TV',music:'CD collection',games:'Game library',art:'Art collection'};
function clearHover(){
  for(const [object,original,clone] of hoverMaterials){object.material=original;clone.dispose();}
  hoverMaterials=[];hovered=null;mediaHint.hidden=true;renderer.domElement.style.cursor=fullViewport&&homeActive?'grab':'default';
}
function applyHover(target){
  if(target===hovered)return;clearHover();if(!target)return;hovered=target;
  target.traverse(o=>{if(!o.isMesh||!o.material||Array.isArray(o.material))return;
    const original=o.material,clone=original.clone();
    if(clone.color)clone.color.lerp(new T.Color('#ffe088'),.18);
    if(clone.emissive){clone.emissive.lerp(new T.Color('#ffcf55'),.33);clone.emissiveIntensity=Math.max(clone.emissiveIntensity||0,.18);}
    o.material=clone;hoverMaterials.push([o,original,clone]);
  });
  const data=target.userData,k=data.media,entry=collections[k]?.find(e=>e.id===data.entry);
  mediaHint.textContent=(entry?.title||names[k]||(data.action==='travel'?'Travel map':data.action==='photo'?'Wall memory':data.action==='log'?'Log an entry':data.action==='stats'?'Collection stats':data.action==='queue'?queueNotes[data.queue]?.label:data.action==='barlight'?(barOn?'Turn off':'Turn on'):data.action==='bubblelamp'?(bubbleOn?'Turn off':'Turn on'):(lightOn?'Turn off':'Turn on')))+'  ›';
  mediaHint.hidden=false;renderer.domElement.style.cursor='pointer';
}
renderer.domElement.addEventListener('pointermove',ev=>{
  if(dragMove(ev))return;
  const r=renderer.domElement.getBoundingClientRect();ray.setFromCamera(new T.Vector2((ev.clientX-r.x)/r.width*2-1,-(ev.clientY-r.y)/r.height*2+1),cam);
  const hits=ray.intersectObjects(clickable,true);let target=null;
  for(const hit of hits){let o=hit.object;while(o&&!o.userData.media&&!o.userData.action)o=o.parent;if(o){target=o;break;}}
  applyHover(target);if(target){mediaHint.style.left=Math.max(8,Math.min(r.width-190,ev.clientX-r.left+14))+'px';mediaHint.style.top=Math.max(8,Math.min(r.height-38,ev.clientY-r.top+14))+'px';}
});
renderer.domElement.addEventListener('pointerleave',()=>{if(!dragState?.active)clearHover();});
function resize(){const w=room.clientWidth,h=room.clientHeight;if(!w||!h)return;cam.aspect=w/h;if(homeActive){setHomeFraming();}else if(monitorFocus){const info=screenTex[monitorFocus],v=Math.tan(goalFov*Math.PI/360),fit=Math.max(info.h,info.w/cam.aspect)/(2*v*.86);goalPos=info.group.localToWorld(V(0,0,fit+.084));goalLook=info.group.localToWorld(V(0,0,.084));}else if(objectFocus&&selectedProp&&goalUp.z<-.9){const width=objectFocus==='books'?.56:.54,depth=objectFocus==='books'?.37:.30,height=Math.max(depth,width/cam.aspect)/(2*Math.tan(goalFov*Math.PI/360)*.85),end=selectedProp.userData.end;goalPos=deskWorld(V(end.x,end.y+.029+height,end.z+.001));goalLook=deskWorld(V(end.x,end.y+.029,end.z));}cam.updateProjectionMatrix();const scale=renderMode==='16'?Math.min(1,Math.max(480/w,.52)):renderMode==='32'?Math.min(1.35,Math.max(720/w,.85)):Math.min(devicePixelRatio,1.7);renderer.setSize(Math.round(w*scale),Math.round(h*scale),false);}
new ResizeObserver(resize).observe(room);resize();
const toggle=document.createElement('button');toggle.textContent='▦ 32-bit on';toggle.id='pixelToggle';toggle.setAttribute('aria-pressed','true');document.querySelector('#roomMenuPanel').prepend(toggle);if(fullViewport){const centerButton=document.createElement('button');centerButton.textContent='⌖ Center view';centerButton.id='centerView';centerButton.setAttribute('aria-label','Center room camera');centerButton.onclick=()=>{resetView();document.querySelector('#roomMenu').open=false;};document.querySelector('#roomMenuPanel').append(centerButton);}const barButton=document.createElement('button');barButton.id='barToggle';barButton.textContent='▰ Bar on';barButton.setAttribute('aria-label','Toggle monitor light bar');barButton.setAttribute('aria-pressed','true');barButton.onclick=switchBar;barButton.hidden=true;
document.body.classList.add('pixel-mode','mode-32');
toggle.setAttribute('aria-label','Cycle 16-bit, 32-bit, and smooth 3D render styles');
toggle.onclick=()=>{
  const modes=['16','32','smooth'];renderMode=modes[(modes.indexOf(renderMode)+1)%modes.length];
  document.body.classList.toggle('pixel-mode',renderMode!=='smooth');
  document.body.classList.toggle('mode-32',renderMode==='32');
  renderer.domElement.classList.toggle('pixel',renderMode!=='smooth');
  toggle.textContent=renderMode==='16'?'▦ 16-bit on':renderMode==='32'?'▦ 32-bit on':'▦ Smooth 3D';
  toggle.setAttribute('aria-pressed',String(renderMode!=='smooth'));refreshWallTextures();drawTravelBoard(boardPins,true);if(activeScreen)updateScreens(activeScreen,collections[activeScreen]?.find(e=>e.id===screenSelections[activeScreen]?.entryId),collections[activeScreen]?.length||0);resize();window.Anthology.refreshPhoto?.();
};
const clock=new T.Clock();
renderer.setAnimationLoop(()=>{const dt=Math.min(.05,clock.getDelta()),t=motion?1:1-Math.exp(-dt*7);cam.position.lerp(goalPos,t);if(Math.abs(cam.fov-goalFov)>.01){cam.fov+=t*(goalFov-cam.fov);cam.updateProjectionMatrix();}look.lerp(goalLook,t);cam.up.lerp(goalUp,t).normalize();cam.lookAt(look);
  const now=!room.classList.contains('is-dark');if(now!==lightOn){lightOn=now;dogBounce.intensity=now?1.25:.18;taskLight.intensity=now?42:0;lampWash.intensity=now?11:0;glowing.color.set(now?'#ffd28a':'#453b2f');orangeShell.emissiveIntensity=now?.46:0;}
  if(selectedProp){propProgress=Math.min(1,propProgress+dt*1.65);let t=motion?1:propProgress*propProgress*(3-2*propProgress);selectedProp.position.lerpVectors(selectedProp.userData.start,selectedProp.userData.end,t);selectedProp.position.y+=Math.sin(t*Math.PI)*.48;if(bookOpen){bookOpen.left.rotation.z=(1-t)*1.35;bookOpen.right.rotation.z=-(1-t)*1.35;}}
  animateRackFlip(dt);animateSteam(clock.elapsedTime);animateCity(clock.elapsedTime);deskDog.update(clock.elapsedTime);renderer.render(scene,cam);alignMonitor();alignObject();
});
window.AnthologyRoom={render(data){old.render(data);drawEntries(data);if(activeScreen)updateScreens(activeScreen,collections[activeScreen]?.find(e=>e.id===screenSelections[activeScreen]?.entryId),collections[activeScreen]?.length||0);},screen(category,entry,count){old.screen(category,entry,count);updateScreens(category,entry,count);},queues:drawQueues,travel:drawTravelBoard,focusTravel,allLights:toggleAllLights,focus,focusNote,zoomMonitor,zoomObject,home:returnHome,clearSelection(){if(selectedProp){selectedProp.removeFromParent();selectedProp=null;bookOpen=null;}},select(category,entry){if((category==='books'||category==='music')&&entry)popProp(category,entry);}};
window.Anthology.refresh();
}
