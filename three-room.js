import * as T from './vendor/three.module.min.js';

// Actual 3D objects in a first-person room; low internal resolution is a selectable
// pixel-art rendering style, rather than flattened artwork. All meshes are built in code.
const room=document.getElementById('room');
const old=window.AnthologyRoom;
const V=(x,y,z)=>new T.Vector3(x,y,z);
let renderer;
try{renderer=new T.WebGLRenderer({antialias:false,alpha:false,powerPreference:'low-power'});}catch(e){console.warn('WebGL unavailable; using illustrated fallback',e);}
if(renderer){
const scene=new T.Scene();scene.background=new T.Color('#8e624c');
const cam=new T.PerspectiveCamera(56,16/9,.03,30);
const homePos=V(0,2.10,3.12),homeLook=V(0,1.73,-1.02);
let look=homeLook.clone(),goalPos=homePos.clone(),goalLook=homeLook.clone(),goalUp=V(0,1,0),renderMode='32',focusTimer=null;
cam.position.copy(homePos);cam.lookAt(look);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;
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
const ambient=new T.HemisphereLight('#ffe2c0','#624334',1.45);scene.add(ambient);
const mainLight=new T.DirectionalLight('#ffd6a2',1.38);mainLight.position.set(-3.5,6,4.2);mainLight.castShadow=true;mainLight.shadow.mapSize.set(1536,1536);mainLight.shadow.camera.left=-5;mainLight.shadow.camera.right=5;mainLight.shadow.camera.top=5;mainLight.shadow.camera.bottom=-4;mainLight.shadow.bias=-.0003;mainLight.shadow.normalBias=.024;scene.add(mainLight);
const bounce=new T.PointLight('#a3c8d0',18,11,2);bounce.position.set(5,3.4,4);scene.add(bounce);
const wall=mat('#b58b6e',.97),floor=mat('#615044');
box(scene,12,5,.16,0,2.2,-2.27,wall);box(scene,12,.15,11,0,-.075,0,floor);
box(scene,.15,5,7,-5.2,2.1,.8,mat('#a4775e'));box(scene,.15,5,7,5.2,2.1,.8,mat('#a4775e'));
const slats=group();box(slats,3.5,4.5,.055,2.45,2.25,-2.145,mat('#22201f'));
for(let i=0;i<37;i++)box(slats,.065,4.5,.063,.72+i*.095,2.25,-2.09,mat(i%5===0?'#7a4b2d':i%3===0?'#a06c41':'#8b5b37',.77));
box(slats,.025,4.5,.02,.70,2.25,-2.03,new T.MeshBasicMaterial({color:'#d69a55'}));
// Solid, overlapping poster placeholders, with paper edges and pin tape.
const posters=mark(group(),'art');
[[-4.17,2.73,1.24,1.78,-.055,'#465b70'],[-3.25,3.19,1.36,1.61,-.085,'#34595e'],[-2.22,3.31,1.22,1.48,.065,'#9b664b'],[-1.18,3.25,1.13,1.56,-.05,'#b49d79'],[-.22,3.29,1.21,1.41,.06,'#51656d'],[-3.23,1.94,1.06,1.24,-.045,'#849279'],[-2.70,2.63,1.41,.82,-.037,'#9b9471'],[-1.83,2.65,.94,1.18,.06,'#744e42'],[-.83,2.58,1.06,.81,-.075,'#7a8672'],[.24,2.40,.79,1.22,.03,'#a47f58']].forEach(([x,y,w,h,r,c],i)=>{
  const g=group(posters,x,y,-2.032+i*.012);g.rotation.z=r;box(g,w+.03,h+.03,.015,0,0,0,paper);box(g,w,h,.009,0,0,.014,mat(c));box(g,.17,.045,.012,0,h/2+.005,.023,mat('#bca888',.9));
});
// A desk surface at seated scale. Real rear supports and front edge.
const deskY=.91;box(scene,7.1,.145,2.30,0,deskY-.073,-.80,deskMat);box(scene,7.12,.075,.045,0,.856,.37,mat('#60402d'));
for(const x of [-3.25,3.25]){box(scene,.11,.84,.12,x,.42,.18,dark);box(scene,.11,.84,.12,x,.42,-1.78,dark);box(scene,.12,.09,1.85,x,.15,-.80,dark);}
function shelf(x,y,w){const g=group(scene,x,y,-1.85);box(g,w,.10,.64,0,0,0,shelfMat);for(const i of [-1,1])box(g,.09,.23,.08,i*(w*.36),-.13,-.22,dark);mark(g,'books');return g;}
const shelves=[shelf(-2.05,2.50,2.95),shelf(1.38,3.13,3.13)];
// A compact vintage metal task lamp, with a weighted base, two hinged arms,
// a tapered shade and a concentrated pool of warm light.
const lamp=group(scene,-3.02,deskY,-.37);const lampMetal=mat('#666556',.52,.32),lampShell=mat('#3f4841',.66,.24);
cyl(lamp,.19,.20,.042,0,.022,0,lampShell,24);cyl(lamp,.115,.115,.025,0,.052,0,lampMetal,20);
const armStart=V(0,.07,0),elbow=V(-.06,.41,-.035),head=V(.19,.73,-.06);
for(const z of [-.017,.017]){bar(lamp,armStart.clone().add(V(0,0,z)),elbow.clone().add(V(0,0,z)),.012,lampMetal);bar(lamp,elbow.clone().add(V(0,0,z)),head.clone().add(V(0,0,z)),.012,lampMetal);}
sphere(lamp,.034,elbow.x,elbow.y,elbow.z,lampShell);sphere(lamp,.028,head.x,head.y,head.z,lampMetal);
const shade=group(lamp,.26,.69,-.015);shade.rotation.z=.48;shade.rotation.x=-.13;
cyl(shade,.055,.133,.15,0,0,0,lampShell,24);cyl(shade,.126,.126,.01,0,-.080,0,mat('#b7a482'),24);
const glowing=new T.MeshBasicMaterial({color:'#ffe1a8'});cyl(shade,.102,.102,.013,0,-.088,0,glowing,20);
const taskLight=new T.SpotLight('#ffc481',16,4,Math.PI/3,.75,1.5);taskLight.position.set(-2.77,1.54,-.32);taskLight.target.position.set(-2.25,.94,-.12);scene.add(taskLight,taskLight.target);
lamp.userData.action='lamp';clickable.push(lamp);
const plant=group(scene,2.75,3.19,-1.76);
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
const mug=group(scene,-2.18,deskY,-.02);let profile=[V(.15,0,0),V(.17,0,0),V(.18,.29,0),V(.17,.30,0),V(.153,.29,0),V(.146,.035,0),V(0,.035,0)];mesh(mug,new T.LatheGeometry(profile.map(v=>new T.Vector2(v.x,v.y)),24),cream,0,0,0);cyl(mug,.146,.146,.01,0,.245,0,mat('#38241d'));const handle=mesh(mug,new T.TorusGeometry(.105,.029,8,20),cream,.18,.15,0);cyl(mug,.225,.225,.022,0,.011,0,warm);
const matTex=texture(512,256,(c,w,h)=>{c.fillStyle='#235b53';c.fillRect(0,0,w,h);c.strokeStyle='#a6b5a566';for(let x=0;x<w;x+=22){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();}for(let y=0;y<h;y+=22){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}c.strokeStyle='#e3cc9866';c.strokeRect(8,8,w-16,h-16);});
box(scene,2.82,.015,1.00,-.10,deskY+.008,-.18,mat('#ffffff',.92,0,{map:matTex}));
const kb=group(scene,-.38,deskY+.025,-.38);kb.rotation.y=-.025;box(kb,1.73,.049,.54,0,.027,0,cream);
for(let r=0;r<5;r++)for(let i=0;i<14;i++){if(r===4&&i>=4&&i<=8)continue;const x=-.80+i*.119,z=-.21+r*.103;box(kb,.099,.04,.085,x,.055,z,mat(r===0&&i===0?'#607f71':i===13&&r===2?'#b7753f':(i+r)%8===0?'#b7b3ac':'#dbcfb5',.78));}
box(kb,.59,.038,.084,-.095,.055,.201,mat('#ce8d38'));
const mouse=group(scene,1.06,deskY+.02,-.35);mouse.rotation.y=-.14;sphere(mouse,.17,0,.052,0,cream,.60,.36,1.08);box(mouse,.012,.028,.082,0,.104,-.02,dark);
const notebook=group(scene,-1.71,deskY+.018,.10);notebook.rotation.y=.28;notebook.userData.action='log';clickable.push(notebook);box(notebook,.47,.028,.35,0,0,0,warm);box(notebook,.45,.02,.33,0,.025,0,paper);for(let i=0;i<7;i++)box(notebook,.35,.001,.003,-.015,.036,-.12+i*.039,mat('#9a9b89'));
bar(scene,V(-1.74,deskY+.04,.37),V(-1.22,deskY+.04,.12),.013,mat('#cf9a3f'));
// Single clamp and genuinely articulated monitor arms.
box(scene,.32,.055,.24,.94,deskY+.03,-1.63,dark);bar(scene,V(.94,deskY+.06,-1.63),V(.94,2.20,-1.63),.045,metal);
const joint=(a,b,c)=>{bar(scene,a,b,.048,dark);bar(scene,b,c,.048,dark);sphere(scene,.067,...b.toArray(),metal);};
joint(V(.94,1.77,-1.63),V(.24,1.50,-1.52),V(-.2,1.95,-1.25));joint(V(.94,2.03,-1.63),V(1.21,2.04,-1.43),V(1.51,2.03,-1.25));
const screenTex={};let monitorFocus=null,objectFocus=null;const monitorInterface=document.getElementById("monitorInterface"),objectInterface=document.getElementById('objectInterface');
function monitor(name,x,y,z,w,h,angle){
  const g=group(scene,x,y,z);g.rotation.y=angle;mark(g,name==='main'?'games':'movies');
  box(g,w+.10,h+.10,.12,0,0,0,dark);box(g,w+.018,h+.018,.018,0,0,.069,black);box(g,.12,.08,.08,0,0,-.10,metal);
  const screenMaterial=new T.MeshBasicMaterial({color:'#101c20'});plane(g,w,h,0,0,.084,screenMaterial);screenTex[name]={material:screenMaterial,w,h,group:g};
  sphere(g,.013,w*.45,-h/2-.023,.067,mat('#6f9c6a',.55,0,{emissive:'#284827'}));return g;
}
const mainMonitor=monitor('main',-.22,1.91,-1.20,2.42,1.36,.015),portraitMonitor=monitor('portrait',1.51,1.96,-1.20,.85,1.54,.015);
// Slim monitor-mounted front/rear light bar, inspired by dual-illumination
// ScreenBar Halo designs rather than a freestanding lamp.
const screenBar=group(mainMonitor,0,.772,.035);
screenBar.userData.action='barlight';clickable.push(screenBar);
const barBody=cyl(screenBar,.034,.034,1.66,0,0,.030,mat('#252b2d',.48,.32),20);barBody.rotation.z=Math.PI/2;
box(screenBar,.19,.065,.12,0,.005,-.045,dark);box(screenBar,.11,.095,.055,0,-.035,-.078,metal);
const barEmit=new T.MeshBasicMaterial({color:'#ffe6b2'});box(screenBar,1.56,.013,.029,0,-.023,.052,barEmit,false);
const barBackEmit=new T.MeshBasicMaterial({color:'#f3ac65'});box(screenBar,1.38,.014,.023,0,.005,-.006,barBackEmit,false);
const barDown=new T.SpotLight('#ffdc9f',22,5,Math.PI/3,.8,1.45);barDown.position.set(-.22,2.71,-1.06);barDown.target.position.set(-.25,.96,-.12);scene.add(barDown,barDown.target);
const barRear=new T.PointLight('#ffc181',9.8,3.2,1.8);barRear.position.set(-.22,2.56,-1.69);scene.add(barRear);
const warmBias=new T.PointLight('#f9a95c',6.5,3.5,1.8);warmBias.position.set(.86,1.92,-1.80);scene.add(warmBias);
const underShelf=new T.PointLight('#ffbf73',3.5,2.0,1.7);underShelf.position.set(1.32,2.98,-1.86);scene.add(underShelf);
const biasTex=texture(128,128,(c,w,h)=>{const grad=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);grad.addColorStop(0,'rgba(251,164,83,.25)');grad.addColorStop(.55,'rgba(246,155,74,.10)');grad.addColorStop(1,'rgba(246,155,74,0)');c.fillStyle=grad;c.fillRect(0,0,w,h);});
const biasGlow=new T.MeshBasicMaterial({map:biasTex,transparent:true,depthWrite:false,opacity:.85,blending:T.AdditiveBlending,color:'#f4b474'});
const wallHalo=plane(scene,3.05,1.84,-.18,2.30,-2.055,biasGlow);wallHalo.renderOrder=1;
let barOn=true;
function switchBar(){barOn=!barOn;barDown.intensity=barOn?22:0;barRear.intensity=barOn?9.8:0;barEmit.color.set(barOn?'#ffe6b2':'#242d2e');barBackEmit.color.set(barOn?'#f3ac65':'#34302d');wallHalo.visible=barOn;const b=document.getElementById('barToggle');if(b){b.textContent=barOn?'▰ Bar on':'▰ Bar off';b.setAttribute('aria-pressed',String(barOn));}}
const deck=mark(group(scene,-.25,deskY+.105,-1.12),'movies');box(deck,1.88,.21,.53,0,0,0,dark);box(deck,1.85,.17,.016,0,0,.273,black);box(deck,.76,.067,.019,-.44,.022,.284,metal);box(deck,.75,.065,.019,.47,.022,.284,dark);frontLabel(deck,.56,.055,.47,.023,.296,'DVD VIDEO','#141d20','');frontLabel(deck,.53,.043,-.44,-.057,.296,'00:00','#26392f','');for(let i=0;i<4;i++)box(deck,.063,.026,.025,.42+i*.105,-.057,.291,metal);
const xbox=mark(group(scene,2.42,deskY+.45,-1.01),'games');box(xbox,.43,.90,.43,0,0,0,charcoal);for(let i=0;i<6;i++)for(let j=0;j<6;j++)cyl(xbox,.014,.014,.006,-.16+i*.063,.453,-.16+j*.062,black,8);box(xbox,.023,.37,.012,-.15,-.15,.223,black);sphere(xbox,.037,-.134,.34,.226,new T.MeshBasicMaterial({color:'#91b990'}),1,1,.2);
const controller=mark(group(scene,2.80,deskY+.075,-.18),'games');controller.rotation.y=-.16;sphere(controller,.19,0,.006,0,dark,1.4,.37,.80);sphere(controller,.12,-.18,-.009,.10,dark,.6,.52,1.35);sphere(controller,.12,.18,-.009,.10,dark,.6,.52,1.35);for(const [x,z] of [[-.14,-.04],[.075,.052]]){cyl(controller,.047,.049,.036,x,.067,z,metal);cyl(controller,.036,.036,.012,x,.09,z,black);}for(let i=0;i<4;i++){let a=i*Math.PI/2;cyl(controller,.014,.014,.021,.17+Math.cos(a)*.037,.071,-.04+Math.sin(a)*.037,mat(['#9d6a57','#c3ae52','#5b8299','#75935b'][i]),10);}
const rack=mark(group(scene,-2.03,deskY+.57,-1.15),'music');box(rack,.59,1.14,.055,0,0,-.223,dark);box(rack,.045,1.14,.48,-.285,0,0,dark);box(rack,.045,1.14,.48,.285,0,0,dark);box(rack,.59,.075,.48,0,.558,0,dark);box(rack,.62,.07,.50,0,-.585,0,dark);for(let i=0;i<16;i++)box(rack,.54,.014,.41,0,-.50+i*.064,.03,metal);box(rack,.055,1.04,.064,-.27,0,.24,metal);box(rack,.055,1.04,.064,.27,0,.24,metal);frontLabel(rack,.26,.046,0,.527,.264,'COMPACT DISC','#323432');
// Frames from the vector interpretations, not the original photos.
const photoArt=window.AnthologyWallArt||[];
function picture(x,y,w,h,art){const g=group(scene,x,y,-2.003);box(g,w+.065,h+.065,.052,0,0,0,mat('#382a24'));box(g,w+.015,h+.015,.012,0,0,.035,paper);const m=new T.MeshBasicMaterial({color:'#d3c6a6'});plane(g,w-.065,h-.065,0,0,.044,m);if(art){const svg='<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 100 100" preserveAspectRatio="none">'+art+'</svg>';const img=new Image();img.onload=()=>{const tex=texture(320,240,(ctx,w,h)=>ctx.drawImage(img,0,0,w,h));m.map=tex;m.color.set('#ffffff');m.needsUpdate=true;};img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);}return g;}
const pictures=[picture(2.70,2.69,.63,.46,photoArt[0]),picture(3.43,2.45,.56,.42,photoArt[1]),picture(2.89,2.03,.72,.52,photoArt[2])];pictures.forEach((p,i)=>{p.userData.action='photo';p.userData.photo=i;clickable.push(p);});
for(const k of Object.keys(mediaMeshes))contents[k]=group();
function discard(g){for(const m of [...g.children]){g.remove(m);m.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material?.userData?.owned){o.material.map?.dispose();o.material.dispose();}});}for(let i=clickable.length-1;i>=0;i--)if(clickable[i].userData.entry&&clickable[i].userData.media===g.userData.category)clickable.splice(i,1);}
const palette=['#4f6356','#ac7247','#344a60','#ae914f','#893f35','#60776c'];
const cOf=(e,i)=>/^#[\da-f]{6}$/i.test(e.color)?e.color:palette[i%palette.length];
function caseBox(parent,e,i,w,h,d){let g=group(parent);const color=cOf(e,i);box(g,w,h,d,0,0,0,mat(color));frontLabel(g,w*.94,h*.87,0,0,d/2+.002,e.title,color);return g;}
function drawEntries(data){if(typeof clearHover==='function')clearHover();Object.assign(collections,data);
  for(const k of Object.keys(mediaMeshes)){contents[k].userData.category=k;discard(contents[k]);mediaMeshes[k]=[];}
  const books=data.books||[];let ranges=[books.slice(0,Math.ceil(books.length*.58)),books.slice(Math.ceil(books.length*.58))];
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
  (data.music||[]).slice(0,16).forEach((e,i)=>{const g=caseBox(contents.music,e,i,.47,.043,.39);g.position.copy(rack.position).add(V(0,-.47+i*.064,.045));g.rotation.y=(i%3-1)*.014;mark(g,'music',e.id);mediaMeshes.music.push(g);});
  const extras=(data.music||[]).slice(16,32);
  extras.forEach((e,i)=>{const g=caseBox(contents.music,e,i,.40,.032,.37),row=i%8,col=Math.floor(i/8);g.position.set(-1.99+col*.43+(row%3-1)*.017,deskY+.016+row*.032,-.64+(row%3-1)*.02);g.rotation.y=.18+(row%4-1.5)*.034;mark(g,'music',e.id);mediaMeshes.music.push(g);});
  // One grounded, inward-facing, uneven vertical stack per medium. All
  // remaining entries are available on their monitor rather than overflowing the desk.
  for(const k of ['movies','games']){
    const entries=data[k]||[],film=k==='movies',max=film?30:20;
    let height=0;const x=film?-2.66:2.98,z=film?-1.23:-.99;
    entries.slice(0,max).forEach((e,i)=>{
      const h=.028+(i%4)*.003,w=film?.48:.43,d=film?.34:.31;
      const g=caseBox(contents[k],e,i,w,h,d);g.position.set(x+(i%3-1)*.026,deskY+height+h/2,z+(i*7%5-2)*.013);
      g.rotation.y=(film?Math.PI/4:-Math.PI/4)+(i*13%9-4)*.025; // front spine turns toward the seated viewer
      height+=h;mark(g,k,e.id);mediaMeshes[k].push(g);
    });
    if(entries.length>max){const g=group(contents[k],x,deskY+height+.055,z);g.rotation.y=film?Math.PI/4:-Math.PI/4;box(g,.30,.075,.065,0,0,0,dark);frontLabel(g,.27,.06,0,0,.035,'+'+(entries.length-max)+' more','#182c34');mark(g,k);}
  }
  (data.art||[]).slice(0,3).forEach((e,i)=>{const g=group(contents.art,-.91+i*.29,2.86+(i%2)*.19,-2.02);box(g,.27,.38,.035,0,0,0,dark);frontLabel(g,.23,.34,0,0,.026,e.title,cOf(e,i));mark(g,'art',e.id);mediaMeshes.art.push(g);});
}
function updateScreens(category,entry,count){activeScreen=category;
  if(category){screenSelections[category]={entryId:entry?.id};}else{delete screenSelections.games;delete screenSelections.movies;}
  for(const [name,info] of Object.entries(screenTex)){
    const category=name==='main'?'games':'movies';const active=Object.hasOwn(screenSelections,category);
    const list=collections[category]||[],entry=list.find(e=>e.id===screenSelections[category]?.entryId)||list[0],count=list.length;
    info.material.map?.dispose();info.material.map=null;info.material.color.set(active?'#ffffff':'#142327');
    if(active){const isFilm=category==='movies';info.material.map=texture(isFilm?300:600,isFilm?500:338,(c,w,h)=>{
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
  if(selectedProp){scene.remove(selectedProp);selectedProp=null;}if(!['books','music'].includes(category))return;
  const item=entry||{title:category==='books'?'Your book':'Your CD',creator:'',color:'#17616d'};
  selectedProp=group(scene);propProgress=0;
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
  let origin=mediaMeshes[category].find(o=>o.userData.entry===item.id)?.position;
  selectedProp.userData.start=(origin||V(category==='books'?-2.0:-2.03,category==='books'?2.5:1.5,-1.5)).clone();
  selectedProp.userData.end=V(-.35,deskY+.043,.115);selectedProp.userData.category=category;
  selectedProp.position.copy(selectedProp.userData.start);
}
function zoomObject(category,entry){
  clearTimeout(focusTimer);clearTimeout(focusFollow);monitorFocus=null;monitorInterface.hidden=true;monitorInterface.classList.remove('ready');
  objectFocus=category;objectInterface.hidden=false;objectInterface.classList.remove('ready');
  const pair=targets[category];goalPos=pair[0].clone();goalLook=pair[1].clone();goalUp=V(0,1,0);
  popProp(category,entry);
  const continueZoom=()=>{const width=category==='books'?.56:.54,depth=category==='books'?.37:.30;const f=Math.tan(cam.fov*Math.PI/360);const height=Math.max(depth,width/cam.aspect)/(2*f*.85);
    const end=selectedProp.userData.end;goalPos=V(end.x,end.y+.029+height,end.z+.001);goalLook=V(end.x,end.y+.029,end.z);goalUp=V(0,0,-1);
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
const targets={books:[V(-1.63,2.48,1.75),V(-1.70,2.40,-1.72)],music:[V(-2.0,1.65,1.12),V(-2.03,1.48,-1.10)],movies:[V(.75,1.98,2.05),V(.63,1.89,-1.16)],games:[V(.04,2.10,2.08),V(-.20,1.90,-1.18)],art:[V(-1.94,2.90,1.45),V(-1.94,2.90,-2.0)]};
function returnHome(){
  clearTimeout(focusTimer);clearTimeout(focusFollow);monitorFocus=null;objectFocus=null;monitorInterface.hidden=true;objectInterface.hidden=true;monitorInterface.classList.remove('ready');objectInterface.classList.remove('ready');
  goalPos=homePos.clone();goalLook=homeLook.clone();goalUp=V(0,1,0);
}
function zoomMonitor(category,entry,count){
  clearTimeout(focusTimer);clearTimeout(focusFollow);
  updateScreens(category,entry,count);
  objectFocus=null;objectInterface.hidden=true;objectInterface.classList.remove('ready');goalUp=V(0,1,0);const name=category==='games'?'main':'portrait';const info=screenTex[name];
  monitorFocus=name;monitorInterface.hidden=false;monitorInterface.classList.remove('ready');
  // Align the camera to the actual display's normal, then fill the viewport.
  const v=Math.tan(cam.fov*Math.PI/360), fit=Math.max(info.h,info.w/cam.aspect)/(2*v*0.86);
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
  const pair=targets[category];if(!pair){action();return;}clearTimeout(focusTimer);clearTimeout(focusFollow);
  const entry=(collections[category]||[]).find(e=>e.id===id)||(collections[category]||[])[0];goalUp=V(0,1,0);goalPos=pair[0].clone();goalLook=pair[1].clone();if(category==='books'||category==='music')popProp(category,entry);
  if(['movies','games'].includes(category))updateScreens(category,entry,(collections[category]||[]).length);
  if(entry&&['books','music'].includes(category)&&!motion){
    const x=-.35;
    focusFollow=setTimeout(()=>{goalPos=V(x,1.82,1.37);goalLook=V(x,1.02,.115);},440);
    focusTimer=setTimeout(action,1260);
  }else focusTimer=setTimeout(action,motion?0:660);
}
const ray=new T.Raycaster();renderer.domElement.addEventListener('pointerup',ev=>{clearHover();const rect=renderer.domElement.getBoundingClientRect();ray.setFromCamera(new T.Vector2((ev.clientX-rect.left)/rect.width*2-1,-(ev.clientY-rect.top)/rect.height*2+1),cam);const hits=ray.intersectObjects(clickable,true);for(const h of hits){let o=h.object;while(o&&!o.userData.media&&!o.userData.action)o=o.parent;if(!o)continue;if(o.userData.action==='lamp'){window.Anthology.toggleLamp();return;}if(o.userData.action==='barlight'){switchBar();return;}if(o.userData.action==='log'){goalPos=V(-1.68,1.70,1.30);goalLook=V(-1.68,1.0,.1);setTimeout(()=>window.Anthology.openLog(),motion?0:580);return;}if(o.userData.action==='photo'){const p=pictures[o.userData.photo].position;goalPos=V(p.x,p.y,.15);goalLook=p.clone();setTimeout(()=>window.Anthology.openPhoto(o.userData.photo),motion?0:580);return;}window.Anthology.selectObject(o.userData.media,o.userData.entry);return;}});
let hovered=null,hoverMaterials=[];
const mediaHint=document.createElement('div');mediaHint.className='media-hint';mediaHint.hidden=true;room.append(mediaHint);
const names={books:'Bookshelf',movies:'Film / TV',music:'CD collection',games:'Game library',art:'Art collection'};
function clearHover(){
  for(const [object,original,clone] of hoverMaterials){object.material=original;clone.dispose();}
  hoverMaterials=[];hovered=null;mediaHint.hidden=true;renderer.domElement.style.cursor='default';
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
  mediaHint.textContent=(entry?.title||names[k]||(data.action==='photo'?'Wall memory':data.action==='log'?'Log an entry':data.action==='barlight'?'Monitor light bar':'Desk lamp'))+'  ›';
  mediaHint.hidden=false;renderer.domElement.style.cursor='pointer';
}
renderer.domElement.addEventListener('pointermove',ev=>{
  const r=renderer.domElement.getBoundingClientRect();ray.setFromCamera(new T.Vector2((ev.clientX-r.x)/r.width*2-1,-(ev.clientY-r.y)/r.height*2+1),cam);
  const hits=ray.intersectObjects(clickable,true);let target=null;
  for(const hit of hits){let o=hit.object;while(o&&!o.userData.media&&!o.userData.action)o=o.parent;if(o){target=o;break;}}
  applyHover(target);if(target){mediaHint.style.left=Math.max(8,Math.min(r.width-190,ev.clientX-r.left+14))+'px';mediaHint.style.top=Math.max(8,Math.min(r.height-38,ev.clientY-r.top+14))+'px';}
});
renderer.domElement.addEventListener('pointerleave',clearHover);
function resize(){const w=room.clientWidth,h=room.clientHeight;if(!w||!h)return;cam.aspect=w/h;cam.updateProjectionMatrix();const scale=renderMode==='16'?Math.min(1,Math.max(480/w,.52)):renderMode==='32'?Math.min(1.35,Math.max(720/w,.85)):Math.min(devicePixelRatio,1.7);renderer.setSize(Math.round(w*scale),Math.round(h*scale),false);}
new ResizeObserver(resize).observe(room);resize();
const toggle=document.createElement('button');toggle.textContent='▦ 32-bit on';toggle.id='pixelToggle';toggle.setAttribute('aria-pressed','true');document.querySelector('.scene-actions').prepend(toggle);const barButton=document.createElement('button');barButton.id='barToggle';barButton.textContent='▰ Bar on';barButton.setAttribute('aria-label','Toggle monitor light bar');barButton.setAttribute('aria-pressed','true');barButton.onclick=switchBar;document.querySelector('.scene-actions').append(barButton);
document.body.classList.add('pixel-mode','mode-32');
toggle.setAttribute('aria-label','Cycle 16-bit, 32-bit, and smooth 3D render styles');
toggle.onclick=()=>{
  const modes=['16','32','smooth'];renderMode=modes[(modes.indexOf(renderMode)+1)%modes.length];
  document.body.classList.toggle('pixel-mode',renderMode!=='smooth');
  document.body.classList.toggle('mode-32',renderMode==='32');
  renderer.domElement.classList.toggle('pixel',renderMode!=='smooth');
  toggle.textContent=renderMode==='16'?'▦ 16-bit on':renderMode==='32'?'▦ 32-bit on':'▦ Smooth 3D';
  toggle.setAttribute('aria-pressed',String(renderMode!=='smooth'));resize();
};
const clock=new T.Clock();
renderer.setAnimationLoop(()=>{const dt=Math.min(.05,clock.getDelta()),t=motion?1:1-Math.exp(-dt*7);cam.position.lerp(goalPos,t);look.lerp(goalLook,t);cam.up.lerp(goalUp,t).normalize();cam.lookAt(look);
  const now=!room.classList.contains('is-dark');if(now!==lightOn){lightOn=now;taskLight.intensity=now?16:0;glowing.color.set(now?'#ffe3a4':'#453b2f');ambient.intensity=now?1.45:.84;mainLight.intensity=now?1.38:.55;warmBias.intensity=now?6.5:3.5;underShelf.intensity=now?3.5:1.8;}
  if(selectedProp){propProgress=Math.min(1,propProgress+dt*1.65);let t=motion?1:propProgress*propProgress*(3-2*propProgress);selectedProp.position.lerpVectors(selectedProp.userData.start,selectedProp.userData.end,t);selectedProp.position.y+=Math.sin(t*Math.PI)*.48;if(bookOpen){bookOpen.left.rotation.z=(1-t)*1.35;bookOpen.right.rotation.z=-(1-t)*1.35;}}
  renderer.render(scene,cam);alignMonitor();alignObject();
});
window.AnthologyRoom={render(data){old.render(data);drawEntries(data);if(activeScreen)updateScreens(activeScreen,collections[activeScreen]?.find(e=>e.id===screenSelections[activeScreen]?.entryId),collections[activeScreen]?.length||0);},screen(category,entry,count){old.screen(category,entry,count);updateScreens(category,entry,count);},focus,zoomMonitor,zoomObject,home:returnHome,clearSelection(){if(selectedProp){scene.remove(selectedProp);selectedProp=null;bookOpen=null;}},select(category,entry){if((category==='books'||category==='music')&&entry)popProp(category,entry);}};
window.Anthology.refresh();
}
