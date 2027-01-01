/* Personal travel map. Natural Earth public-domain data, all geographic
   lookup and rendering in-browser; private pin records stay on Anthology. */
(() => {
  let ready, subdivisionReady, subdivisionData={}, subdivisionCache=new Map(), countries=[], cities=[], currentPins=[], callbacks=null;
  const $=id=>document.getElementById(id), emptyView=()=>({zoom:1,cx:180,cy:90});
  let view=emptyView(), picked=null, drag=null, busy=false, searchMatches=[], level='world', regionName='', countryName='', stateName='', history=[],visibleCities=[],hover=null,activeState=null;
  const worldX=lon=>lon+180, worldY=lat=>90-lat, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const geoLabel=c=>[c[0],c[2],c[1]].filter((v,i,a)=>v&&a.indexOf(v)===i).join(', ');
  const continentColor={'North America':'#c0b698','South America':'#aeb99c','Europe':'#c0b8a1','Asia':'#bdbea0','Africa':'#d0bf99','Oceania':'#c3b393','Antarctica':'#e0d9c2'};
  const worldCountries=[['CANADA',63,-104],['USA',39,-105],['BRAZIL',-9,-53],['RUSSIA',65,92],['CHINA',37,100],['INDIA',23,80],['AUSTRALIA',-25,132],['ALGERIA',27,1]];
  const worldCities=new Set(['New York','Los Angeles','Mexico City','Rio de Janeiro','London','Cairo','Cape Town','Moscow','Dubai','Mumbai','Beijing','Tokyo','Sydney']);
  const regions={'North America':[-168,8,-52,83],'South America':[-84,-57,-32,14],Europe:[-25,34,48,72],Africa:[-27,-36,54,39],Asia:[24,-12,180,80],Oceania:[105,-49,180,16],Antarctica:[-180,-90,180,-59]};
  const regionLabels=[['North America',48,-108],['South America',-15,-62],['Europe',53,15],['Africa',6,20],['Asia',48,92],['Oceania',-27,135]];
  function shape(rings){const path=new Path2D();let main=null;for(const ring of rings){let a=180,b=90,e=-180,f=-90;ring.forEach(([lon,lat],i)=>{a=Math.min(a,lon);b=Math.min(b,lat);e=Math.max(e,lon);f=Math.max(f,lat);i?path.lineTo(worldX(lon),worldY(lat)):path.moveTo(worldX(lon),worldY(lat));});path.closePath();const area=(e-a)*(f-b);if(!main||area>main.area)main={bounds:[a,b,e,f],area};}return {path,main};}
  const load=()=>ready||(ready=fetch('assets/maps/world.json').then(r=>{if(!r.ok)throw Error('Map data unavailable');return r.json();}).then(d=>{countries=d.countries.map(([name,region,rings])=>({name,region,...shape(rings)}));cities=d.cities;return d;}));
  const loadSubdivisions=()=>subdivisionReady||(subdivisionReady=fetch('assets/maps/subdivisions.json').then(r=>{if(!r.ok)throw Error('Subdivisions unavailable');return r.json();}).then(d=>subdivisionData=d));
  function subdivisions(name){if(!subdivisionCache.has(name))subdivisionCache.set(name,(subdivisionData[name]||[]).map(([label,local,type,lat,lon,rings])=>({name:label,local,type,lat,lon,...shape(rings)})));return subdivisionCache.get(name);}
  function contains(c,p,lon,lat){return p&&c.isPointInPath(p.path,worldX(lon),worldY(lat),'evenodd');}
  function hitState(c,lon,lat){return subdivisions(countryName).find(p=>contains(c,p,lon,lat));}
  function transform(w,h,v){const s=Math.min(w/360,h/180)*v.zoom;return {s,tx:w/2-v.cx*s,ty:h/2-v.cy*s};}
  function mapPoint(w,h,v,lat,lon){const {s,tx,ty}=transform(w,h,v);return [worldX(lon)*s+tx,worldY(lat)*s+ty];}
  function draw(c,w,h,pins=currentPins,v=emptyView(),detail=false,selected=null){
    const mode=document.body.classList.contains('mode-32')?'32':document.body.classList.contains('pixel-mode')?'16':'smooth';
    const output=c,sub=detail&&mode!=='smooth'?document.createElement('canvas'):null;let W=w,H=h;if(sub){W=mode==='16'?480:900;H=W/2;sub.width=W;sub.height=H;c=sub.getContext('2d');}
    c.clearRect(0,0,W,H);c.fillStyle='#a0b4b2';c.fillRect(0,0,W,H);
    const {s,tx,ty}=transform(W,H,v);
    c.save();c.setTransform(s,0,0,s,tx,ty);
    c.fillStyle='#a5b8b6';c.fillRect(0,0,360,180);
    c.strokeStyle='#676c5a27';c.lineWidth=.23/v.zoom;
    for(let x=0;x<=360;x+=30){c.beginPath();c.moveTo(x,0);c.lineTo(x,180);c.stroke();}
    for(let y=0;y<=180;y+=30){c.beginPath();c.moveTo(0,y);c.lineTo(360,y);c.stroke();}
    c.lineJoin='round';c.lineWidth=detail?.36/v.zoom:.42;
    for(const p of countries){const lit=detail&&hover&&(level==='world'?hover.region===p.region:level==='region'?hover===p:false);c.fillStyle=lit?'#e4ce8c':detail&&(level==='country'||level==='state')&&p.name!==countryName?'#c8c4ad':continentColor[p.region]||'#aeb397';c.fill(p.path,'evenodd');c.strokeStyle=lit?'#806039':'#847c626e';c.stroke(p.path);}
    if(detail&&(level==='country'||level==='state')){for(const [i,p] of subdivisions(countryName).entries()){const lit=hover===p||activeState===p;c.fillStyle=lit?'#e8d191':level==='state'?'#c6c0aa':['#c4bd9b','#b8bb99','#d0c4a1'][i%3];c.fill(p.path,'evenodd');c.strokeStyle=lit?'#806039':'#81765caa';c.lineWidth=(lit?.7:.38)/v.zoom;c.stroke(p.path);}}
    c.restore();
    // Fine dry-paper fibers and softly darkened edges, baked at each mode's resolution.
    let seed=917;const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};const count=Math.min(28000,Math.round(W*H/12));for(let i=0;i<count;i++){const x=rand()*W,y=rand()*H;c.fillStyle=rand()<.55?'#fff0c723':'#56462e14';c.fillRect(x,y,1+rand()*2,.65+rand());}
    const edge=c.createRadialGradient(W/2,H/2,H*.25,W/2,H/2,W*.59);edge.addColorStop(0,'#b78d4c00');edge.addColorStop(1,'#80603942');c.fillStyle=edge;c.fillRect(0,0,W,H);
    if(sub){c=output;c.clearRect(0,0,w,h);c.imageSmoothingEnabled=false;c.drawImage(sub,0,0,w,h);c.imageSmoothingEnabled=true;}
    if(detail)visibleCities=[];
    if(!detail||level==='world'){
      const scale=detail?1:Math.max(.34,w/1440),fontSize=detail?19:Math.max(7,19*scale);
      c.font='bold '+fontSize+'px Georgia';c.textAlign='center';c.fillStyle='#665c43';worldCountries.forEach(([name,lat,lon])=>{const [x,y]=mapPoint(w,h,v,lat,lon);c.fillText(name,x,y);});c.textAlign='left';
      c.font=(detail?17:Math.max(5,17*scale))+'px Georgia';const printed=new Set();for(const city of cities){if(!worldCities.has(city[0])||printed.has(city[0]))continue;printed.add(city[0]);const [x,y]=mapPoint(w,h,v,city[3],city[4]);c.fillStyle='#5d4d3a';c.beginPath();c.arc(x,y,Math.max(1,2.6*scale),0,Math.PI*2);c.fill();c.fillText(city[0],x+Math.max(2,5*scale),y-Math.max(2,4*scale));}
    }else{
      const grid=new Set(),labelBoxes=[],rankLimit=v.zoom<2.2?1:v.zoom<3.8?3:v.zoom<6?5:v.zoom<10?7:10;
      if(level==='region'){c.font='bold 21px Georgia';c.textAlign='center';for(const country of countries){if(country.region!==regionName||!country.main||country.main.area<12)continue;const [a,b,e,f]=country.main.bounds,[x,y]=mapPoint(w,h,v,(b+f)/2,(a+e)/2);if(x<20||x>w-20||y<20||y>h-20)continue;c.strokeStyle='#f0e7cf';c.lineWidth=3;c.strokeText(country.name,x,y);c.fillStyle='#657065';c.fillText(country.name,x,y);}}
      const states=subdivisions(countryName),hasStates=states.length>1;
      if(level==='country'&&hasStates){c.font='bold 21px Georgia';c.textAlign='center';const seen=[];for(const p of states){const [x,y]=mapPoint(w,h,v,p.lat,p.lon);if(x<20||x>w-20||y<20||y>h-20)continue;const width=c.measureText(p.name).width;if(seen.some(q=>Math.abs(x-q.x)<(width+q.width)/2+7&&Math.abs(y-q.y)<23)&&p!==hover)continue;seen.push({x,y,width});c.strokeStyle='#ece3c9';c.lineWidth=3;c.strokeText(p.name,x,y);c.fillStyle='#655b44';c.fillText(p.name,x,y);}}
      const minGap=145,cellH=48;
      c.font='21px Georgia';c.textAlign='left';
      for(const city of cities){
        if(level==='region'||(level==='country'&&hasStates))continue;if((level==='country'||level==='state')&&city[1]!==countryName)continue;if(level==='state'&&activeState&&city[2]!==activeState.name&&city[2]!==activeState.local&&(states.some(p=>p.name===city[2]||p.local===city[2])||!contains(c,activeState,city[4],city[3])))continue;if(city[6]>(level==='state'?10:rankLimit))continue;const [x,y]=mapPoint(w,h,v,city[3],city[4]);
        if(x<10||x>w-35||y<16||y>h-12)continue;
        const key=Math.floor(x/minGap)+':'+Math.floor(y/cellH);
        const width=c.measureText(city[0]).width;if(grid.has(key)||labelBoxes.some(b=>x+5<b.x+b.width+7&&x+5+width+7>b.x&&Math.abs(y-b.y)<24))continue;grid.add(key);labelBoxes.push({x:x+5,y,width});visibleCities.push({city,x,y,width});
        c.fillStyle='#655b48';c.beginPath();c.arc(x,y,3.2,0,Math.PI*2);c.fill();
        c.lineWidth=3;c.strokeStyle='#e1dfcbb0';c.strokeText(city[0],x+5,y-5);c.fillStyle='#4a4335';c.fillText(city[0],x+5,y-5);
      }
    }
    function pin(lat,lon,chosen=false){const [x,y]=mapPoint(w,h,v,lat,lon),r=detail?7:Math.max(2.4,w/155);if(x<0||x>w||y<0||y>h)return;
      c.strokeStyle='#552c28';c.lineWidth=Math.max(1,r*.28);c.beginPath();c.moveTo(x,y);c.lineTo(x-r*.25,y-r*1.4);c.stroke();
      c.shadowColor='#321a23a0';c.shadowBlur=r*.7;c.fillStyle=chosen?'#ffbc57':'#b94234';c.beginPath();c.arc(x-r*.25,y-r*1.45,r,0,Math.PI*2);c.fill();c.shadowBlur=0;c.fillStyle='#ffe1b5b5';c.beginPath();c.arc(x-r*.52,y-r*1.72,r*.24,0,Math.PI*2);c.fill();}
    pins.forEach(p=>pin(p.lat,p.lon));if(selected)pin(selected.lat,selected.lon,true);
  }
  function paint(){const canvas=$('travelCanvas');if(!canvas)return;draw(canvas.getContext('2d'),canvas.width,canvas.height,currentPins,view,true,picked);$('travelRegion').textContent=level==='world'?'World · choose a continent':level==='region'?regionName+' · choose a country':level==='country'?(countryName+' · '+(subdivisions(countryName).length>1?'choose a state or province':'choose a city')):stateName?stateName+' · choose a city':'Choose a city or place a pin';$('travelBack').disabled=!history.length;$('travelHover').textContent=level==='world'?'':hover?.name||'';}
  function current(){return callbacks?.pins()||currentPins;}
  function setPins(pins){currentPins=pins||[];if($('travelDialog')?.open){paint();renderList();}}
  function fit(){view.cx=clamp(view.cx,180/view.zoom,360-180/view.zoom);view.cy=clamp(view.cy,90/view.zoom,180-90/view.zoom);}
  function zoom(factor,lat,lon){if(Number.isFinite(lat)&&Number.isFinite(lon)){view.cx=worldX(lon);view.cy=worldY(lat);}view.zoom=clamp(view.zoom*factor,1,45);fit();paint();}
  function zoomTo(bounds,nextLevel,name){history.push({view:{...view},level,regionName,countryName,stateName,activeState});hover=null;const [a,b,e,f]=bounds;view={zoom:clamp(Math.min(360/Math.max(8,e-a),180/Math.max(5,f-b))*.88,1.2,45),cx:worldX((a+e)/2),cy:worldY((b+f)/2)};level=nextLevel;if(nextLevel==='region'){regionName=name;countryName=stateName='';activeState=null;}else if(nextLevel==='country'){countryName=name;stateName='';activeState=null;}else stateName=name;fit();paint();}
  function reset(){view=emptyView();level='world';regionName='';countryName=stateName='';activeState=hover=null;history=[];paint();}
  function zoomBack(){const prev=history.pop();if(!prev){reset();return;}({view,level,regionName,countryName,stateName,activeState}=prev);hover=null;paint();}
  function countryAt(canvas,x,y){const {s,tx,ty}=transform(canvas.width,canvas.height,view),c=canvas.getContext('2d'),wx=(x-tx)/s,wy=(y-ty)/s;return countries.find(p=>c.isPointInPath(p.path,wx,wy,'evenodd'));}
  function select(lat,lon,title=''){picked={lat,lon,title};$('travelName').value=title;$('travelCoords').textContent=lat.toFixed(3)+'°, '+lon.toFixed(3)+'°';$('travelSave').disabled=busy;paint();}
  function locate(e){const r=$('travelCanvas').getBoundingClientRect();return [(e.clientX-r.left)*$('travelCanvas').width/r.width,(e.clientY-r.top)*$('travelCanvas').height/r.height];}
  function nearestCity(x,y){let result=null,best=27;for(const {city,x:px,y:py,width} of visibleCities){const dot=Math.hypot(px-x,py-y),label=x>=px+3&&x<=px+6+width&&y>=py-28&&y<=py+3?Math.abs(y-(py-13)):Infinity;const dist=Math.min(dot,label);if(dist<best){best=dist;result=city;}}return result;}
  function search(){const q=$('travelSearch').value.trim().toLowerCase(),root=$('travelResults');root.replaceChildren();if(!q)return;
    searchMatches=cities.filter(city=>geoLabel(city).toLowerCase().includes(q)).sort((a,b)=>Number(!a[0].toLowerCase().startsWith(q))-Number(!b[0].toLowerCase().startsWith(q))||a[6]-b[6]||b[5]-a[5]).slice(0,8);
    if(!searchMatches.length){root.textContent='No matching city. Click the map to place a pin.';return;}
    for(const city of searchMatches){const btn=document.createElement('button');btn.type='button';btn.textContent=geoLabel(city);btn.onclick=()=>{view.zoom=Math.max(view.zoom,5);view.cx=worldX(city[4]);view.cy=worldY(city[3]);fit();select(city[3],city[4],geoLabel(city));root.replaceChildren();$('travelSearch').value=city[0];level='state';countryName=city[1];activeState=subdivisions(countryName).find(p=>p.name===city[2]||p.local===city[2])||hitState($('travelCanvas').getContext('2d'),city[4],city[3]);stateName=activeState?.name||city[2]||countryName;paint();};root.append(btn);}
  }
  function renderList(){const root=$('travelPins');root.replaceChildren();$('travelCount').textContent=currentPins.length+' '+(currentPins.length===1?'place':'places')+' visited';
    if(!currentPins.length){const p=document.createElement('p');p.textContent='No pins yet. Search a city or click the map.';root.append(p);return;}
    for(const pin of currentPins){const row=document.createElement('div');row.className='travel-pin-row';const btn=document.createElement('button'),remove=document.createElement('button');btn.type=remove.type='button';btn.textContent=pin.title+(pin.date?' · '+pin.date:'');remove.textContent='×';remove.setAttribute('aria-label','Remove pin '+pin.title);
      btn.onclick=()=>{view.zoom=Math.max(view.zoom,5);view.cx=worldX(pin.lon);view.cy=worldY(pin.lat);fit();paint();$('travelMessage').textContent=pin.title;};
      remove.onclick=async()=>{if(busy)return;busy=true;try{await callbacks.save([], [pin.id]);setPins(current());$('travelMessage').textContent='Pin removed.';}catch(e){$('travelMessage').textContent=e.message;}finally{busy=false;}};
      row.append(btn,remove);root.append(row);}
  }
  function init(opts){
    callbacks=opts;const canvas=$('travelCanvas');
    $('travelZoomIn').onclick=()=>zoom(1.5);$('travelZoomOut').onclick=()=>zoom(1/1.5);$('travelReset').onclick=reset;$('travelBack').onclick=zoomBack;$('travelSearch').oninput=search;
    canvas.addEventListener('wheel',e=>{e.preventDefault();const [x,y]=locate(e),{s,tx,ty}=transform(canvas.width,canvas.height,view),lon=(x-tx)/s-180,lat=90-(y-ty)/s;zoom(e.deltaY<0?1.25:.8,lat,lon);},{passive:false});
    canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,initial:{...view},active:false};canvas.setPointerCapture(e.pointerId);});
    canvas.addEventListener('pointerleave',()=>{if(!drag&&hover){hover=null;paint();}});
    canvas.addEventListener('pointermove',e=>{if(!drag){const [x,y]=locate(e),{s,tx,ty}=transform(canvas.width,canvas.height,view),lon=(x-tx)/s-180,lat=90-(y-ty)/s;let next=null;if(level==='world'||level==='region')next=countryAt(canvas,x,y);else if(level==='country')next=hitState(canvas.getContext('2d'),lon,lat);if(next!==hover){hover=next;paint();}canvas.style.cursor=next?'pointer':'grab';return;}if(drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.active&&Math.hypot(dx,dy)<6)return;drag.active=true;const r=canvas.getBoundingClientRect(),{s}=transform(canvas.width,canvas.height,view);view.cx=drag.initial.cx-dx*canvas.width/r.width/s;view.cy=drag.initial.cy-dy*canvas.height/r.height/s;fit();paint();});
    canvas.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;const active=drag.active;drag=null;if(active)return;
      const [x,y]=locate(e),{s,tx,ty}=transform(canvas.width,canvas.height,view);
      const lon=(x-tx)/s-180,lat=90-(y-ty)/s;const country=countryAt(canvas,x,y);
      if(level==='world'){let region=country?.region;if(!regions[region]){const label=regionLabels.find(([_,a,b])=>Math.hypot(...mapPoint(canvas.width,canvas.height,view,a,b).map((p,i)=>p-[x,y][i]))<60);region=label?.[0];}if(regions[region]){zoomTo(regions[region],'region',region);return;}return;}
      if(level==='region'&&country?.main&&country.region===regionName){let bounds=country.main.bounds;const [a,b,e,f]=bounds;if(e-a>180||lon<a||lon>e||lat<b||lat>f)bounds=[Math.max(-180,lon-18),Math.max(-90,lat-11),Math.min(180,lon+18),Math.min(90,lat+11)];zoomTo(bounds,'country',country.name);return;}
      if(level==='country'&&subdivisions(countryName).length>1){const state=hitState(canvas.getContext('2d'),lon,lat);if(state?.main){zoomTo(state.main.bounds,'state',state.name);activeState=state;paint();}return;}
      const existing=currentPins.find(p=>{const [px,py]=mapPoint(canvas.width,canvas.height,view,p.lat,p.lon);return Math.hypot(px-x,py-y)<18;});
      if(existing){$('travelMessage').textContent=existing.title;return;}
      const city=nearestCity(x,y,canvas.width,canvas.height);if(city){select(city[3],city[4],geoLabel(city));return;}
      if(lon>=-180&&lon<=180&&lat>=-90&&lat<=90)select(lat,lon);
    });canvas.addEventListener('pointercancel',()=>{drag=null;});
    $('travelForm').onsubmit=async e=>{e.preventDefault();if(!picked||busy)return;const title=$('travelName').value.trim();if(!title)return;
      if(currentPins.some(p=>Math.abs(p.lat-picked.lat)<.0002&&Math.abs(p.lon-picked.lon)<.0002)){ $('travelMessage').textContent='Already pinned.';return; }
      const row={id:'trip-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),title,lat:Number(picked.lat.toFixed(5)),lon:Number(picked.lon.toFixed(5)),date:$('travelDate').value};
      busy=true;$('travelSave').disabled=true;try{await callbacks.save([row],[]);picked=null;$('travelName').value='';$('travelDate').value='';$('travelCoords').textContent='Choose a continent, country, state/province, then city or search directly.';$('travelMessage').textContent=callbacks.cloud?'Saved to private GitHub.':'Saved in this browser.';setPins(current());}catch(err){$('travelMessage').textContent=err.message;}finally{busy=false;$('travelSave').disabled=!picked;}
    };
    $('travelDialog').addEventListener('close',()=>callbacks.home());
  }
  async function open(){currentPins=current();view=emptyView();level='world';regionName='';countryName=stateName='';activeState=hover=null;history=[];picked=null;$('travelName').value='';$('travelDate').value='';$('travelSearch').value='';$('travelResults').replaceChildren();$('travelCoords').textContent='Choose a continent, country, state/province, then city or search directly.';$('travelSave').disabled=true;$('travelMessage').textContent='Loading map…';if(!$('travelDialog').open)$('travelDialog').showModal();renderList();
    try{await Promise.all([load(),loadSubdivisions()]);$('travelMessage').textContent=callbacks?.cloud?'Pins sync privately across your devices.':'Local preview: pins saved in this browser.';paint();}catch(e){$('travelMessage').textContent=e.message;}
  }
  window.AnthologyTravel={load,draw,init,open,setPins};
})();
