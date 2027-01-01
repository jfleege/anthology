// A small, reference-inspired long-haired dog. All geometry is original;
// the private reference photographs are not included with the website.
import * as T from './vendor/three.module.min.js';
const V=(x,y,z)=>new T.Vector3(x,y,z);
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export function createDeskDog(scene,reducedMotion=false){
 const root=new T.Group();root.position.set(1.91,.135,-.19);root.rotation.y=-1.46;root.scale.setScalar(.91);scene.add(root);
 const mat=(color,roughness=.94)=>new T.MeshStandardMaterial({color,roughness});
 // Directional strands break up the smooth base meshes, including in pixel modes.
 const hairCanvas=document.createElement('canvas');hairCanvas.width=256;hairCanvas.height=256;
 const hc=hairCanvas.getContext('2d');hc.fillStyle='#b6b6b6';hc.fillRect(0,0,256,256);
 let hairSeed=81;const hairRand=()=>{hairSeed=(hairSeed*1664525+1013904223)>>>0;return hairSeed/4294967296;};
 hc.lineCap='round';for(let i=0;i<2880;i++){const x=hairRand()*256,y=hairRand()*256,len=8+hairRand()*32;
 hc.strokeStyle=i%3===0?'#eeeeee85':'#35353565';hc.lineWidth=.3+hairRand()*.7;hc.beginPath();hc.moveTo(x,y);hc.quadraticCurveTo(x+(hairRand()-.5)*8,y+len*.5,x+(hairRand()-.5)*10,y+len);hc.stroke();}
 const strandMap=new T.CanvasTexture(hairCanvas);strandMap.colorSpace=T.SRGBColorSpace;strandMap.wrapS=strandMap.wrapT=T.RepeatWrapping;strandMap.repeat.set(2,2);
 const fur=mat('#393638'),coal=mat('#2e2a2d'),darkFur=mat('#47423f'),gray=mat('#655d56'),
 tan=mat('#bb9b77'),ivory=mat('#e2d3b8'),muzzle=mat('#a89781'),nose=mat('#181619',.55),
 eye=mat('#1b1818',.28),glint=mat('#c5ac8f',.32),innerEar=mat('#7c6254'),tongue=mat('#bc777b',.68),mouth=mat('#331f23');
 for(const m of [fur,coal,darkFur,gray,tan,ivory,muzzle]){m.map=strandMap;m.color.multiplyScalar(1.23);}
 const g=(parent,x=0,y=0,z=0)=>{const a=new T.Group();a.position.set(x,y,z);parent.add(a);return a;};
 const blob=(parent,m,x,y,z,sx,sy,sz)=>{
   const a=new T.Mesh(new T.SphereGeometry(1,20,14),m);a.position.set(x,y,z);a.scale.set(sx,sy,sz);a.castShadow=true;a.receiveShadow=true;parent.add(a);return a;
 };
 // A softly squared, fabric-covered bolster bed with a recessed cushion.
 const bed=g(scene,1.98,.026,-.20);bed.rotation.y=-.08;
 const plushCanvas=document.createElement('canvas');plushCanvas.width=128;plushCanvas.height=128;
 const pc=plushCanvas.getContext('2d');pc.fillStyle='#ddd8cf';pc.fillRect(0,0,128,128);
 for(let i=0;i<2700;i++){const x=hairRand()*128,y=hairRand()*128;pc.fillStyle=i%3?'#99928736':'#fffaf07c';pc.fillRect(x,y,1+hairRand()*2,1+hairRand()*2);}
 const plush=new T.CanvasTexture(plushCanvas);plush.colorSpace=T.SRGBColorSpace;plush.wrapS=plush.wrapT=T.RepeatWrapping;plush.repeat.set(3,3);
 const bedOuter=mat('#e1d7c7'),bedInner=mat('#f0e6d4'),bedSeam=mat('#c2b7a5');
 for(const m of [bedOuter,bedInner]){m.map=plush;m.bumpMap=plush;m.bumpScale=.012;}
 function pillow(m,x,y,z,sx,sy,sz,round=.48){
   const geo=new T.SphereGeometry(1,32,20),p=geo.attributes.position;
   const pow=(v,e)=>Math.sign(v)*Math.pow(Math.abs(v),e);
   for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getY(i),c=p.getZ(i);const wrinkle=1+.019*Math.sin(a*21+c*9)*Math.sin(b*11-c*14)+.009*Math.cos(c*31+a*13);p.setXYZ(i,pow(a,round)*wrinkle,pow(b,.66)*wrinkle,pow(c,round)*wrinkle);}
   geo.computeVertexNormals();const mesh=new T.Mesh(geo,m);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.castShadow=true;mesh.receiveShadow=true;bed.add(mesh);return mesh;
 }
 pillow(bedOuter,0,.074,0,.665,.085,.45,.32);
 pillow(bedInner,0,.137,.012,.53,.063,.34,.42);
 // Thick continuous front pillow and puffy raised outer edges, like the reference.
 pillow(bedOuter,0,.148,-.344,.64,.117,.125,.40);
 pillow(bedOuter,-.552,.140,-.018,.117,.106,.38,.42);
 pillow(bedOuter,.552,.140,-.018,.117,.106,.38,.42);
 pillow(bedOuter,0,.117,.346,.64,.108,.125,.39);
 // A tiny fabric tag on the front seam.
 const tagMat=mat('#9b958a');const tag=new T.Mesh(new T.BoxGeometry(.046,.041,.003),tagMat);tag.position.set(.035,.083,.468);bed.add(tag);
 // Fine stitched edge piping across the top of the front cushion.
 const seamPoints=[];
 for(let i=0;i<=64;i++){const a=i/64*Math.PI*2;const pow=v=>Math.sign(v)*Math.pow(Math.abs(v),.40);seamPoints.push(V(.63*pow(Math.cos(a)),.066,.427*pow(Math.sin(a))));}
 const seam=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(seamPoints,true),64,.006,5,true),bedSeam);bed.add(seam);
 // Short irregular tapered fur clumps, shaped along the growth direction.
 let seed=27;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 function coat(parent,center,radii,count,palette,flow,length,filter=()=>true){
   const buckets=palette.map(()=>[]);
   for(let i=0;i<Math.round(count*.9);i++){
     const y=rnd()*2-1,a=rnd()*Math.PI*2,w=Math.sqrt(1-y*y);
     const n=V(Math.cos(a)*w,y,Math.sin(a)*w);if(!filter(n))continue;
     const p=V(center[0]+n.x*radii[0],center[1]+n.y*radii[1],center[2]+n.z*radii[2]);
     const dir=n.clone().multiplyScalar(.31).add(V(...flow)).normalize();
     const side=V(0,1,0).cross(dir).normalize();if(side.lengthSq()<.1)side.set(1,0,0);
     const up=dir.clone().cross(side).normalize();const l=length*.96*(.48+rnd()*.55),r=l*(.25+rnd()*.16);
     const tip=p.clone().addScaledVector(dir,l).addScaledVector(n,l*.14);
     const ring=[p.clone().addScaledVector(side,r),p.clone().addScaledVector(up,r*.66),p.clone().addScaledVector(side,-r),p.clone().addScaledVector(up,-r*.66)];
     const out=buckets[Math.floor(rnd()*palette.length)];
     for(let j=0;j<4;j++)out.push(...ring[j].toArray(),...ring[(j+1)%4].toArray(),...tip.toArray());
   }
   buckets.forEach((p,i)=>{if(!p.length)return;const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.computeVertexNormals();const solid=palette[i].clone();solid.map=null;solid.roughness=.88;const m=new T.Mesh(geo,solid);m.castShadow=true;parent.add(m);});
 }
 const torso=g(root),body=blob(torso,fur,0,0,-.10,.245,.195,.38);
 coat(torso,[0,0,-.10],[.235,.181,.36],650,[fur,fur,coal,darkFur,gray],[0,-.48,-.54],.084,n=>n.y>-.65);
 const ruff=g(torso,0,.015,.16);blob(ruff,coal,0,0,0,.233,.217,.21);
 blob(ruff,ivory,0,-.024,.123,.167,.178,.11);
 coat(ruff,[0,0,0],[.216,.205,.196],335,[coal,fur,darkFur,gray],[0,-.9,.12],.108,n=>n.z<.53||Math.abs(n.x)>.75);
 coat(ruff,[0,-.024,.123],[.161,.171,.103],225,[ivory,ivory,tan,muzzle],[0,-1,.22],.094,n=>n.z>.1);
 const head=g(root);
 blob(head,coal,0,.014,-.013,.163,.153,.159);
 // Black forehead, cream eyebrows, tan cheeks and silver-tan muzzle.
 coat(head,[0,.013,-.012],[.157,.145,.151],350,[coal,fur,darkFur,gray],[0,-.60,-.26],.074,n=>n.z<.34||Math.abs(n.x)>.57);
 for(const s of [-1,1]){
   const cheek=blob(head,tan,s*.083,-.038,.105,.047,.061,.036);cheek.rotation.z=-s*.30;
   coat(head,[s*.105,-.029,.060],[.047,.073,.065],115,[coal,darkFur,gray,tan],[s*.80,-.73,.03],.082,n=>n.x*s>.05||n.y<-.25);
   const brow=blob(head,ivory,s*.076,.071,.120,.035,.020,.014);brow.rotation.z=-s*.22;
   const ear=g(head,s*.112,.105,-.024);ear.rotation.z=-s*.18;
   // Pointed, feathered ears have a dark outer shell and muted inner fur.
   const shape=new T.Shape();shape.moveTo(-.078,0);shape.quadraticCurveTo(-.072,.081,-.042,.133);shape.lineTo(.015,.204);shape.quadraticCurveTo(.072,.13,.078,0);shape.closePath();
   const geo=new T.ExtrudeGeometry(shape,{depth:.028,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.010,bevelThickness:.012,curveSegments:8});
   const e=new T.Mesh(geo,fur);e.position.z=-.016;e.castShadow=true;ear.add(e);
   const inShape=new T.Shape();inShape.moveTo(-.043,.022);inShape.lineTo(.012,.145);inShape.quadraticCurveTo(.043,.086,.047,.022);inShape.closePath();
   const i=new T.Mesh(new T.ShapeGeometry(inShape),innerEar);i.position.z=.031;ear.add(i);
   coat(ear,[0,.085,-.005],[.057,.086,.025],42,[coal,fur,darkFur,gray],[s*.40,.75,-.08],.043,n=>n.z<.35||Math.abs(n.x)>.72);
 }
 // A long tapered fox-like snout, charcoal bridge and cream chin.
 const rings=[[.075,.085,.060,-.025],[.126,.073,.055,-.041],[.181,.053,.042,-.051],[.238,.037,.032,-.056],[.257,.033,.024,-.056]];
 const verts=[],indices=[[],[]];const n=24;
 for(const [z,rx,ry,y] of rings)for(let j=0;j<n;j++){const a=j/n*2*Math.PI;verts.push(Math.cos(a)*rx,y+Math.sin(a)*ry,z);}
 for(let k=0;k<rings.length-1;k++)for(let j=0;j<n;j++){const a=k*n+j,b=k*n+(j+1)%n;indices[j>=n/2?1:0].push(a,b,a+n,b,b+n,a+n);}
 const muzzleGeo=new T.BufferGeometry();muzzleGeo.setAttribute('position',new T.Float32BufferAttribute(verts,3));muzzleGeo.setIndex(indices.flat());muzzleGeo.computeVertexNormals();
 muzzleGeo.addGroup(0,indices[0].length,0);muzzleGeo.addGroup(indices[0].length,indices[1].length,1);
 const snoutMats=[darkFur.clone(),ivory.clone()];snoutMats.forEach(m=>m.map=null);const snout=new T.Mesh(muzzleGeo,snoutMats);snout.castShadow=true;snout.receiveShadow=true;head.add(snout);
 blob(head,ivory,0,-.080,.183,.049,.024,.072);
 blob(head,nose,0,-.055,.255,.039,.027,.033);
 blob(head,gray,-.010,-.042,.282,.011,.005,.005);
 const eyes=[],lids=[];
 for(const s of [-1,1]){
   const o=g(head,s*.074,.029,.132);o.rotation.y=s*.26;
   blob(o,eye,0,0,0,.028,.023,.018);blob(o,glint,-.008,.008,.014,.007,.006,.004);eyes.push(o);
   const line=blob(head,coal,s*.074,.029,.143,.032,.005,.014);line.rotation.z=-s*.10;lids.push(line);
 }
 const jaw=g(head,0,-.084,.184);blob(jaw,mouth,0,-.010,0,.049,.016,.053);
 const pink=blob(jaw,tongue,0,-.025,.048,.027,.036,.016);pink.rotation.x=-.28;
 blob(jaw,ivory,0,-.032,-.010,.050,.019,.047);
 const legs=[],hindLegs=[],haunches=[];
 for(const s of [-1,1]){
   const front=g(root,s*.115,0,0);
   blob(front,coal,0,0,0,.066,.14,.069);
   blob(front,tan,0,-.071,.013,.058,.089,.061);
   const paw=blob(front,ivory,0,-.145,.035,.071,.043,.083);
   for(let i=-1;i<=1;i++)blob(front,muzzle,i*.026,-.148,.10,.007,.016,.010);
   legs.push(front);
   const haunch=g(root,s*.17,.11,-.29);blob(haunch,fur,0,.01,0,.112,.12,.17);
   blob(haunch,tan,s*.02,-.045,.075,.080,.054,.10);blob(haunch,ivory,s*.015,-.071,.143,.079,.04,.10);
   coat(haunch,[0,.01,0],[.105,.112,.16],65,[coal,fur,darkFur],[s*.30,-.7,-.3],.045,n=>n.y>-.55);
   haunches.push(haunch);
   const hind=g(root,s*.14,.16,-.36);
   blob(hind,fur,0,.018,0,.075,.113,.071);blob(hind,tan,0,-.069,.022,.051,.078,.055);blob(hind,ivory,0,-.133,.047,.061,.039,.079);hindLegs.push(hind);
 }
 // Plumed tail curled beside the rump, not a straight rod.
 const tail=g(root,.205,.125,-.34);
 const tailCurve=new T.CatmullRomCurve3([V(0,0,0),V(.15,.035,-.06),V(.235,.088,.06),V(.24,.11,.23),V(.16,.115,.31)]);
 const segments=13;
 for(let i=0;i<segments;i++){const t=i/(segments-1),p=tailCurve.getPoint(t),r=.066+.030*Math.sin(Math.PI*t)-.035*t;blob(tail,i%3?fur:darkFur,p.x,p.y,p.z,r,r*.78,r*1.15);if(i%2===0)coat(tail,p.toArray(),[r*.89,r*.70,r],35,[fur,coal,darkFur,gray],[.1,-.2,.65],.052);}
 function update(t){
   // Long nap, step out of the bed, look up at the viewer, step back in,
   // circle once, and rest the muzzle against the front bolster.
   const phase=reducedMotion?0:t%196;
   const leave=smooth((phase-165)/4);
   const returnBed=smooth((phase-178)/4);
   const outside=leave*(1-returnBed);
   const greet=smooth((phase-169)/1.4)*(1-smooth((phase-177)/1.2));
   const walkOut=smooth((phase-164.5)/1)*(1-smooth((phase-168.4)/1));
   const walkBack=smooth((phase-177.5)/1)*(1-smooth((phase-181.5)/1));
   const turn=smooth((phase-182)/.9)*(1-smooth((phase-189)/1.3));
   const lap=smooth((phase-183)/6);
   const alert=smooth((phase-163.5)/1.5)*(1-smooth((phase-192)/1.5));
   const settleSmile=smooth((phase-189.6)/.6)*(1-smooth((phase-191.5)/1.3));
   const standing=Math.max(walkOut,walkBack,turn),up=Math.max(greet,standing);
   const breath=reducedMotion?0:Math.sin(t*1.75)*.014;
   const angle=lap*Math.PI*2,move=phase>=182&&phase<=190.3;
   const circleX=-.14*Math.sin(angle),circleZ=.12*(1-Math.cos(angle));
   // Turn into the direction of the walk back, then align with his bed.
   const backTurn=smooth((phase-177.6)/1.2)*(1-smooth((phase-181)/1));
   root.rotation.y=-1.38+Math.max(outside,walkOut)*.90+backTurn*Math.PI+(move?angle:0);
   root.position.x=1.91-outside*.26+(move?circleX:0);
   root.position.z=-.19+outside*.69+(move?circleZ:0);
   root.position.y=.135*(1-outside)+.025*outside;
   const walk=standing*Math.sin((phase-165)*8.5);
   torso.position.set(0,.184+greet*.105+standing*.07+breath+Math.abs(walk)*.012,-.075-greet*.065);
   torso.rotation.x=-greet*.66+standing*.04;
   torso.scale.set(1+breath*.32,1+breath,1+breath*.50);
   // Resting head and tucked paws lie on the bed's front cushion.
   head.position.set(.045*(1-up),.168+greet*.304+standing*.20+alert*.036+settleSmile*.05,.255-greet*.19);
   head.rotation.x=.14*(1-alert)-.10*greet+standing*.18;
   head.rotation.y=.80*(1-up)+greet*(.05+.10*Math.sin(t*.8))+settleSmile*.24;
   head.rotation.z=-.07*(1-up)+greet*.06*Math.sin(t*.73)+walk*.04;
   const blink=(alert>.6&&Math.sin(t*1.8)>.985);
   eyes.forEach(o=>{o.visible=alert>.57&&!blink;});
   lids.forEach(o=>{o.visible=alert<=.57||blink;});
   jaw.visible=greet>.68||settleSmile>.65;pink.scale.y=.036*(1+.12*Math.sin(t*5));
   legs.forEach((l,i)=>{
     const stride=walk*(i?1:-1);
     l.position.y=.075+up*.112+Math.max(0,stride)*.038;
     l.position.z=.17-greet*.15+stride*.033;l.rotation.x=-1.46*(1-up)+stride*.25;
   });
   haunches.forEach(h=>{h.position.y=.11+standing*.065;h.position.z=-.29;});
   hindLegs.forEach((h,i)=>{h.visible=standing>.07;const stride=walk*(i?-1:1);h.position.y=.16+standing*.018+Math.max(0,stride)*.034;h.rotation.x=stride*.28;});
   tail.rotation.y=up*.10*Math.sin(t*4.6);tail.rotation.z=up*.06*Math.sin(t*4.6);
 }
 update(0);return {root,update};
}
