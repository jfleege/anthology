/* Anthology: repository JSON entries + optional local-server writes.
   Static hosting uses localStorage, with explicit import/export for portability. */
(() => {
  'use strict';
  const categories = {
    books:{label:'Books',singular:'book',icon:'▥',creator:'Author',empty:'The bookshelf is waiting for its first book.'},
    movies:{label:'Film & TV',singular:'film or series',icon:'▣',creator:'Director / creator',empty:'The DVD player is waiting for movie night.'},
    music:{label:'Music',singular:'album',icon:'◉',creator:'Artist',empty:'The CD tower is waiting for its first record.'},
    games:{label:'Games',singular:'game',icon:'✛',creator:'Developer / studio',empty:'Your console is ready for its first game.'},
    art:{label:'Art & culture',singular:'artwork or event',icon:'▧',creator:'Artist / creator',empty:'Make the wall your own.'}
  };
  const keys=Object.keys(categories).filter(k=>k!=='art'), $=id=>document.getElementById(id);
  const storageKey='anthology.entries.v2';
  const cloudMode=document.querySelector('meta[name=anthology-storage]')?.content==='cloud';
  let cloudBusy=false,cloudReady=false;
  const currentYear=new Date().getFullYear();
  const safeColor = c => /^#[0-9a-f]{6}$/i.test(c||'')?c:'#17616d';
  const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
  function safeCover(value) {
    const url=String(value||'').trim();
    if (!url) return '';
    try { const u=new URL(url,location.href); if (u.protocol==='https:' || (u.origin===location.origin && u.protocol==='http:')) return u.href; }
    catch {}
    return '';
  }
  window.Anthology={safeCover,refresh:()=>render(),toggleLamp:()=>setLamp(),selectObject:(k,id)=>selectObject(k,id),openPhoto:i=>openPhoto(i),openStats:()=>openDeskNote('stats'),openQueue:k=>openQueue(k),queueLabel:k=>queueTitles[k],toggleAllLights:()=>setLamp(),openLog:()=>openDeskNote('log')};
  const clean=(value,n=160)=>String(value??'').slice(0,n).trim();
  const slug=value=>String(value).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,65)||'entry';
  const validId=id=>typeof id==='string' && /^[a-zA-Z0-9_-]{1,100}$/.test(id);
  const normalize=(raw,category,id)=>{
    if(!categories[category] || !raw || !clean(raw.title))return null;
    const rating=raw.rating===''||raw.rating==null?null:Number(raw.rating);
    const year=Number(raw.year);
    const date=clean(raw.date||raw.dateLogged,10);
    return {id:validId(id)?id:slug(raw.title),category,title:clean(raw.title),creator:clean(raw.creator||raw.author||raw.artist||raw.director||raw.developer),
      rating:Number.isFinite(rating)&&rating>=0&&rating<=5?rating:null,year:Number.isInteger(year)&&year>0&&year<=2100?year:null,
      date:/^\d{4}-\d{2}-\d{2}$/.test(date)?date:'',color:safeColor(raw.color),cover:clean(raw.cover,1000),notes:clean(raw.notes,4000)};
  };
  let base=[],saved=[],storageOkay=true,serverMode=false,demo=false,packed=false,selectedCategory='books',selectedIndex=0,editing=null,openedCollection=false,screenCategory=null,monitorMode=null,objectMode=null,gameView='home',filmView='films';
  try{ const raw=JSON.parse(localStorage.getItem(storageKey)||'[]');if(Array.isArray(raw))saved=raw.map(e=>normalize(e,e.category,e.id)).filter(Boolean); }catch{storageOkay=false;}
  const queueTitles={books:'To read',movies:'To watch',music:'To listen',games:'To play'};
  const travelKey='anthology.travel.v1';let travelPins=[];
  function normalizeTravel(raw){if(!Array.isArray(raw))return [];return raw.filter(p=>p&&validId(p.id)&&clean(p.title)&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180).map(p=>({id:p.id,title:clean(p.title),lat:p.lat,lon:p.lon,date:/^\d{4}-\d{2}-\d{2}$/.test(p.date||'')?p.date:''}));}
  if(!cloudMode)try{travelPins=normalizeTravel(JSON.parse(localStorage.getItem(travelKey)||'[]'));}catch{}
  function paintTravel(){window.AnthologyTravel.setPins(travelPins);AnthologyRoom.travel?.(travelPins);}
  async function saveTravel(add,remove){
    if(cloudMode){if(!cloudReady)throw Error('Cloud collection is not loaded; sign in or reload first.');await cloudSave({travelAdd:add,travelRemove:remove});}
    else{const records=new Map(travelPins.map(p=>[p.id,p]));remove.forEach(id=>records.delete(id));normalizeTravel(add).forEach(p=>records.set(p.id,p));const next=[...records.values()];localStorage.setItem(travelKey,JSON.stringify(next));travelPins=next;}
    paintTravel();
  }
  const queueKey='anthology.planned.v1';let planned=[],queueCategory='books',queuedLog=null;
  function normalizeQueue(raw){if(!Array.isArray(raw))return [];return raw.filter(r=>r&&Object.hasOwn(queueTitles,r.category)&&validId(r.id)&&clean(r.title)).map(r=>({id:r.id,category:r.category,title:clean(r.title)}));}
  try{planned=normalizeQueue(JSON.parse(localStorage.getItem(queueKey)||'[]'));}catch{}
  function queueRows(k){return planned.filter(r=>r.category===k);}
  function paintQueues(){AnthologyRoom.queues?.(Object.fromEntries(Object.keys(queueTitles).map(k=>[k,queueRows(k)])));}
  async function saveQueue(next){
    if(cloudMode){
      const before=new Set(planned.map(r=>r.id)),after=new Set(next.map(r=>r.id));
      try{await cloudSave({queueAdd:next.filter(r=>!before.has(r.id)),queueRemove:planned.filter(r=>!after.has(r.id)).map(r=>r.id)});paintQueues();return true;}catch(e){$('queueMessage').textContent=e.message;return false;}
    }
    try{localStorage.setItem(queueKey,JSON.stringify(next));planned=next;paintQueues();return true;}
    catch{$('queueMessage').textContent='Could not save in this browser. Your list is unchanged.';return false;}
  }
  function showQueueRows(){
    const list=$('queueItems');list.replaceChildren();const rows=queueRows(queueCategory);
    if(!rows.length){list.append(el('li','queue-empty','Nothing planned yet. Add a title above.'));return;}
    rows.forEach(row=>{const li=el('li','queue-row'),title=el('span','',row.title),log=el('button','','Log'),remove=el('button','','×');
      log.type=remove.type='button';remove.setAttribute('aria-label','Remove '+row.title);log.setAttribute('aria-label','Log '+row.title);
      remove.onclick=async()=>{if(await saveQueue(planned.filter(r=>r.id!==row.id)))showQueueRows();};
      log.onclick=()=>{if(demo)setPreview('real');queuedLog=row;$('queueDialog').dataset.logging='true';$('queueDialog').close();openDeskNote('log',row.category,row.title);};
      li.append(title,log,remove);list.append(li);});
  }
  function openQueue(k){
    if(!Object.hasOwn(queueTitles,k))return;queueCategory=k;const d=$('queueDialog');
    const display=()=>{const rect=$('room').getBoundingClientRect();d.style.setProperty('--desk-center',(rect.top+rect.height/2)+'px');d.style.setProperty('--desk-height',Math.max(250,rect.height-20)+'px');d.classList.add('desk-paper');d.dataset.category=k;$('queueTitle').textContent=queueTitles[k];$('queueInput').value='';$('queueMessage').textContent=cloudMode?'Changes are saved to your private GitHub collection.':'Saved in this browser, included in collection export.';showQueueRows();if(!d.open)d.showModal();};
    if(AnthologyRoom.focusNote)AnthologyRoom.focusNote(k,display);else display();
  }
  $('queueForm').onsubmit=async e=>{e.preventDefault();const title=clean($('queueInput').value);if(!title)return;
    if(queueRows(queueCategory).some(r=>r.title.toLowerCase()===title.toLowerCase())){$('queueMessage').textContent='Already on this list.';return;}
    if(await saveQueue([...planned,{id:'q-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),category:queueCategory,title}])){$('queueInput').value='';$('queueMessage').textContent='Saved.';showQueueRows();}};
  $('queueDialog').addEventListener('close',()=>{if(!$('queueDialog').dataset.logging)AnthologyRoom.home?.();delete $('queueDialog').dataset.logging;});
  Object.entries(queueTitles).forEach(([k,label])=>{const b=el('button','quiet',label);b.onclick=()=>{$('settingsDialog').close();openQueue(k);};$('queueShortcuts').append(b);});
  const demoTitles={books:['The Paper Sea','A Hundred Quiet Days','Atlas of Small Things','The Last Orchard','Cities at Night','The Long Winter','The Wild North','The Blue Hour','Field Notes','After the Rain','A Map of Home','Night Train'],movies:['Night Train','The Last Signal','The Inland Sea','A Room of Dreams','Summer Rain','Neon Avenue','The Astronomer','The Quiet City'],music:['Violet Hour','Side A','Slow Morning','Coastline','Night Drive','Golden Days','The Quiet Sessions','Signals','Tidepool','Velvet Sky'],games:['Pixel Trails','Moon Runner','Valley Quest','The Long Road','Cloud City'],art:['Study in Ochre','Cloud Studies','A Sunday Exhibition']};
  const demoColors=['#834d3e','#30605c','#db9b4f','#3e4a68','#7c8054','#8a5d42','#366d7e','#b7a17d'];
  const samples=keys.flatMap(k=>demoTitles[k].map((t,i)=>normalize({title:t,creator:'Sample collection',date:currentYear+'-01-01',rating:3+(i%3),color:demoColors[i%demoColors.length],notes:'Illustrative demo entry, not part of your actual collection.'},k,'demo-'+k+'-'+i)));
  const expandedTitles={
    books:['The Lantern Room','The Silent Orchard','Midnight Letters','Northbound','The Autumn Library','The Color of Snow','Lost in Translation','Paper Moons','A Place in the Sun','Winter Windows','The Hidden River','The Last Lighthouse','Notes from the Coast','The East Wind','Other Worlds','Ink and Stone','The First Morning','A Little Blue House','The Unfinished Map','A Short History of Rain','The City Within','The Old Garden','Blue Horizons','The Silver Thread','Radio Silence','Amber Days','The Clockmaker','Distant Voices','Nightfall','West of Here','Collected Stories','The Quiet Hour','Open Roads','Something Golden','The Red Door','The Distant Shore'],
    movies:['The Second Train','Late Summer','Under the Stars','Silver Screen','Days of Gold','The Empty Theater','Neon Rain','The Paper Moon','What Remains','Pacific Lights','The Side Street','Sunday Afternoon','The Forgotten City','The Blue Hotel','Dark River','The Long Night','The Glass Room','A Winter Story','The Far Road','One Last Season','Tomorrow Again','The Secret Garden','After the Storm','Light Years','A Street in Spring','The Velvet Room','One Blue Night','On the Other Side','A World Away','Half Moon','Westward','The Third Window','Morning in June','The Long Goodbye','All the Little Things','The Silver Coast','Every Other Day','The Red Lantern','Under a Pale Sky','The Last Bus','Across the Lake','The Empty Station','Quiet at Dawn','November Light','A House Apart','Old Photographs','The Distant Road','The Evening Bell','Lost Hours','The Golden Bridge','Small Town Cinema','Silent Water','The Final Scene','City of Rain','A Thousand Miles','Falling Leaves'],
    music:['After Midnight','Warm Static','Golden Hour','Side B','Analog Dreams','The Rain Sessions','Deep Blue','Somewhere Else','Tape Delay','Night Swimming','Good Company','Seven Days','Soft Focus','Morning Radio','Ocean Air','Orange Skies','Wavelengths','Quiet Signals'],
    games:['Copper Valley','Signal Quest','Neon Runner','The Lost Arcade','Star Harbor','Mosswood','Rain City','Lantern Quest','Skyline Racer','Echo Island','Station Zero','Summer Circuit','Old Town','Harvest Trail','The Crystal Path','Amber Circuit','The Forgotten Realm','Starfall Station','Blue Horizon','Pixel Harbor','Circuit Breaker','Forest Run','Cloud Harbor','Midnight Drift','Silver Gate','The Last Outpost','Solar Trails','Stone Valley','Lunar Echo','Deep Space Rally','Little Kingdom','Iron Coast','Dream Arcade','Wild Sky','Crimson Orbit','Cedar Crossing','Hidden Cavern','Signal Tower','The Far Frontier'],
    art:['Light and Shadow','Color Study No. 2','Museum Afternoon']
  };
  const packedSamples=[...samples,...keys.flatMap(k=>expandedTitles[k].map((t,i)=>normalize({title:t,creator:'Fictional preview',date:currentYear+'-01-01',rating:3+(i%3),color:demoColors[(i+3)%demoColors.length],notes:'Illustrative packed-room entry; not in your collection.'},k,'packed-'+k+'-'+i)))];
  function combined(){
    if(demo)return packed?packedSamples:samples;
    const map=new Map(base.map(e=>[e.category+':'+e.id,e]));
    saved.forEach(e=>map.set(e.category+':'+e.id,e));return [...map.values()];
  }
  function filtered(){
    const year=$('yearFilter').value;
    return combined().filter(e=>keys.includes(e.category)&&(year==='all'||e.date?.startsWith(year))).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||a.title.localeCompare(b.title));
  }
  const collection=k=>filtered().filter(e=>e.category===k);
  function status(s){$('saveStatus').textContent=s||(!storageOkay?'Browser storage unavailable • export your entries':cloudMode?(cloudReady?'PRIVATE GITHUB • SYNCED':'CLOUD COLLECTION NOT LOADED'):serverMode?'LOCAL FILES • SAVES TO REPOSITORY':'BROWSER STORAGE • EXPORT TO BACK UP');$('settingsStatus').textContent=demo?'':$('saveStatus').textContent;}
  function persist(){try{localStorage.setItem(storageKey,JSON.stringify(saved));return true;}catch{storageOkay=false;status('Storage unavailable • export entries before leaving');return false;}}
  function applyCloud(data){
    if(data?.format!=='anthology-v2'||!Array.isArray(data.entries)||!Array.isArray(data.planned))throw Error('Unexpected cloud response. Reload and try again.');
    base=data.entries.map(r=>normalize(r,r.category,r.id)).filter(Boolean);saved=[];planned=normalizeQueue(data.planned);travelPins=normalizeTravel(data.travel);cloudReady=true;paintTravel();
  }
  async function cloudSave(delta){
    if(cloudBusy)throw Error('Another sync is running. Try again in a moment.');
    cloudBusy=true;
    try{
      const response=await fetch('api/collection',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(delta),cache:'no-store'});
      const data=await response.json().catch(()=>({}));
      if(!response.ok)throw Error(data.error||'Sign in again or retry. Save not confirmed.');
      applyCloud(data);status('SAVED TO PRIVATE GITHUB');return data;
    }finally{cloudBusy=false;}
  }
  async function loadCloud(){
    if(cloudBusy)return;
    cloudBusy=true;
    try{
      const response=await fetch('api/collection',{cache:'no-store'});
      const data=await response.json().catch(()=>({}));
      if(!response.ok)throw Error(data.error||'Sign in again to load your collection.');
      applyCloud(data);status();render();
    }catch(e){status('CLOUD SYNC UNAVAILABLE • '+e.message);if(!cloudReady)render();}
    finally{cloudBusy=false;}
  }
  if(cloudMode)document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!document.querySelector('dialog[open]'))loadCloud();});
  async function load(){
    if(cloudMode){saved=[];planned=[];serverMode=true;await loadCloud();return;}
    // Local mode is optional. A static site safely falls back to checked-in indexes.
    try{const res=await fetch('api/health',{cache:'no-store'});if(res.ok&&res.headers.get('content-type')?.includes('application/json')){const d=await res.json();serverMode=d.anthology===true;}}catch{}
    const results=await Promise.all(Object.keys(categories).map(async k=>{
      try{const res=await fetch('content/'+k+'/index.json',{cache:'no-store'});if(!res.ok)throw Error();const names=await res.json();
        if(!Array.isArray(names))throw Error();const records=await Promise.allSettled(names.filter(f=>typeof f==='string'&&/^[a-zA-Z0-9_-]{1,100}\.json$/.test(f)&&f!=='index.json').map(async f=>{
          const response=await fetch('content/'+k+'/'+f,{cache:'no-store'});if(!response.ok)throw Error();return normalize(await response.json(),k,f.slice(0,-5));
        }));return records.filter(x=>x.status==='fulfilled'&&x.value).map(x=>x.value);
      }catch{return [];}
    }));base=results.flat();status();render();
  }
  function render(){
    const previous=$('yearFilter').value;
    const years=[...new Set([currentYear,...combined().map(e=>Number(e.date?.slice(0,4))).filter(n=>n>0)])].sort((a,b)=>b-a);
    $('yearFilter').replaceChildren(new Option('All time','all'),...years.map(y=>new Option(String(y),String(y))));
    $('yearFilter').value=years.includes(Number(previous))?previous:'all';
    const media=Object.fromEntries(keys.map(k=>[k,collection(k)]));
    AnthologyRoom.render(media);paintQueues();paintTravel();
    $('totalCount').textContent=filtered().length+' logged';
    $('roomState').textContent=demo?'FILLED ROOM PREVIEW':'YOUR COLLECTION';
    $('demoToggle').textContent=demo?'Return to my room':'Filled room preview';$('demoToggle').setAttribute('aria-pressed',String(demo));$('roomPreview').textContent=demo?'My room':'Preview';$('roomPreview').setAttribute('aria-pressed',String(demo&&!packed));$('packedPreview').textContent=demo&&packed?'Packed ✓':'Max preview';$('packedPreview').setAttribute('aria-pressed',String(demo&&packed));$('roomLog').disabled=demo;
    $('newEntry').disabled=demo;
    const nav=$('mediaNav');nav.replaceChildren();
    keys.forEach(k=>{
      const b=document.createElement('button');b.className='media-card';b.dataset.media=k;
      const symbol=document.createElement('span');symbol.className='category-symbol';symbol.textContent=categories[k].icon;
      const label=document.createElement('span');const strong=document.createElement('strong');strong.textContent=categories[k].label;
      const small=document.createElement('small');small.textContent=media[k].length+' logged';label.append(strong,small);
      const arrow=document.createElement('span');arrow.className='arrow';arrow.textContent='›';b.append(symbol,label,arrow);nav.append(b);
    });
    if(screenCategory){const items=media[screenCategory];AnthologyRoom.screen(screenCategory,items[selectedCategory===screenCategory?selectedIndex:0],items.length);}
    if($('collectionDialog').open)renderCollection();
    if(monitorMode)renderMonitor();if(objectMode)renderObject();
  }
  function selectObject(category,id){
    if((category==='movies'||category==='games')&&window.AnthologyRoom.zoomMonitor){
      if(objectMode)exitObject();selectedCategory=category;monitorMode=category;const items=collection(category);
      selectedIndex=Math.max(0,items.findIndex(e=>e.id===id));if(category==='games')gameView=id?'detail':'home';else filmView=id?'detail':'films';screenCategory=category;
      renderMonitor();window.AnthologyRoom.zoomMonitor(category,items[selectedIndex],items.length);return;
    }
    if(monitorMode)exitMonitor();
    if((category==='books'||category==='music')&&window.AnthologyRoom.zoomObject){
      selectedCategory=category;objectMode=category;const items=collection(category);
      selectedIndex=Math.max(0,items.findIndex(e=>e.id===id));renderObject();
      AnthologyRoom.zoomObject(category,items[selectedIndex]);return;
    }
    if(objectMode)exitObject();
    if(window.AnthologyRoom.focus)window.AnthologyRoom.focus(category,id,()=>openCollection(category,id));else openCollection(category,id);
  }
  function exitObject(){objectMode=null;$('objectInterface').hidden=true;AnthologyRoom.home?.();}
  function renderObject(){
    const category=objectMode;if(!category)return;
    const root=$('objectInterface'),items=collection(category);selectedIndex=Math.max(0,Math.min(selectedIndex,items.length-1));
    const entry=items[selectedIndex],music=category==='music';root.dataset.media=category;root.replaceChildren();
    const left=el('div','object-left'),right=el('div','object-right');
    if(music){
      const disc=el('div','open-disc');disc.style.setProperty('--disc-color',safeColor(entry?.color));const label=el('span','disc-label',entry?.title||'CD COLLECTION');disc.append(label);left.append(disc);
      left.append(el('p','object-subtitle',entry?.creator||'The album collection'));
    }else{
      left.append(el('p','object-kicker','ANTHOLOGY · BOOKS'),el('h2','object-title',entry?.title||'Your bookshelf'));
      left.append(el('p','object-subtitle',[entry?.creator,entry?.year].filter(Boolean).join(' · ')||'A place for your reading memories.'));
      if(entry?.cover&&safeCover(entry.cover)){const im=el('img','object-book-cover');im.alt='';im.src=safeCover(entry.cover);left.append(im);}
      else left.append(el('div','object-rule'));
    }
    const back=el('button','object-back','← Back to room');back.onclick=exitObject;right.append(back);
    if(entry){
      right.append(el('p','object-kicker',entry.date?'LOGGED '+entry.date:'YOUR REVIEW'),el('h3','object-review-title',music?entry.title:'My review'));
      right.append(el('div','object-rating',entry.rating==null?'Not rated':'★'.repeat(Math.round(entry.rating))+'☆'.repeat(5-Math.round(entry.rating))+' '+entry.rating+'/5'));
      if(entry.notes)right.append(el('p','object-notes',entry.notes));else right.append(el('p','object-notes','No notes yet.'));
      const controls=el('div','object-pager');const prev=el('button','','‹ Prev'),next=el('button','','Next ›');
      prev.disabled=items.length<2;next.disabled=items.length<2;
      function go(d){selectedIndex=(selectedIndex+d+items.length)%items.length;renderObject();AnthologyRoom.select?.(category,items[selectedIndex]);}
      prev.onclick=()=>go(-1);next.onclick=()=>go(1);controls.append(prev,el('span','',(selectedIndex+1)+' / '+items.length),next);right.append(controls);
      if(!demo){const edit=el('button','object-edit','Edit / rate');edit.onclick=()=>openEntry(category,entry);right.append(edit);}
    }else{right.append(el('h3','object-review-title','Nothing logged yet'),el('p','object-notes',categories[category].empty));}
    if(!demo){const add=el('button','object-add',music?'＋ Log an album':'＋ Log a book');add.onclick=()=>openEntry(category);right.append(add);}
    root.append(left,right);
  }
  function exitMonitor(){
    monitorMode=null;gameView='home';filmView='films';$('monitorInterface').hidden=true;
    AnthologyRoom.home?.();
  }
  // A console-inspired home screen: each logged game behaves like an app tile.
  function renderGameDashboard(items,root){
    const entry=items[selectedIndex];root.dataset.gameView=gameView;const header=el('div','game-dashboard-head');
    const nav=el('div','game-dashboard-nav');const logo=el('span','console-mark','×');logo.setAttribute('aria-hidden','true');const home=el('button','dashboard-tab'+(gameView==='home'?' current':''),'Home');home.onclick=()=>{gameView='home';renderMonitor();};const library=el('button','dashboard-tab'+(gameView==='library'?' current':''),'My games');library.onclick=()=>{gameView='library';renderMonitor();};nav.append(logo,home,library);
    const back=el('button','monitor-back','← Room');back.onclick=exitMonitor;header.append(nav,back);root.append(header);
    if(gameView==='detail'&&entry){
      const panel=el('div','game-review');const art=el('div','game-review-art');art.style.background=safeColor(entry.color);const cover=safeCover(entry.cover);if(cover){const im=el('img');im.alt='';im.src=cover;art.append(im);}else art.append(el('span','game-review-initial',entry.title.slice(0,1).toUpperCase()));
      const info=el('div','game-review-details');const label=el('p','game-kicker','MY GAME LIBRARY');const title=el('h2','',entry.title);const meta=el('p','',[entry.creator,entry.year].filter(Boolean).join(' · ')||'Game');const stars=el('p','game-stars',entry.rating==null?'Unrated':'★'.repeat(Math.round(entry.rating))+' '+entry.rating+'/5');info.append(label,title,meta,stars,el('p','game-review-notes',entry.notes||'No notes yet.'));
      const controls=el('div','game-review-actions');const backHome=el('button','dashboard-tab','‹ All games');backHome.onclick=()=>{gameView='home';renderMonitor();};controls.append(backHome);if(!demo){const edit=el('button','dashboard-green','Edit / rate');edit.onclick=()=>openEntry('games',entry);controls.append(edit);}info.append(controls);panel.append(art,info);root.append(panel);return;
    }
    const body=el('div','game-dashboard-body'),utility=el('div','game-dashboard-utility');const profile=el('div','game-profile');profile.append(el('span','game-profile-icon','◈'),el('strong','','Anthology'),el('small','',items.length+' '+(items.length===1?'game':'games')+' logged'));utility.append(profile);
    if(!demo){const add=el('button','dashboard-green game-add-tile');add.append(el('span','','＋'),el('strong','','Log a game'));add.onclick=()=>openEntry('games');utility.append(add);}else utility.append(el('div','game-preview-tile','PREVIEW'));
    body.append(utility);const grid=el('div','game-dashboard-grid'+(gameView==='library'?' all-games':''));grid.setAttribute('aria-label','Logged games');
    const makeTile=(e,i)=>{const tile=el('button','game-application'+(i===0&&gameView==='home'?' featured':''));tile.style.setProperty('--tile-color',safeColor(e.color));tile.setAttribute('aria-label','Open '+e.title);const pic=safeCover(e.cover);if(pic){const img=el('img','game-tile-art');img.alt='';img.src=pic;img.onerror=()=>img.remove();tile.append(img);}else tile.append(el('span','game-tile-initial',e.title.slice(0,1).toUpperCase()));const caption=el('span','game-tile-caption');caption.append(el('strong','',e.title),el('small','',e.rating==null?'Not rated':e.rating+'/5 ★'));tile.append(caption);tile.onclick=()=>{selectedIndex=i;gameView='detail';renderMonitor();updateScreen();};return tile;};
    items.forEach((e,i)=>grid.append(makeTile(e,i)));
    if(!items.length){const empty=el('div','game-empty-feature');empty.append(el('span','game-empty-symbol','▣'),el('strong','','Your game library'),el('small','','Log a game to add your first tile.'));grid.append(empty);}
    if(!demo){const add=el('button','game-application add-app-tile');add.append(el('span','game-tile-initial','＋'),el('span','game-tile-caption','Add game'));add.onclick=()=>openEntry('games');grid.append(add);}body.append(grid);root.append(body);
  }
  // Film diary inspired by the portrait Letterboxd browsing experience.
  function renderFilmDashboard(items,root){
    root.dataset.filmView=filmView;const entry=items[selectedIndex];const header=el('div','film-dashboard-header');const name=el('div','film-brand');const dots=el('span','film-dots');for(let i=0;i<3;i++)dots.append(el('i'));name.append(dots,el('strong','','Anthology'));const back=el('button','film-room-back','← Room');back.onclick=exitMonitor;header.append(name,back);root.append(header);
    const tabs=el('nav','film-tabs');for(const [key,title] of [['films','Films / TV'],['reviews','Reviews'],['watchlist','Watchlist'],['diary','Diary']]){const b=el('button',filmView===key?'current':'',title);b.onclick=()=>{filmView=key;renderMonitor();};tabs.append(b);}root.append(tabs);
    const content=el('div','film-dashboard-body');root.append(content);const recent=[...items].sort((a,b)=>(b.date||'').localeCompare(a.date||'')||a.title.localeCompare(b.title));
    function selectFilm(e){selectedIndex=items.findIndex(x=>x.id===e.id);filmView='detail';renderMonitor();updateScreen();}
    function stars(e){return e.rating==null?'Not rated':'★'.repeat(Math.round(e.rating))+(e.rating%1?' · '+e.rating:'');}
    function poster(e){const p=el('div','film-poster');p.style.setProperty('--film-color',safeColor(e.color));const fallback=el('span','film-poster-title',e.title);p.append(fallback);const pic=safeCover(e.cover);if(pic){const im=el('img');im.alt='';im.src=pic;im.onerror=()=>im.remove();p.append(im);}return p;}
    function tile(e){const t=el('button','film-poster-tile');t.setAttribute('aria-label','Open '+e.title);t.append(poster(e),el('span','film-tile-name',e.title),el('small','film-stars',stars(e)));t.onclick=()=>selectFilm(e);return t;}
    function gridSection(title,entries,all=false){const section=el('section','film-section'),h=el('div','film-section-heading');h.append(el('h3','',title));if(!all&&entries.length>3){const view=el('button','film-text-link','See all ›');view.onclick=()=>{filmView='library';renderMonitor();};h.append(view);}section.append(h);const grid=el('div','film-poster-grid');for(const e of (all?entries:entries.slice(0,3)))grid.append(tile(e));if(!entries.length)grid.append(el('p','film-empty','Nothing logged yet.'));section.append(grid);content.append(section);}
    if(filmView==='detail'&&entry){const detail=el('section','film-review-panel');const topline=el('div','film-section-heading');const b=el('button','film-text-link','‹ Back to films');b.onclick=()=>{filmView='films';renderMonitor();};topline.append(b);detail.append(topline);const main=el('div','film-review-top');const info=el('div','film-review-info');info.append(el('h2','',entry.title),el('p','',[entry.creator,entry.year].filter(Boolean).join(' · ')||'Film / TV'),el('p','film-stars',stars(entry)),el('p','film-muted',entry.date?'Watched '+entry.date:'Not dated'));main.append(poster(entry),info);detail.append(main,el('h3','','My review'),el('p','film-review-notes',entry.notes||'No review yet.'));if(!demo){const edit=el('button','film-add','Edit / rate');edit.onclick=()=>openEntry('movies',entry);detail.append(edit);}content.append(detail);}
    else if(filmView==='reviews'||filmView==='diary'){
      const list=el('div','film-diary-list');content.append(el('h3','film-list-heading',filmView==='reviews'?'Your reviews':'Your diary'));const entries=filmView==='reviews'?recent.filter(e=>e.notes||e.rating!=null):recent;for(const e of entries){const row=el('button','film-diary-row');const info=el('div','');info.append(el('strong','',e.title),el('small','film-muted',filmView==='diary'?(e.date||'Undated'):[e.creator,e.year].filter(Boolean).join(' · ')),el('span','film-stars',stars(e)));if(filmView==='reviews'&&e.notes)info.append(el('p','film-line-notes',e.notes));row.append(poster(e),info);row.onclick=()=>selectFilm(e);list.append(row);}if(!entries.length)list.append(el('p','film-empty','Nothing here yet.'));content.append(list);
    }else if(filmView==='watchlist'){
      const rows=queueRows('movies');content.append(el('h3','film-list-heading','Your watchlist'));if(!demo){const form=el('form','film-watch-form'),input=el('input');input.placeholder='Add something to watch';input.maxLength=160;input.required=true;const add=el('button','film-add','＋');add.type='submit';form.append(input,add);form.onsubmit=async ev=>{ev.preventDefault();const title=clean(input.value);if(!title||rows.some(q=>q.title.toLowerCase()===title.toLowerCase()))return;if(await saveQueue([...planned,{id:'q-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),category:'movies',title}]))renderMonitor();};content.append(form);}for(const q of rows){const row=el('div','film-watch-row');row.append(el('span','',q.title));if(!demo){const log=el('button','film-text-link','Log');log.onclick=()=>{queuedLog=q;openEntry('movies');$('entryForm').elements.title.value=q.title;};const rm=el('button','film-text-link','×');rm.setAttribute('aria-label','Remove '+q.title);rm.onclick=async()=>{if(await saveQueue(planned.filter(r=>r.id!==q.id)))renderMonitor();};row.append(log,rm);}content.append(row);}if(!rows.length)content.append(el('p','film-empty','Your watchlist is empty.'));
    }else if(filmView==='library')gridSection('All films / TV',recent,true);
    else{const stat=el('div','film-stat-strip');stat.append(el('strong','',items.length+' logged'),el('span','',($('yearFilter').value==='all'?'All time':$('yearFilter').value)));content.append(stat);gridSection('Recently logged',recent);const rated=recent.filter(e=>e.rating!=null).sort((a,b)=>b.rating-a.rating);if(rated.length)gridSection('Highest rated',rated);if(recent.length>3)gridSection('All films / TV',recent,true);}
    const footer=el('div','film-bottom-nav');for(const [symbol,title,action,active] of [['▤','Films',()=>{filmView='films';renderMonitor();},filmView==='films'],['◉','All films',()=>{filmView='library';renderMonitor();},filmView==='library'],['＋','Log',()=>openEntry('movies'),false],['▣','Diary',()=>{filmView='diary';renderMonitor();},filmView==='diary']]){const b=el('button',active?'current':'');b.setAttribute('aria-label',title);b.append(el('span','',symbol),el('small','',title));b.onclick=action;if(title==='Log'&&demo)b.disabled=true;footer.append(b);}root.append(footer);
  }
  function renderMonitor(){
    const category=monitorMode;if(!category)return;
    const items=collection(category),meta=categories[category];
    selectedIndex=Math.max(0,Math.min(selectedIndex,items.length-1));
    const entry=items[selectedIndex], root=$('monitorInterface');root.dataset.media=category;root.replaceChildren();if(category==='games'){delete root.dataset.filmView;renderGameDashboard(items,root);return;}delete root.dataset.gameView;if(category==='movies'){renderFilmDashboard(items,root);return;}
    const head=el('div','monitor-head');const brand=el('span','monitor-brand',category==='games'?'GAME LIBRARY':'FILM / TV');
    const back=el('button','monitor-back','← Back to room');back.onclick=exitMonitor;head.append(brand,back);root.append(head);
    const count=el('div','monitor-count',items.length+' logged · '+($('yearFilter').value==='all'?'All time':$('yearFilter').value));root.append(count);
    const content=el('div','monitor-content');
    if(entry&&category==='games'){
      const details=el('div','monitor-game-detail');const art=el('div','monitor-cover',entry.title);art.style.background=safeColor(entry.color);
      if(safeCover(entry.cover)){const pic=el('img');pic.alt='';pic.src=safeCover(entry.cover);art.replaceChildren(pic);}
      const info=el('div','monitor-detail-text');info.append(el('h2','',entry.title),el('p','',[entry.creator,entry.year].filter(Boolean).join(' · ')||'Game'),el('p','monitor-stars',entry.rating==null?'Unrated':('★'.repeat(Math.round(entry.rating))+' '+entry.rating+'/5')));
      if(entry.notes)info.append(el('p','monitor-notes',entry.notes));
      if(!demo){const edit=el('button','monitor-action','Edit / rate');edit.onclick=()=>openEntry(category,entry);info.append(edit);}
      details.append(art,info);content.append(details);
    }
    const list=el('div','monitor-list');
    if(!items.length)list.append(el('p','monitor-empty',meta.empty));
    items.forEach((e,i)=>{
      const row=el('button','monitor-row');row.setAttribute('aria-current',String(i===selectedIndex));const stripe=el('span','monitor-stripe');stripe.style.background=safeColor(e.color);
      const text=el('span','monitor-row-title',e.title);const rating=el('span','monitor-row-rating',e.rating==null?'—':e.rating+' ★');row.append(stripe,text,rating);
      row.onclick=()=>{selectedIndex=i;renderMonitor();updateScreen();};list.append(row);
    });content.append(list);
    if(category==='movies'&&entry){const details=el('div','monitor-film-detail');details.append(el('strong','',entry.title),el('p','',[entry.creator,entry.year].filter(Boolean).join(' · ')||'Film / TV'),el('span','monitor-stars',entry.rating==null?'Unrated':entry.rating+'/5 ★'));if(entry.notes)details.append(el('p','monitor-notes',entry.notes));if(!demo){const edit=el('button','monitor-action','Edit / rate');edit.onclick=()=>openEntry(category,entry);details.append(edit);}content.append(details);}
    root.append(content);
    if(!demo){const add=el('button','monitor-add','＋ Log '+(category==='games'?'a game':'film / TV'));add.onclick=()=>openEntry(category);root.append(add);}
  }
  function openCollection(category,id){
    if(!categories[category])return;
    selectedCategory=category;const items=collection(category);
    selectedIndex=Math.max(0,items.findIndex(e=>e.id===id));
    if(category==='movies'||category==='games'){screenCategory=category;AnthologyRoom.screen(category,items[selectedIndex],items.length);}
    renderCollection();if(!$('collectionDialog').open)$('collectionDialog').showModal();
  }
  function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
  function renderCollection(direction){
    const k=selectedCategory,meta=categories[k],items=collection(k);
    selectedIndex=Math.max(0,Math.min(selectedIndex,items.length-1));
    $('collectionTitle').textContent=meta.label;$('collectionEyebrow').textContent=demo?'DEMO / SAMPLE ENTRIES':'THE COLLECTION';
    $('collectionCount').textContent=items.length+' '+(items.length===1?'entry':'entries');
    $('addCategory').disabled=demo;$('addCategory').textContent='＋ Log '+(k==='art'?'an artwork':k==='music'?'an album':'an entry');
    const body=$('collectionBody');body.replaceChildren();
    if(!items.length){const box=el('div','empty-state');box.append(el('strong','',meta.empty),el('p','','Add a title, date, and rating. The physical room will grow with each entry.'));body.append(box);return;}
    const entry=items[selectedIndex];
    if(direction)AnthologyRoom.select?.(k,entry);
    const preview=el('div','collection-preview'), wrap=el('div','cover-wrap'+(direction?' flip-'+direction:''));
    const cover=el('div','cover-art'+(k==='music'?' cd':''));cover.style.setProperty('--entry-color',safeColor(entry.color));
    const name=el('span','',entry.title);cover.append(name);
    if(safeCover(entry.cover)){const img=el('img');img.alt='';img.src=safeCover(entry.cover);img.addEventListener('load',()=>name.hidden=true);img.addEventListener('error',()=>img.remove());cover.append(img);}
    wrap.append(cover);preview.append(wrap);
    const detail=el('div','entry-detail');
    detail.append(el('span','badge',entry.date?'Logged '+entry.date:'Date not recorded'),el('h3','',entry.title),el('p','',[entry.creator,entry.year].filter(Boolean).join(' · ')||'Creator / year not set'));
    detail.append(el('div','rating-display',entry.rating==null?'Not rated':('★'.repeat(Math.round(entry.rating))+'☆'.repeat(5-Math.round(entry.rating))+' '+entry.rating+'/5')));
    if(entry.notes)detail.append(el('p','entry-notes',entry.notes));
    const pager=el('div','collection-pager'), prev=el('button','quiet','‹ Previous'),next=el('button','quiet','Next ›');
    prev.disabled=items.length<2;next.disabled=items.length<2;prev.onclick=()=>step(-1);next.onclick=()=>step(1);
    pager.append(prev,el('span','',(selectedIndex+1)+' / '+items.length),next);detail.append(pager);
    if(!demo){const edit=el('button','quiet','Edit / rate');edit.style.marginTop='10px';edit.onclick=()=>openEntry(k,entry);detail.append(edit);}
    preview.append(detail);body.append(preview);
    const list=el('div','entry-list');
    items.forEach((e,i)=>{const btn=el('button','');btn.setAttribute('aria-current',String(i===selectedIndex));btn.append(el('span','',e.title),el('span','',e.rating==null?'—':e.rating+' ★'));btn.onclick=()=>{selectedIndex=i;renderCollection(i%2?'next':'prev');updateScreen();};list.append(btn);});body.append(list);
  }
  function updateScreen(){if(selectedCategory==='movies'||selectedCategory==='games'){screenCategory=selectedCategory;const rows=collection(selectedCategory);AnthologyRoom.screen(screenCategory,rows[selectedIndex],rows.length);}}
  function step(amount){const len=collection(selectedCategory).length;if(len<2)return;selectedIndex=(selectedIndex+amount+len)%len;renderCollection(amount>0?'next':'prev');updateScreen();}
  function setRating(value){$('entryForm').elements.rating.value=value??'';$('ratingInput').querySelectorAll('[data-rating]').forEach(b=>{const active=Number(b.dataset.rating)<=Number(value||0);b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));});}
  for(let i=1;i<=5;i++){const b=el('button','','★');b.type='button';b.dataset.rating=i;b.setAttribute('aria-label',i+' stars');b.onclick=()=>setRating(i);$('ratingInput').append(b);}
  const unrate=el('button','clear-rating','Clear');unrate.type='button';unrate.onclick=()=>setRating(null);$('ratingInput').append(unrate);
  function openDeskNote(kind,category="books",title=""){
    if(kind==='log'&&demo)setPreview('real');
    const dialog=$(kind==='stats'?'statsDialog':'entryDialog');
    if(dialog.open)return;
    const display=()=>{const r=$('room').getBoundingClientRect();
      dialog.style.setProperty('--desk-center',(r.top+r.height/2)+'px');
      dialog.style.setProperty('--desk-height',Math.max(250,r.height-20)+'px');
      dialog.classList.add('desk-paper');
      if(kind==='stats')dialog.showModal();else {openEntry(category);if(title)$('entryForm').elements.title.value=title;}
    };
    if(AnthologyRoom.focusNote)AnthologyRoom.focusNote(kind,display);else display();
  }
  $('statsDialog').addEventListener('close',()=>{$('statsDialog').classList.remove('desk-paper');if(!$('statsDialog').dataset.browsing)AnthologyRoom.home?.();delete $('statsDialog').dataset.browsing;});
  $('entryDialog').addEventListener('close',()=>{$('entryDialog').classList.remove('desk-paper');queuedLog=null;});
  function openEntry(category='books',entry=null){
    if(demo)return;editing=entry;openedCollection=$('collectionDialog').open;if(openedCollection)$('collectionDialog').close();
    const f=$('entryForm');f.reset();f.elements.category.value=category;f.elements.category.disabled=!!entry;f.elements.title.value=entry?.title||'';
    f.elements.creator.value=entry?.creator||'';f.elements.year.value=entry?.year||'';f.elements.date.value=entry?.date||today();f.elements.cover.value=entry?.cover||'';f.elements.color.value=entry?.color||'#17616d';f.elements.notes.value=entry?.notes||'';setRating(entry?.rating);
    $('creatorLabel').textContent=categories[category].creator;$('entryTitle').textContent=entry?'Edit / rate entry':'Log an entry';$('formMessage').textContent=cloudMode?'Saves to your private GitHub collection, on every device.':serverMode?'Saves directly to your local content folder.':'Saves in this browser. Export for a backup.';
    $('entryDialog').showModal();f.elements.title.focus();
  }
  $('entryCategory').onchange=e=>$('creatorLabel').textContent=categories[e.target.value].creator;
  $('entryDialog').addEventListener('close',()=>{if(openedCollection&&!$('collectionDialog').open){renderCollection();$('collectionDialog').showModal();}openedCollection=false;editing=null;});
  $('cancelEntry').onclick=()=>$('entryDialog').close();
  $('entryForm').onsubmit=async (event)=>{
    event.preventDefault();const f=event.currentTarget, category=f.elements.category.value;
    const id=editing?.id||slug(f.elements.title.value)+'-'+Date.now().toString(36);
    const data=Object.fromEntries(new FormData(f));const record=normalize(data,category,id);if(!record)return;
    const button=f.querySelector('button[type=submit]');button.disabled=true;
    try{
      if(cloudMode){await cloudSave({entries:[record],queueRemove:queuedLog?[queuedLog.id]:[]});queuedLog=null;}
      else if(serverMode){
        const response=await fetch('api/entries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(record)});
        if(!response.ok)throw Error((await response.json().catch(()=>({}))).error||'Could not write the entry');
        const next=normalize(await response.json(),category,id);if(!next)throw Error('Unexpected server response');
        base=base.filter(e=>e.category!==category||e.id!==id);base.push(next);saved=saved.filter(e=>e.category!==category||e.id!==id);persist();
      }else{saved=saved.filter(e=>e.category!==category||e.id!==id);saved.push(record);if(!persist())throw Error('Browser storage is unavailable; export the collection before leaving.');}
      if(queuedLog){await saveQueue(planned.filter(r=>r.id!==queuedLog.id));queuedLog=null;}
      if($('yearFilter').value!=='all'&&!record.date.startsWith($('yearFilter').value))$('yearFilter').value='all';
      selectedCategory=category;selectedIndex=Math.max(0,collection(category).findIndex(e=>e.id===id));render();status(cloudMode?'SAVED TO PRIVATE GITHUB':serverMode?'SAVED TO CONTENT / '+category.toUpperCase():'SAVED IN THIS BROWSER');
      $('entryDialog').close();if(objectMode){objectMode=category;renderObject();AnthologyRoom.select?.(category,record);}else if(monitorMode){monitorMode=category;if(category==='games')gameView='detail';else filmView='detail';renderMonitor();updateScreen();}else if(!openedCollection&&!$('collectionDialog').open){if(['movies','games','music','books'].includes(category))selectObject(category,id);else openCollection(category,id);}
    }catch(e){$('formMessage').textContent=e.message;}finally{button.disabled=false;}
  };
  const activate=(target)=>{
    const object=target.closest('[data-action], [data-media]');if(!object)return;
    if(object.dataset.action==='lamp'){setLamp();return;}
    if(object.dataset.action==='photo'){openPhoto(Number(object.dataset.photo));return;}

    if(object.dataset.action==='queue'){openQueue(object.dataset.queue);return;}
    if(object.dataset.action==='stats'){window.Anthology.openStats();return;}
    if(object.dataset.action==='log'){window.Anthology.openLog();return;}
    selectObject(object.dataset.media,object.dataset.id);
  };
  $('room').addEventListener('click',e=>activate(e.target));
  $('room').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){if(e.target.closest('[role=button]')){e.preventDefault();activate(e.target);}}});
  $('mediaNav').addEventListener('click',e=>{if(e.target.closest('[data-media]')){$('statsDialog').dataset.browsing='true';$('statsDialog').close();activate(e.target);}});
  $('collectionDialog').addEventListener('close',()=>{if(!$('entryDialog').open)AnthologyRoom.home?.();});
  $('collectionDialog').addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1);}});
  $('yearFilter').onchange=()=>{selectedIndex=0;render();};
  $('newEntry').onclick=()=>openEntry();$('addCategory').onclick=()=>openEntry(selectedCategory);
  function setPreview(level){if(monitorMode)exitMonitor();if(objectMode)exitObject();demo=level!=='real';packed=level==='packed';AnthologyRoom.clearSelection?.();selectedIndex=0;screenCategory=null;AnthologyRoom.screen(null);$('yearFilter').value='all';render();status(demo?'PREVIEW ONLY • YOUR REAL COLLECTION IS UNCHANGED':undefined);}
  $('demoToggle').onclick=()=>setPreview(demo?'real':'normal');
  $('packedPreview').onclick=()=>setPreview(demo&&packed?'real':'packed');
  let lampOn=true;
  function setLamp(){lampOn=!lampOn;$('room').classList.toggle('is-dark',!lampOn);$('lampToggle').textContent=lampOn?'☀ Lights on':'☾ Lights off';$('lampToggle').setAttribute('aria-pressed',String(lampOn));}
  $('lampToggle').onclick=()=>AnthologyRoom.allLights?AnthologyRoom.allLights():setLamp();$('resetScreen').onclick=()=>{if(monitorMode)exitMonitor();screenCategory=null;AnthologyRoom.screen(null);document.querySelector('#main-screen').closest('[data-media]').dataset.media='games';document.querySelector('#main-screen').closest('[data-media]').setAttribute('aria-label','Open games');document.querySelector('#portrait-screen').closest('[data-media]').dataset.media='movies';document.querySelector('#portrait-screen').closest('[data-media]').setAttribute('aria-label','Open film and TV');};
  $('exportButton').onclick=()=>{
    const actualDemo=demo;demo=false;const entries=combined();demo=actualDemo;
    const blob=new Blob([JSON.stringify({format:'anthology-v2',entries,planned,travel:travelPins},null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='anthology-collection-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
  $('importButton').onclick=()=>$('importFile').click();
  $('importFile').onchange=async e=>{
    const file=e.target.files?.[0];if(!file)return;
    try{
      const data=JSON.parse(await file.text());const raw=Array.isArray(data)?data:data.entries;
      if(!Array.isArray(raw))throw Error('Choose an exported Anthology collection.');
      const rows=raw.map(r=>normalize(r,r.category,r.id)).filter(Boolean);if(rows.length!==raw.length)throw Error('Some entries have missing or invalid titles/categories.');
      if(cloudMode){await cloudSave({entries:rows,queueAdd:!Array.isArray(data)?normalizeQueue(data.planned):[],travelAdd:!Array.isArray(data)?normalizeTravel(data.travel):[]});demo=false;render();status('IMPORTED '+rows.length+' ENTRIES TO PRIVATE GITHUB');return;}
      for(const row of rows){
        if(serverMode){const res=await fetch('api/entries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(row)});if(!res.ok)throw Error('Could not finish importing. Previously imported entries were saved.');base=base.filter(x=>x.category!==row.category||x.id!==row.id);base.push(row);}
        else{saved=saved.filter(x=>x.category!==row.category||x.id!==row.id);saved.push(row);}
      }
      if(!serverMode&&!persist())throw Error('Browser storage unavailable.');if(!Array.isArray(data)&&Array.isArray(data.planned)){const next=new Map(planned.map(r=>[r.id,r]));normalizeQueue(data.planned).forEach(r=>next.set(r.id,r));if(!await saveQueue([...next.values()]))throw Error('Could not import planned lists.');}if(!Array.isArray(data)&&Array.isArray(data.travel))await saveTravel(normalizeTravel(data.travel),[]);demo=false;render();status('IMPORTED '+rows.length+' ENTRIES');
    }catch(err){status(err.message);}finally{e.target.value='';}
  };
  // Move existing controls to settings; keeping the main view almost entirely the room.
  $('yearMount').append(document.querySelector('.collection-summary'));
  $('backupMount').append($('importButton'),$('exportButton'),$('importFile'));
  $('roomSettings').onclick=()=>$('settingsDialog').showModal();
  $('roomStats').onclick=()=>window.Anthology.openStats();$('roomLog').onclick=()=>window.Anthology.openLog();$('roomPreview').onclick=()=>$('demoToggle').click();
  window.AnthologyTravel.init({pins:()=>travelPins,save:saveTravel,cloud:cloudMode,home:()=>AnthologyRoom.home?.()});
  window.Anthology.openTravel=()=>window.AnthologyTravel.open();
  const mapShortcut=el('button','quiet','Travel map');mapShortcut.onclick=()=>{$('settingsDialog').close();if(AnthologyRoom.focusTravel)AnthologyRoom.focusTravel();else window.Anthology.openTravel();};$('queueShortcuts').append(mapShortcut);
  let photoIndex=0,photoToken=0;
  function openPhoto(i){
    const count=window.AnthologyMemoryRefs.length;photoIndex=((i%count)+count)%count;
    renderPhoto();
    if(!$('photoDialog').open)$('photoDialog').showModal();
  }
  function renderPhoto(){
    const target=$('photoPreview'),token=++photoToken;
    const mode=document.body.classList.contains('mode-32')?'32':document.body.classList.contains('pixel-mode')?'16':'smooth';
    const ratio=window.AnthologyMemoryRatios[photoIndex];
    const canvas=document.createElement('canvas');canvas.width=mode==='16'?64:mode==='32'?144:480;canvas.height=Math.round(canvas.width*ratio);canvas.style.aspectRatio='auto';if(ratio>1){canvas.style.width='min(100%, 43vh)';canvas.style.margin='0 auto';}canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Personal memory '+(photoIndex+1));
    canvas.style.imageRendering=mode==='smooth'?'auto':'pixelated';
    window.AnthologyMemoryImage(photoIndex,img=>{const ctx=canvas.getContext('2d');window.AnthologyArtRasterize(ctx,img,canvas.width,canvas.height,mode,window.AnthologyMemoryCrop(img,ratio));if(token===photoToken)target.replaceChildren(canvas);},()=>{if(token===photoToken)target.replaceChildren(canvas);});
    $('photoCount').textContent=(photoIndex+1)+' / '+window.AnthologyMemoryRefs.length;
  }
  window.Anthology.refreshPhoto=()=>{if($('photoDialog').open)renderPhoto();};
  $('photoPrev').onclick=()=>openPhoto(photoIndex-1);$('photoNext').onclick=()=>openPhoto(photoIndex+1);
  $('photoDialog').addEventListener('close',()=>AnthologyRoom.home?.());
  $('entryDialog').addEventListener('close',()=>{if(!monitorMode&&!objectMode&&!$('collectionDialog').open)AnthologyRoom.home?.();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(monitorMode||objectMode)&&!$('entryDialog').open&&!$('settingsDialog').open){e.preventDefault();if(monitorMode)exitMonitor();else exitObject();}});
  $('currentYear').textContent=currentYear;load();
})();
