/* The room is live SVG geometry. No background image or hidden image-map hotspots.
   Each collection renders into its physical container. All dimensions use a 1600×900 scene. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const $ = id => document.getElementById(id);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  const cut = (v, n) => Array.from(String(v ?? '')).length > n ? Array.from(String(v)).slice(0,n-1).join('')+'…' : String(v ?? '');
  const color = (v, fallback = '#41666a') => /^#[0-9a-f]{6}$/i.test(v ?? '') ? v : fallback;
  const palette = ['#395e5a','#a66a3b','#354755','#aa8d42','#834f45','#67786a','#455374','#826148','#b79669'];
  const slot = (x,y,w,h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#0c1517" stroke="#715c49" stroke-width="1.2"/>`;
  const obj = (category, label, content) => `<g class="clickable-object" data-media="${category}" role="button" tabindex="0" aria-label="Open ${label}"><title>${label}</title>${content}</g>`;
  const tag = (x,y,text) => `<g class="object-label" transform="translate(${x} ${y})"><rect x="-7" y="-15" width="${text.length*8+17}" height="23" rx="5" fill="#011525" stroke="#d89652"/><text fill="#ffe8c5" font-size="12" font-family="system-ui" font-weight="700" letter-spacing="1">${text}</text></g>`;
  const screw = (x,y) => `<circle cx="${x}" cy="${y}" r="3" fill="#38302c"/><path d="M${x-1.5} ${y} h3" stroke="#837263" stroke-width=".7"/>`;
  const shelf = (x,y,w) => `<g filter="url(#shadow)"><path d="M${x} ${y} H${x+w} l16 -9 H${x+16}Z" fill="#68452f"/><rect x="${x}" y="${y}" width="${w}" height="25" rx="2" fill="url(#shelfWood)"/><path d="M${x} ${y+25}H${x+w}l-11 10H${x+12}Z" fill="#2b211e"/><path d="M${x+11} ${y+4}H${x+w-15}" stroke="#bd8862" stroke-opacity=".25"/><rect x="${x+8}" y="${y+4}" width="${w-16}" height="15" fill="url(#woodLines)" opacity=".35"/></g>`;
  const frame = (x,y,w,h,content) => `<g transform="translate(${x} ${y})" filter="url(#smallShadow)"><rect width="${w}" height="${h}" rx="2" fill="#2a2322"/><rect x="4" y="4" width="${w-8}" height="${h-8}" fill="#7b5136"/><rect x="9" y="9" width="${w-18}" height="${h-18}" fill="#dfbb91"/><svg x="17" y="17" width="${w-34}" height="${h-34}" viewBox="0 0 100 100" preserveAspectRatio="none">${content}</svg><path d="M3 3H${w-3}V${h-3}" stroke="#a17652" stroke-opacity=".5" fill="none"/></g>`;
  const keyRows = [
    [13, 25,28],[13, 19,30],[12, 27,30],[11, 33,31],[8,48,35]
  ];
  function keyboard() {
    let keys = '';
    keyRows.forEach(([count,offset,gap],r) => {
      for(let i=0;i<count;i++){
        const x=offset+i*gap, y=13+r*18;
        const width=r===4&&i===3?gap*2.55:gap-4;
        if(r===4&&i===4)continue;
        const fill=r===4&&i===3?'#d39538':r===0&&i===0?'#82a69b':r===2&&i===count-1?'#c46439':(i+r)%7===0?'#a7a39b':'#e6d1ae';
        keys += `<rect x="${x}" y="${y+3}" width="${width}" height="14" rx="2" fill="#5c5045"/><rect x="${x}" y="${y}" width="${width}" height="13" rx="2" fill="${fill}" stroke="#fff3d6" stroke-opacity=".32"/><path d="M${x+4} ${y+4}h4" stroke="#413c39" stroke-width=".75"/>`;
      }
    });
    return `<g transform="translate(531 758) skewX(-14)" filter="url(#smallShadow)"><rect width="419" height="114" y="8" rx="12" fill="#50433a"/><rect width="419" height="111" rx="12" fill="url(#keyBase)" stroke="#f8dca8" stroke-width="2"/>${keys}</g>`;
  }
  let rackSlots = '';
  for(let i=0;i<15;i++){ rackSlots += slot(298,422+i*15,57,12)+slot(382,422+i*15,57,12); }
  let vent = '';
  for(let i=0;i<10;i++) vent += `<ellipse cx="${1360+i*10}" cy="${565-i*.65}" rx="3" ry="2" fill="#070c0c"/>`;
  const landscape = `<rect width="100" height="100" fill="#b68161"/><circle cx="76" cy="29" r="15" fill="#cc612b"/><path d="M0 58Q25 22 64 60T100 58V100H0Z" fill="#315962"/><path d="M0 72Q44 46 70 75T100 69V100H0Z" fill="#172e36"/><path d="M0 92Q50 63 100 92V100H0Z" fill="#112831"/>`;
  const arch = `<rect width="100" height="100" fill="#37534d"/><path d="M31 91V39a24 24 0 1 1 48 0v52Z" fill="#d9ab78"/><path d="M49 85V57a6 6 0 0 1 12 0v28" fill="#31504b"/><path d="M0 89Q49 60 100 90v10H0Z" fill="#1e3836"/>`;
  const abstract = `<rect width="100" height="100" fill="#243f49"/><path d="M0 70L100 39V100H0Z" fill="#a14e32"/><path d="M0 86L100 60V100H0Z" fill="#d79950"/><circle cx="65" cy="24" r="9" fill="#e2c294"/>`;
  // Three hand-drawn personal-photo interpretations: only simplified vector shapes,
  // no original source photo, facial detail, metadata, or identifying text is stored.
  // Hand-built, shaded 16-bit memories. Composition and clothing are drawn
  // from the user's references but these are not copies of private photo bytes.
  function shade(hex,f){
    return '#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*f))).toString(16).padStart(2,'0')).join('');
  }
  const portraitPerson=(x,y,scale,coat,hair,skin,style='')=>{
    const shadow=shade(skin,.77),lit=shade(skin,1.11),coatDark=shade(coat,.72),coatLight=shade(coat,1.18),hairLight=shade(hair,1.43);
    const hood=style.includes('hood'),cap=style.includes('cap'),curly=style.includes('curly'),glasses=style.includes('glasses'),beard=style.includes('beard'),stripe=style.includes('stripe');
    const hairShape=curly?`<path d="M-11 1Q-19-7-14-17Q-18-25-8-25Q-3-30 3-25Q14-27 15-18Q20-10 14 2L11 11H-13Z" fill="${hair}"/>
      ${Array.from({length:11},(_,i)=>{const a=i*2.4;return `<circle cx="${(Math.cos(a)*11).toFixed(1)}" cy="${(-12+Math.sin(a)*12).toFixed(1)}" r="${3+i%3}" fill="${i%3?hair:hairLight}" opacity=".85"/>`;}).join('')}`:`<path d="M-11 2Q-14-8-13-14Q-12-24-2-24Q9-25 13-15Q15-10 10-3L7 4-10 5Z" fill="${hair}"/>`;
    return `<g transform="translate(${x} ${y}) scale(${scale})">
      <path d="M-21 49L-19 22Q-18 10-11 7L-6 3H6L13 7Q22 10 22 23L24 49Z" fill="${coatDark}"/>
      <path d="M-20 39L-17 18Q-13 11-8 10L-5 7H5L9 10Q15 11 17 18L19 49H-17Z" fill="${coat}"/>
      <path d="M-16 15l-2 16 4 13M13 14l5 12-2 17" fill="none" stroke="${coatLight}" stroke-width="1.2" opacity=".7"/>
      ${stripe?Array.from({length:8},(_,i)=>`<path d="M-17 ${15+i*4}Q0 ${13+i*4} 18 ${16+i*4}" fill="none" stroke="#c2b3a2" stroke-width="1.6"/>`).join(''):''}
      <path d="M-5 -1L-5 8Q0 13 6 7L5-3Z" fill="${shadow}"/><path d="M-4 3v4Q0 10 4 7V2Z" fill="${skin}"/>
      <path d="M-9 8l5 4h8l5-4" fill="none" stroke="${coatLight}" stroke-width="1.4"/>
      ${hood?`<path d="M-13 6Q-21-1-16-17Q-13-28 0-27Q13-28 16-17Q21-1 12 8L6 11 10-2Q13-17 1-20Q-12-18-11-3L-6 10Z" fill="${coatDark}"/><path d="M-14-13Q-12-25 0-25Q13-24 15-13" stroke="${coatLight}" stroke-width="1.2" fill="none"/>`:hairShape}
      <path d="M-9-14Q-7-21 1-21Q9-20 10-12L10-5Q9 1 4 5Q0 8-5 5Q-10 1-11-6Z" fill="${shadow}"/>
      <path d="M-8-15Q-5-20 1-20Q8-18 8-12L8-5Q7 0 3 4Q-1 6-5 3Q-8 0-9-6Z" fill="${skin}"/>
      <path d="M-7-13Q-4-18 1-18L5-15-1-14Z" fill="${lit}"/>
      <path d="M-9-7Q-13-10-12-4Q-11 0-9-1M9-7Q12-9 12-4Q11 0 9-1" fill="${shadow}"/>
      ${cap?`<path d="M-12-12Q-14-26-1-27Q13-27 14-14L18-10Q8-7-13-10Z" fill="#22292b"/><path d="M-12-15q10-4 25 0" stroke="#414647" stroke-width="2" fill="none"/><path d="M-7-20l13-1M-5-22l9-1" stroke="#b8a354" stroke-width="1.3"/>`:`<path d="M-10-13Q-12-22-3-25Q8-26 12-15L9-12 4-17 1-15-4-18-8-13Z" fill="${hair}"/><path d="M-8-20q6-6 13 0M-2-23l6 4" stroke="${hairLight}" stroke-width="1" fill="none"/>`}
      <path d="M-6-9h2m7 0h2" stroke="#66534a" stroke-width=".85" stroke-linecap="round"/>
      <path d="M-2.8-2q2.8 1.5 5.6 0" stroke="#986d60" stroke-width=".65" stroke-linecap="round" fill="none"/>
      ${glasses?`<g fill="#8da4a8" fill-opacity=".08" stroke="#444843" stroke-width=".75"><rect x="-9" y="-10.4" width="8" height="5.5" rx="1.4"/><rect x="1" y="-10.4" width="8" height="5.5" rx="1.4"/><path d="M-1-9h2"/></g>`:''}
      <path d="M0 13l0 33" stroke="${coatDark}" stroke-width=".9" opacity=".9"/>
    </g>`;
  };
  const beachMemory=`<defs><linearGradient id="sunset" x2="0" y2="1"><stop stop-color="#f1d8a6"/><stop offset=".6" stop-color="#edb173"/><stop offset="1" stop-color="#d4805b"/></linearGradient><linearGradient id="beachsea" x2=".2" y2="1"><stop stop-color="#d4b695"/><stop offset="1" stop-color="#526e76"/></linearGradient></defs>
    <rect width="100" height="100" fill="url(#sunset)"/><path d="M0 9Q11 6 24 12T47 9Q33 16 0 15Z M45 18q13-6 31-4t24 3v5q-28-2-55 1Z M0 23q11-2 20 2l11-3 6 4L0 29Z" fill="#b7aaa0" opacity=".63"/><circle cx="34" cy="20" r="6.5" fill="#fff0ac"/><path d="M0 25l5-1 5 2 4-3 7 2 7-2 12 2 8-3 8 2 20-7 12 1 12-3v14H0Z" fill="#536257"/>
    <path d="M0 32L100 22V100H0Z" fill="url(#beachsea)"/><path d="M0 37L19 34Q32 43 18 55Q11 67 47 81L72 100H0Z" fill="#d3c6b4"/><path d="M0 43Q32 34 22 51Q10 62 40 76" stroke="#eee0c3" stroke-width="1.1" fill="none"/>
    ${Array.from({length:34},(_,i)=>{let y=33+i*1.55,x=(i*17)%42+27;return `<path d="M${x} ${y}h${22+i%13}" stroke="${i%3?'#819797':'#e3c4a0'}" stroke-opacity=".65" stroke-width=".34"/>`;}).join('')}
    <path d="M30 31l8 33 15 13-20-1-10-13z" fill="#e5b77f" opacity=".32"/>
    ${portraitPerson(36,65,1.29,'#242d2e','#725748','#d5ab94','cap glasses')}
    ${portraitPerson(68,73,1.21,'#c38baa','#a66c4b','#e6b59b','curly')}`;
  const cliffsMemory=`<defs><linearGradient id="cliffSky" x2="0" y2="1"><stop stop-color="#c8d3d4"/><stop offset=".5" stop-color="#9badb4"/><stop offset="1" stop-color="#a9b6b9"/></linearGradient></defs><rect width="100" height="100" fill="url(#cliffSky)"/>
    <path d="M0 4Q21 0 41 6T77 9L100 5V16Q80 13 48 18L0 14ZM0 30q31-9 54-4t46 1v8H0Z" fill="#a1b1b7" opacity=".65"/>
    <path d="M0 47l18-4 13 1 10-2 10 3 13 1 6 4 12 2 10 1 8 4v18H0Z" fill="#687e72"/>
    <path d="M0 49l18-4 7 3 4 25 18 4 5-31 12 3 7 22 11 5 4-22 14 6V100H0Z" fill="#697578"/>
    ${Array.from({length:15},(_,i)=>`<path d="M${i*6-5} 51l${i%3-2} 14 3 17" stroke="#44555a" stroke-opacity=".50" fill="none" stroke-width=".8"/>`).join('')}
    <path d="M68 75Q81 73 100 63V100H0V91Z" fill="#92aeb5"/>${Array.from({length:8},(_,i)=>`<path d="M${65+i%3*5} ${74+i*3}q13-5 37-8" stroke="#e0e2d9" stroke-width="1.2" opacity=".7" fill="none"/>`).join('')}
    <path d="M0 74l30 3 12-3 42 7 16 1v18H0Z" fill="#514f45"/>${Array.from({length:25},(_,i)=>`<ellipse cx="${i*13%100}" cy="${76+i*7%24}" rx="${1+i%3}" ry=".6" fill="#b3b4a0" opacity=".35"/>`).join('')}
    ${portraitPerson(18,72,.78,'#c5a337','#24282b','#d9b39c','hood glasses')}
    ${portraitPerson(36,70,.84,'#263036','#2d292e','#cfaa94','hood')}
    ${portraitPerson(58,67,.91,'#bc4735','#48362f','#dcb099','hood glasses')}
    ${portraitPerson(80,73,.85,'#293639','#77675d','#c89479','hood glasses beard')}`;
  const friendsMemory=`<rect width="100" height="100" fill="#65434b"/><path d="M0 0H100L81 31H17Z" fill="#554c82"/>
    ${Array.from({length:13},(_,i)=>`<path d="M${i*8-10} 0L${27+i*4} 32" stroke="#9a83a4" stroke-opacity=".5" stroke-width=".8"/>`).join('')}
    <path d="M0 19h100M0 29Q36 21 72 28T100 26" stroke="#c6a78d" fill="none" stroke-width=".6"/>
    ${Array.from({length:13},(_,i)=>`<path d="M${i*8} ${18+i%2*5}h7l-3.5 9Z" fill="${['#d7b698','#ad5855','#676b99','#dfd4b8'][i%4]}"/>`).join('')}
    <g fill="#d9a15f"><rect x="3" y="28" width="9" height="12" rx="2"/><rect x="88" y="29" width="9" height="13" rx="2"/><rect x="16" y="37" width="7" height="8" rx="2"/></g><path d="M5 41l5-1v4m81-1h3v4" stroke="#cf9758" fill="none"/>
    <circle cx="54" cy="23" r="7.5" fill="#a9a2b9"/>${Array.from({length:7},(_,i)=>`<path d="M${47+i*2} 18v10M48 ${17+i*1.8}h12" stroke="#695e7c" stroke-width=".4"/>`).join('')}
    ${portraitPerson(38,53,.65,'#29303c','#302631','#d0a18c','glasses')}
    ${portraitPerson(57,49,.62,'#5b4b51','#77553e','#d6a48d','')}
    ${portraitPerson(74,47,.65,'#6e7060','#44382f','#cf9c83','stripe')}
    ${portraitPerson(52,66,.66,'#69685d','#27282e','#c79b7e','')}
    ${portraitPerson(16,70,.79,'#524b43','#ae7c57','#d9ab91','curly stripe')}
    ${portraitPerson(32,76,.71,'#596b60','#987f65','#dfb59e','')}
    ${portraitPerson(46,82,.73,'#397758','#72513e','#d4a588','cap')}
    ${portraitPerson(68,80,.70,'#4f5649','#77766b','#c49176','beard')}
    ${portraitPerson(87,65,.73,'#233747','#4f3e32','#d3a68d','glasses')}`;
  window.AnthologyWallArt=[beachMemory,cliffsMemory,friendsMemory];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" aria-label="Anthology desk with bookshelves, CD tower, dual arm-mounted displays, DVD player, Xbox, and artwork">
    <defs>
      <linearGradient id="wall" x1="0" x2="1" y1=".25" y2="1"><stop stop-color="#ad795d"/><stop offset=".52" stop-color="#d1a383"/><stop offset="1" stop-color="#93644f"/></linearGradient>
      <radialGradient id="lampHalo"><stop stop-color="#ffc16f" stop-opacity=".93"/><stop offset=".48" stop-color="#eda362" stop-opacity=".34"/><stop offset="1" stop-color="#eaae6d" stop-opacity="0"/></radialGradient>
      <radialGradient id="vignette"><stop offset=".5" stop-color="#392a21" stop-opacity="0"/><stop offset="1" stop-color="#3b2927" stop-opacity=".33"/></radialGradient>
      <linearGradient id="deskWood" x1="0" y1="0" x2=".3" y2="1"><stop stop-color="#81553a"/><stop offset=".45" stop-color="#9a6546"/><stop offset="1" stop-color="#482d23"/></linearGradient>
      <linearGradient id="shelfWood" x1="0" y1="0" x2=".05" y2="1"><stop stop-color="#604635"/><stop offset=".18" stop-color="#302723"/><stop offset="1" stop-color="#211d1d"/></linearGradient>
      <linearGradient id="darkMetal" x1="0" y1="0" x2="1" y2=".7"><stop stop-color="#65554b"/><stop offset=".23" stop-color="#3b3430"/><stop offset=".55" stop-color="#211f21"/><stop offset="1" stop-color="#13191b"/></linearGradient>
      <linearGradient id="screenGlass" x1="0" y1="0" x2=".75" y2="1"><stop stop-color="#3d3d3a"/><stop offset=".22" stop-color="#172121"/><stop offset=".78" stop-color="#0a1114"/><stop offset="1" stop-color="#131a1b"/></linearGradient>
      <linearGradient id="slatOak" x1="0" x2="1"><stop stop-color="#6d4830"/><stop offset=".35" stop-color="#a97748"/><stop offset=".8" stop-color="#8c5d39"/><stop offset="1" stop-color="#5b3d2b"/></linearGradient>
      <linearGradient id="brass" x1="0" x2="1" y1="0" y2=".2"><stop stop-color="#604023"/><stop offset=".24" stop-color="#bf8a42"/><stop offset=".46" stop-color="#f4ca77"/><stop offset=".75" stop-color="#9d6b35"/><stop offset="1" stop-color="#583b28"/></linearGradient>
      <linearGradient id="keyBase" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#dfbd94"/><stop offset="1" stop-color="#b5a28c"/></linearGradient>
      <linearGradient id="creamCeramic" x1="0" x2="1"><stop stop-color="#c3966c"/><stop offset=".45" stop-color="#e6c59a"/><stop offset="1" stop-color="#97694c"/></linearGradient>
      <radialGradient id="globe" cx=".32" cy=".28" r=".75"><stop stop-color="#93a6a0"/><stop offset=".65" stop-color="#486f72"/><stop offset="1" stop-color="#29454d"/></radialGradient>
      <linearGradient id="litScreen" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#254951"/><stop offset="1" stop-color="#071c29"/></linearGradient>
      <pattern id="woodLines" width="230" height="16" patternUnits="userSpaceOnUse"><path d="M-20 2Q30 0 80 3T170 3T260 1M-5 8Q50 6 104 10T235 8M-7 14Q50 11 120 15T260 13" fill="none" stroke="#3e2418" stroke-width=".85" stroke-opacity=".52"/><path d="M30 4Q65 2 103 4M145 13q30-2 60 0" fill="none" stroke="#e4a674" stroke-opacity=".2"/></pattern>
      <pattern id="grid" width="25" height="22" patternUnits="userSpaceOnUse"><path d="M25 0H0V22" stroke="#b9c4a3" stroke-opacity=".32" stroke-width="1" fill="none"/></pattern>
      <pattern id="caseHatch" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 0v4" stroke="#d8c2a4" stroke-opacity=".08"/></pattern>
      <filter id="shadow" x="-30%" y="-40%" width="170%" height="195%"><feDropShadow dx="7" dy="12" stdDeviation="11" flood-color="#2e1e17" flood-opacity=".48"/></filter>
      <filter id="smallShadow" x="-30%" y="-35%" width="170%" height="185%"><feDropShadow dx="3" dy="5" stdDeviation="3.5" flood-color="#1e1815" flood-opacity=".65"/></filter>
      <filter id="lightGlow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <clipPath id="globeClip"><circle cx="820" cy="88" r="69"/></clipPath>
      <clipPath id="monitorClip"><path d="M523 329Q777 312 1033 329V608Q777 625 523 608Z"/></clipPath>
      <clipPath id="portraitClip"><rect x="1065" y="337" width="171" height="271" rx="3"/></clipPath>
    </defs>
    <rect width="1600" height="900" fill="url(#wall)"/>
    <g id="acoustic-panels"><rect x="1040" width="560" height="690" fill="#322923"/>${Array.from({length:28},(_,i)=>`<g><rect x="${1044+i*20}" y="0" width="14" height="690" fill="url(#slatOak)" stroke="#a97948" stroke-opacity=".2"/><path d="M${1048+i*20} 0v690" stroke="#ba8b54" stroke-opacity=".32"/></g>`).join('')}<rect x="1040" y="0" width="4" height="690" fill="#efb76b" opacity=".75" filter="url(#lightGlow)"/></g>
    <ellipse class="room-glow" cx="200" cy="545" rx="450" ry="390" fill="url(#lampHalo)"/>
    <rect width="1600" height="900" fill="url(#vignette)"/>
    <!-- Wall: decorative framed art is separate from logged art. -->
    <g aria-label="Decorative poster wall" pointer-events="none">
      ${[[80,20,142,212,-5],[218,3,143,211,4],[359,10,139,210,-4],[497,8,137,137,3],[631,8,143,211,-4],[116,332,108,108,3]].map(([x,y,w,h,r],i)=>{const ref=window.AnthologyPosterRefs[[0,1,2,4,3,5][i]],ratio=ref.crop[3]/ref.crop[2],width=(h-6)/ratio+6;return `<g transform="translate(${x} ${y}) rotate(${r})" filter="url(#smallShadow)"><rect width="${width}" height="${h}" fill="#c7b39a"/><svg x="3" y="3" width="${width-6}" height="${h-6}" viewBox="${ref.crop.join(' ')}" preserveAspectRatio="xMidYMid meet"><image width="${ref.size[0]}" height="${ref.size[1]}" href="${ref.path}"/></svg></g>`;}).join('')}
      <rect x="777" y="24" width="97" height="129" fill="#9b9471" transform="rotate(4 777 24)"/>
    </g>
    <g data-action="photo" data-photo="0" role="button" tabindex="0" aria-label="Open wall memory 1">${frame(1266,246,142,112,beachMemory)}</g><g data-action="photo" data-photo="1" role="button" tabindex="0" aria-label="Open wall memory 2">${frame(1430,273,124,103,cliffsMemory)}</g><g data-action="photo" data-photo="2" role="button" tabindex="0" aria-label="Open wall memory 3">${frame(1313,384,155,121,friendsMemory)}</g>
    <g id="wall-art"></g>
    <!-- Book shelves and physical curios -->
    ${obj('books','Bookshelf',shelf(82,247,638)+shelf(741,176,790)+`<g id="book-shelf"></g>`+tag(313,241,'BOOKSHELF'))}
    <!-- Brass armillary, plant, small stone -->
    <g transform="translate(1470 113)" filter="url(#smallShadow)" pointer-events="none"><path d="M-38 12q7 33 15 47h42q14-12 21-47Z" fill="url(#creamCeramic)" stroke="#7e5a45"/><ellipse cx="0" cy="12" rx="39" ry="9" fill="#ba9675"/><ellipse cx="0" cy="11" rx="33" ry="6" fill="#3d3825"/><path d="M0 10Q-15-47 12-90M0 10Q30-40 45-65M-7 10Q-45-16-45-58M12 10Q80-23 82 28Q80 75 60 95" stroke="#4d5b31" stroke-width="3" fill="none"/>
     ${[[-19,-20,-48],[-39,-45,-32],[0,-67,25],[13,-82,55],[23,-44,35],[43,-58,75],[53,-14,80],[-22,-39,20],[-41,-15,-65],[47,4,54],[77,27,35],[70,60,-15],[60,92,-20]].map(([x,y,a],i)=>`<ellipse cx="${x}" cy="${y}" rx="12" ry="24" transform="rotate(${a} ${x} ${y})" fill="${['#65743e','#486034','#8d8a43','#53653b'][i%4]}" stroke="#35452a" stroke-width="1"/>`).join('')}
    </g>
    <!-- Desktop with timber grain, bevel and side thickness -->
    <path d="M93 687H1501L1600 752V900H0V752Z" fill="url(#deskWood)"/><path d="M93 687H1501L1600 752V900H0V752Z" fill="url(#woodLines)" opacity=".85"/><path d="M0 879H1600V900H0Z" fill="#34221d"/><path d="M0 877H1600" stroke="#c0895d" stroke-opacity=".6" stroke-width="3"/><ellipse cx="234" cy="816" rx="290" ry="66" fill="#e5a45d" opacity=".12"/>
    <!-- Arm mounts, clamps, hinges, cables. No stand beneath either screen. -->
    <g filter="url(#smallShadow)">
      <path d="M994 698V647L886 638L794 496" fill="none" stroke="#4d443d" stroke-width="21" stroke-linejoin="round" stroke-linecap="round"/><path d="M994 698V647L886 638L794 496" fill="none" stroke="#201f20" stroke-width="14" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M994 647L1152 635L1170 483" fill="none" stroke="#50453d" stroke-width="20" stroke-linejoin="round" stroke-linecap="round"/><path d="M994 647L1152 635L1170 483" fill="none" stroke="#171c1c" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="994" cy="647" r="11" fill="#625649"/><circle cx="886" cy="638" r="10" fill="#625649"/><circle cx="1152" cy="635" r="9" fill="#625649"/><rect x="966" y="685" width="58" height="11" rx="3" fill="#30302d"/><path d="M995 694c9 40 70 29 76 55" fill="none" stroke="#1b1c1b" stroke-width="4"/>
    </g>
    <!-- Main horizontal display, portrait companion -->
    ${obj('games','Horizontal game monitor',`<g filter="url(#shadow)"><path class="focusable" d="M510 317Q778 299 1046 317L1047 621Q780 639 510 621Z" fill="#231f20" stroke="#675549" stroke-width="3"/><path d="M517 324Q777 307 1039 324V614Q777 632 517 614Z" fill="#101719" stroke="#79716a" stroke-opacity=".4"/><path d="M523 329Q777 312 1033 329V608Q777 625 523 608Z" fill="url(#screenGlass)"/><g id="main-screen" clip-path="url(#monitorClip)"></g><path d="M530 334Q778 322 1030 334L1030 370Q840 365 530 375Z" fill="#fff7d7" opacity=".025"/><circle id="main-led" cx="1024" cy="616" r="2.7" fill="#8e6545"/><text x="777" y="625" font-size="7" letter-spacing="2" text-anchor="middle" fill="#8e8174">ANTHOLOGY</text></g>`)}
    ${obj('movies','Portrait film and TV monitor',`<g filter="url(#shadow)"><rect x="1057" y="327" width="188" height="292" rx="8" class="focusable" fill="#2e2827" stroke="#6b5749" stroke-width="2.5"/><rect x="1062" y="333" width="178" height="278" rx="5" fill="#0b151a"/><rect x="1065" y="337" width="171" height="271" rx="3" fill="url(#screenGlass)"/><g id="portrait-screen" clip-path="url(#portraitClip)"></g><circle id="portrait-led" cx="1228" cy="614" r="2.5" fill="#80674d"/></g>`)}
    <!-- Tall flipping jewel-case rack -->
    ${obj('music','Music CD tower',`<g filter="url(#shadow)"><path d="M282 415q0-21 17-24h137q17 5 17 24v243q-2 23-25 29l-119 0q-24-6-27-29Z" class="focusable" fill="url(#darkMetal)" stroke="#88725a" stroke-width="2"/><path d="M300 391l-10-18 31 17-5-25 24 25 1-31 19 32 17-34 6 33 26-26-7 26 31-13-16 14" stroke="#392e29" stroke-width="5" stroke-linejoin="round" fill="none"/>${rackSlots}<g id="cd-cases"></g><rect x="352" y="407" width="31" height="273" rx="15" fill="url(#darkMetal)" stroke="#89735e" stroke-width="1.5"/><circle cx="368" cy="425" r="6" fill="#654c34" stroke="#a08b7b"/><rect x="366" y="457" width="4" height="45" rx="2" fill="#998d55" filter="url(#lightGlow)"/><path d="M307 686l-18 21h151l-17-21" fill="#332b28" stroke="#76604b"/><text x="367" y="672" fill="#a99e80" font-size="7" text-anchor="middle" letter-spacing="1">DISC</text></g>`+tag(311,385,'CD TOWER'))}
    <!-- Retro DVD/VCR combo under the monitor arms -->
    ${obj('movies','DVD and VCR player',`<g filter="url(#smallShadow)"><path d="M558 648l21-18h447l22 18Z" fill="#4c3b2f" stroke="#8e715a"/><rect x="558" y="648" width="490" height="86" rx="5" class="focusable" fill="url(#darkMetal)" stroke="#7d6654" stroke-width="2"/><rect x="575" y="662" width="199" height="25" rx="2" fill="#121619" stroke="#836247"/><path d="M583 681h183" stroke="#a28566" stroke-opacity=".45"/><text x="676" y="678" font-size="11" fill="#6e665f" letter-spacing="2" text-anchor="middle">VHS</text><rect x="796" y="660" width="231" height="29" rx="3" fill="#151b1b" stroke="#806b57"/><text x="911" y="678" font-size="11" fill="#9c8d78" text-anchor="middle" font-weight="bold" letter-spacing="2">DVD VIDEO</text><rect x="771" y="699" width="148" height="23" rx="3" fill="#081414" stroke="#5a5746"/><text id="dvd-display" x="784" y="715" font-family="monospace" font-size="13" fill="#7d9b6a">00:00</text><circle cx="577" cy="711" r="7" fill="#292e27" stroke="#9f8060"/><circle cx="577" cy="711" r="2.5" fill="#7cbb75"/>${[596,611,626].map(x=>`<circle cx="${x}" cy="716" r="4.4" fill="#101012" stroke="#a58750"/>`).join('')}${[929,954,979,1004].map((x,i)=>`<rect x="${x}" y="700" width="20" height="13" rx="2" fill="#191b1c" stroke="#786b5c"/><text x="${x+10}" y="710" font-size="7" fill="#b3a288" text-anchor="middle">${['◀','▶','Ⅱ','■'][i]}</text>`).join('')}${screw(568,654)}${screw(1037,654)}</g>`)}
    <g id="dvd-stack"></g>
    <!-- Xbox and controller, made of separate geometric parts -->
    ${obj('games','Xbox console',`<g filter="url(#shadow)"><path d="M1387 552l120 8 32 15-123-6Z" fill="#323331" stroke="#5b5b51"/><path d="M1387 552l29 17v208l-29-16Z" fill="#201d1d" stroke="#4c443a"/><rect x="1416" y="569" width="123" height="207" rx="4" fill="url(#darkMetal)" stroke="#5f5042" class="focusable"/><rect x="1425" y="579" width="104" height="188" fill="url(#caseHatch)" opacity=".6"/><g transform="translate(59 9)">${vent}</g><circle cx="1435" cy="595" r="11" fill="#d8dace"/><path d="M1429 591q6-6 12 0m-12 10l6-10 6 10" stroke="#26322d" stroke-width="2" fill="none"/><circle id="xbox-led" cx="1435" cy="595" r="2.7" fill="#71634c"/><rect x="1432" y="663" width="6" height="84" rx="2" fill="#0c1213" stroke="#62584f"/><circle cx="1435" cy="654" r="3" fill="#9f8a70"/><rect x="1517" y="744" width="11" height="6" rx="1" fill="#090c0c"/></g>`+tag(1430,548,'XBOX'))}
    <g id="game-cases"></g>
    ${obj('games','Game controller',`<g transform="translate(1375 739) rotate(4) scale(.77)" filter="url(#smallShadow)"><path d="M-9 16Q3-10 35 1l21 7 23-8q31-8 43 21l18 65q4 16-12 18-10 2-20-16l-17-28H22L1 97Q-8 112-23 100Q-34 95-26 69Z" fill="url(#darkMetal)" stroke="#776251" stroke-width="1.5"/><circle cx="19" cy="33" r="15" fill="#0e1618" stroke="#6a5e50"/><circle cx="19" cy="33" r="10" fill="#4c453e"/><circle cx="79" cy="64" r="15" fill="#0e1618" stroke="#6a5e50"/><circle cx="79" cy="64" r="10" fill="#4c453e"/><path d="M27 56h11v-9h11v9h9v10h-9v9H38v-9H27Z" fill="#1a2020" stroke="#827362"/><circle cx="56" cy="24" r="8" fill="#c5c7b8"/><path d="M52 20l8 9m0-9-8 9" stroke="#3a443d" stroke-width="1.4"/><circle cx="101" cy="22" r="5" fill="#d8bd57"/><circle cx="113" cy="33" r="5" fill="#b75f45"/><circle cx="90" cy="33" r="5" fill="#547e9a"/><circle cx="101" cy="44" r="5" fill="#79a861"/></g>`)}
    <!-- Working task lamp, mouse, mat, keyboard, mug, notepad, cables -->
    <g id="lamp-object" data-action="lamp" role="button" tabindex="0" aria-label="Toggle orange lamp"><title>Turn on or off</title><g filter="url(#smallShadow)"><ellipse cx="93" cy="736" rx="45" ry="12" fill="url(#brass)"/><path d="M93 732V477Q93 400 173 400H196" fill="none" stroke="#b0844d" stroke-width="8" stroke-linecap="round"/><path d="M187 400v19" stroke="#b0844d" stroke-width="5"/><path d="M150 466Q144 422 187 416Q230 422 226 466Q187 481 150 466" fill="#ea7925" stroke="#b86228" stroke-width="2"/><ellipse class="lamp-bulb" cx="188" cy="466" rx="35" ry="5" fill="#ffc96c" filter="url(#lightGlow)"/></g></g>
    <path d="M520 741H1092L1217 866H384Z" fill="#1e5149" stroke="#5e7864" stroke-width="2" filter="url(#smallShadow)"/><path d="M520 741H1092L1217 866H384Z" fill="url(#grid)"/><path d="M527 746H1085L1203 859H401Z" fill="none" stroke="#bdc8a4" stroke-opacity=".63" stroke-width="1.5"/>
    ${keyboard()}
    <g transform="translate(1061 783) rotate(-14)" filter="url(#smallShadow)"><path d="M-26 29Q-34 0 1-11Q35-14 51 17Q62 39 40 48Q8 62-26 29Z" fill="#926d53"/><path d="M-27 22Q-30-6 1-13Q34-14 49 13Q59 34 37 42Q7 55-27 22Z" fill="url(#creamCeramic)" stroke="#f3d2a5" stroke-width="1.4"/><path d="M1-12l11 24" stroke="#9f7a5e" stroke-width="1.2"/><rect x="5" y="-4" width="6" height="15" rx="3" fill="#ba9473" transform="rotate(-20 8 4)"/></g>
    <g transform="translate(136 692)" pointer-events="none"><ellipse cx="19" cy="2" rx="19" ry="5" fill="#d1d3cc"/><path d="M0 2v55q20 8 39 0V2Z" fill="#b9bdb8" stroke="#7b817c"/><ellipse cx="19" cy="58" rx="19" ry="5" fill="#8c9691"/><text x="19" y="24" font-size="13" font-family="Arial" font-style="italic" font-weight="bold" fill="#ba2734" text-anchor="middle">Diet</text><text x="19" y="39" font-size="13" font-family="Arial" font-style="italic" font-weight="bold" fill="#ba2734" text-anchor="middle">Coke</text><ellipse cx="19" cy="3" rx="5" ry="2" fill="#515957"/></g>
    <g class="mug-steam" pointer-events="none" fill="none" stroke="#f4debd" stroke-width="3" stroke-linecap="round"><path d="M183 721q12-11 3-25t3-25"/><path d="M196 716q-9-12 0-22t-4-22"/></g>
    <g transform="translate(155 722) scale(.78)" filter="url(#smallShadow)"><ellipse cx="28" cy="86" rx="56" ry="12" fill="#80583b"/><ellipse cx="28" cy="84" rx="50" ry="8" fill="#ad8056"/><path d="M-4 4Q-39-5-41 27Q-41 60-4 54" fill="none" stroke="#b18154" stroke-width="10"/><path d="M-4 4Q-39-5-41 27Q-41 60-4 54" fill="none" stroke="#e0a774" stroke-width="3"/><path d="M-8 0v70q9 21 64 7L68 0Z" fill="url(#creamCeramic)" stroke="#6e5037"/><ellipse cx="30" cy="0" rx="37" ry="11" fill="#e2b780" stroke="#9c734d"/><ellipse cx="30" cy="1" rx="30" ry="7.5" fill="#3d2722"/><path d="M-7 46q31 10 69 0v17q-35 13-68 0Z" fill="#3c625b"/><path d="M1 54l9-5 9 6 10-5 10 6 9-5 9 5" stroke="#d6ab67" stroke-width="1.5" fill="none"/></g>
    ${[['movies','To watch','#e8bc85',234,722,-8],['music','To listen','#b6c8a0',300,822,-9],['books','To read','#efd98f',400,815,7],['games','To play','#bbcbda',1220,738,-7]].map(([key,label,color,x,y,r])=>`<g data-action="queue" data-queue="${key}" role="button" tabindex="0" aria-label="${label}" transform="translate(${x} ${y}) rotate(${r})"><rect width="87" height="64" fill="${color}" stroke="#987f56"/><text x="6" y="15" fill="#554632" font-size="10" font-weight="bold">${label}</text><text x="6" y="31" fill="#554632" font-size="8" id="queue-${key}">0 planned</text><path d="M9 40h67M9 50h67" stroke="#74664d" stroke-opacity=".5"/></g>`).join('')}
    <g data-action="log" role="button" tabindex="0" aria-label="Log an entry from notepad" transform="translate(1250 795) rotate(-5)" filter="url(#smallShadow)"><rect x="3" y="7" width="135" height="78" rx="3" fill="#8d634a"/><rect width="133" height="77" fill="#e0c59c" stroke="#977357"/><path d="M12 7v64" stroke="#a87561" stroke-width="1"/>${[14,25,36,47,58,69].map(y=>`<path d="M17 ${y}h109" stroke="#8f967a" stroke-opacity=".45"/>`).join('')}<path d="M19 29q12-13 22 0t24-4m-46 13q13-4 30 1m-30 11q7 6 25 0m-13 12l50-10 30 11" stroke="#776856" stroke-width="1.4" fill="none"/>${[8,22,36,50,64].map(y=>`<circle cx="4" cy="${y}" r="3" stroke="#7f624c" fill="none"/>`).join('')}</g>
    <g transform="translate(1400 838) rotate(-38)" filter="url(#smallShadow)"><rect width="116" height="8" rx="2" fill="#d89c37"/><rect x="8" width="99" height="2" fill="#ffcb58"/><path d="M116 0l14 4-14 4Z" fill="#ccb087"/><path d="M125 2l5 2-5 1Z" fill="#3b322d"/><rect x="-7" width="9" height="8" rx="2" fill="#bb725b"/></g>
    <g data-action="stats" role="button" tabindex="0" aria-label="View collection stats" transform="translate(1130 790) rotate(5)" filter="url(#smallShadow)"><rect width="100" height="82" fill="#eddb9e" stroke="#bda264"/><text x="8" y="14" font-size="9" font-weight="bold" fill="#574626">My collection</text><g id="sticky-counts"></g></g>
    <g transform="translate(487 711)" filter="url(#smallShadow)" pointer-events="none"><ellipse rx="33" ry="12" fill="#bb8f5c"/><path d="M-33 0q3 25 33 25T33 0Q0 13-33 0" fill="#88613d"/><ellipse cx="-9" cy="-4" rx="13" ry="8" fill="#375e62"/><circle cx="12" cy="-3" r="9" fill="#8e6137"/><path d="M-9-12v16m-10-8h20" stroke="#8a9990" stroke-width="1"/></g>

    <g class="night-shade"><rect width="1600" height="900" fill="#101321"/></g>
  </svg>`;
  $('room').innerHTML = svg;
  const set = (id, html) => { $(id).innerHTML=html; };
  function bookSpine(entry, index, x, baseline, width, height) {
    const c = color(entry.color,palette[index%palette.length]); const title=cut(entry.title, Math.max(7,Math.floor(height/7)));
    return `<g class="media-object" data-media="books" data-id="${esc(entry.id)}" role="button" tabindex="0" aria-label="${esc(entry.title)}"><title>${esc(entry.title)}</title><rect x="${x}" y="${baseline-height}" width="${width}" height="${height}" rx="1.5" fill="${c}" stroke="#211e1a" stroke-width="1"/><path d="M${x+2} ${baseline-height+4}V${baseline-4}" stroke="#fff2d5" stroke-opacity=".24" stroke-width="1.5"/><path d="M${x+3} ${baseline-height+9}h${Math.max(1,width-6)}M${x+3} ${baseline-9}h${Math.max(1,width-6)}" stroke="#e9c895" stroke-opacity=".6"/><text x="0" y="0" transform="translate(${x+width*.69} ${baseline-height+17}) rotate(90)" fill="#fff0d2" font-size="${Math.min(10,Math.max(5,width*.52))}" font-weight="600" font-family="Georgia,serif">${esc(title)}</text></g>`;
  }
  function renderBooks(entries) {
    const first = Math.ceil(entries.length*.56), rows=[entries.slice(0,first),entries.slice(first)];
    set('book-shelf',rows.map((row,r)=>{
      const start=r===0?268:907, space=r===0?437:335, width=Math.min(34,Math.max(2.5,(space-row.length*2)/Math.max(1,row.length)));
      return row.map((e,i)=>bookSpine(e,i,start+i*(width+2),r===0?247:176,width,Math.min(r===0?127:150,83+(i*19%48)))).join('');
    }).join(''));
  }
  function renderCDs(entries) {
    const cap=30;set('cd-cases',entries.slice(0,cap).map((e,i)=>{
      const side=i>=15, row=i%15, x=side?382:298,y=422+row*15,c=color(e.color,palette[i%palette.length]);
      return `<g data-media="music" data-id="${esc(e.id)}" role="button" tabindex="0" aria-label="${esc(e.title)}"><title>${esc(e.title)}</title><rect x="${x+1}" y="${y+1}" width="55" height="10" fill="${c}" stroke="#c9d0c3" stroke-opacity=".8" rx="1"/><rect x="${x+3}" y="${y+3}" width="3" height="6" fill="#10272e"/><text x="${x+8}" y="${y+8}" font-size="5.3" fill="#fff4db">${esc(cut(e.title,13))}</text></g>`;
    }).join('')+(entries.length>cap?`<text x="367" y="696" font-size="9" text-anchor="middle" fill="#ffecd1">+${entries.length-cap} in archive</text>`:''));
  }
  function renderCases(entries, category) {
    const films=category==='movies', cap=films?28:14, baseX=films?1084:1264, baseY=films?730:772, caseW=films?108:91, h=films?11:12, per=films?8:7;
    set(films?'dvd-stack':'game-cases',entries.slice(0,cap).map((e,i)=>{
      const row=i%per,col=Math.floor(i/per), x=baseX+col*(films?65:30)+(i%3-1)*5,y=baseY-row*h, c=color(e.color,palette[i%palette.length]),a=(i*7%7)-3;
      return `<g data-media="${category}" data-id="${esc(e.id)}" role="button" tabindex="0" aria-label="${esc(e.title)}" transform="translate(${x} ${y}) rotate(${a})"><title>${esc(e.title)}</title><path d="M0 0l7-6h${caseW}l-7 6Z" fill="${c}" stroke="#25211d"/><rect width="${caseW}" height="${h}" rx="1.5" fill="${c}" stroke="#272320" stroke-width="1"/><path d="M${caseW} 0l7-6v${h}l-7 6Z" fill="#252321"/><path d="M5 2h${caseW-10}" stroke="#fff5d9" stroke-opacity=".32"/><text x="5" y="${h-3}" font-size="7" font-family="sans-serif" font-weight="600" fill="#fff1d5">${esc(cut(e.title,22))}</text></g>`;
    }).join('')+(entries.length>cap?`<text x="${baseX}" y="${baseY+27}" fill="#f7dec0" font-size="9">+${entries.length-cap} more</text>`:''));
  }
  function renderArt(entries) {
    set('wall-art',entries.slice(0,3).map((e,i)=>{
      const x=620+i*42,y=30+(i%2)*29,c=color(e.color,palette[i%palette.length]);
      return `<g role="button" tabindex="0" data-media="art" data-id="${esc(e.id)}" aria-label="${esc(e.title)}"><title>${esc(e.title)}</title><rect x="${x}" y="${y}" width="62" height="81" rx="1" fill="#3a2925" filter="url(#smallShadow)"/><rect x="${x+3}" y="${y+3}" width="56" height="75" fill="#d8b591"/><rect x="${x+8}" y="${y+9}" width="46" height="50" fill="${c}"/><path d="M${x+8} ${y+43}l13-15 21 14v4h-34z" fill="#172d35"/><circle cx="${x+31}" cy="${y+20}" r="6" fill="#d99c53"/><text x="${x+25}" y="${y+55}" font-size="5.5" text-anchor="middle" fill="#463529">${esc(cut(e.title,10))}</text></g>`;
    }).join('')+(entries.length>3?`<text x="620" y="157" fill="#362820" font-size="10" font-weight="600">+${entries.length-3} art entries</text>`:''));
  }
  function render(collections) {
    renderBooks(collections.books || []);renderCDs(collections.music || []);renderCases(collections.movies || [],'movies');renderCases(collections.games || [],'games');set("sticky-counts",[["Books","books"],["Film / TV","movies"],["Music","music"],["Games","games"]].map(([label,key],i)=>`<text x="8" y="${27+i*11}" fill="#574626" font-size="8">${label}: ${(collections[key]||[]).length}</text>`).join(""));
  }
  function screen(category,entry,count) {
    const powered = !!category;
    $('main-led').classList.toggle('active-power',powered);$('portrait-led').classList.toggle('active-power',powered);$('xbox-led').classList.toggle('active-power',category==='games');
    $('dvd-display').textContent=category==='movies'?'PLAY 01':'00:00';
    if(!powered){set('main-screen','');set('portrait-screen','');return;}
    const label=category==='games'?'GAME LIBRARY':'FILM & TV'; const title=entry?.title || 'Ready to explore'; const creator=entry?.creator || '';
    const c=color(entry?.color,'#17616d'); const art=entry?.cover && window.Anthology.safeCover(entry.cover);
    set('main-screen',`<rect x="523" y="323" width="510" height="296" fill="url(#litScreen)"/><circle cx="1014" cy="645" r="220" fill="#17616d" opacity=".38"/><text x="555" y="363" font-size="11" font-family="system-ui" fill="#8fb5b1" font-weight="700" letter-spacing="3">${label}</text><rect x="554" y="382" width="130" height="177" rx="5" fill="${c}" stroke="#c9cbb6" stroke-opacity=".5"/>${art?`<image x="554" y="382" width="130" height="177" href="${esc(art)}" preserveAspectRatio="xMidYMid slice"/>`:`<path d="M566 539l106-115v117H566Z" fill="#0004"/><circle cx="642" cy="411" r="19" fill="#e2b16c" opacity=".7"/><text x="619" y="483" text-anchor="middle" font-family="Georgia" font-size="14" fill="#ffecd1">${esc(cut(title,16))}</text>`}<text x="708" y="442" fill="#ffecd1" font-family="Georgia" font-size="23">${esc(cut(title,26))}</text><text x="708" y="470" fill="#adc8c0" font-family="system-ui" font-size="13">${esc(cut(creator,31))}</text><text x="708" y="500" font-family="system-ui" fill="#ff9d48" font-size="15">${entry?.rating?'★'.repeat(Math.round(entry.rating)):entry?'UNRATED':'NO ENTRIES YET'}</text><rect x="708" y="525" width="123" height="24" rx="4" fill="#ff7d00"/><text x="769" y="541" text-anchor="middle" fill="#011525" font-family="system-ui" font-weight="700" font-size="10">${entry?'VIEW ENTRY':'LOG AN ENTRY'}</text>`);
    set('portrait-screen',`<rect x="1064" y="335" width="175" height="276" fill="#0e2834"/><text x="1078" y="362" fill="#c9b89d" font-size="9" font-family="system-ui" letter-spacing="1.4">ANTHOLOGY.</text><path d="M1078 374H1224" stroke="#ffe7c533"/><text x="1078" y="397" fill="#ffecd1" font-family="Georgia" font-size="16">Collection</text><text x="1078" y="427" font-size="28" fill="#ffab54" font-family="Georgia">${count}</text><text x="1078" y="444" font-size="9" fill="#99b6b5" font-family="system-ui">ENTRIES LOGGED</text><path d="M1078 457H1224" stroke="#ffe7c533"/><text x="1078" y="480" font-size="10" fill="#b5c6b9" font-family="system-ui">CURRENT SELECTION</text><text x="1078" y="500" font-size="12" fill="#ffecd1" font-family="system-ui">${esc(cut(title,18))}</text><text x="1078" y="522" font-size="10" fill="#ffb36f" font-family="system-ui">${entry?.rating!=null?entry.rating+'/5 ★':'—'}</text><text x="1078" y="574" fill="#9ab4b5" font-size="9" font-family="system-ui">SELECT TO BROWSE</text>`);

  }
  window.AnthologyRoom={render,screen,queues(data){for(const [key,rows] of Object.entries(data)){const node=$('queue-'+key);if(node)node.textContent=rows.length+' planned';}}};
})();
