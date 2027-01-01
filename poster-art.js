// Hand-drawn vector interpretations of the five provided wall-poster references.
// These are decorative textures, not collection records or external image requests.
(() => {
  const wrap=(art,square=false)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 '+(square?240:360)+'" width="480" height="'+(square?480:720)+'">'+art+'</svg>';
  const text=(x,y,size,content,fill='#f2dfb9',font='Georgia,serif',extra='')=>'<text x="'+x+'" y="'+y+'" font-family="'+font+'" font-size="'+size+'" text-anchor="middle" font-weight="bold" fill="'+fill+'" '+extra+'>'+content+'</text>';
  const thing=wrap(`
    <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#031c32"/><stop offset=".5" stop-color="#165270"/><stop offset="1" stop-color="#a4c7ca"/></linearGradient><radialGradient id="flare"><stop stop-color="#fffdef"/><stop offset=".18" stop-color="#e7f9e8"/><stop offset=".42" stop-color="#a0ffff" stop-opacity=".85"/><stop offset="1" stop-color="#78cfe3" stop-opacity="0"/></radialGradient></defs>
    <rect width="240" height="360" fill="url(#sky)"/>
    ${Array.from({length:31},(_,i)=>{const a=i*2.399, x=120+Math.cos(a)*330,y=78+Math.sin(a)*330;return '<path d="M120 78L'+x+' '+y+'L'+(x+13+(i%3)*10)+' '+(y-12)+'Z" fill="'+['#aee0ed','#2a79a6','#e7f5e4','#4ba1bf'][i%4]+'" opacity="'+(.16+(i%5)*.13)+'"/>';}).join('')}
    <circle cx="120" cy="78" r="104" fill="url(#flare)"/>
    <path d="M0 309L33 278 59 302 95 290 131 316 165 287 205 298 240 276V360H0Z" fill="#78a8b9"/>
    <path d="M89 97l-29 39-26 60 10 7 14-15-2 13 10-4 22-43-5 66-15 71 27 10 27-80 24 74 31-13-18-74-4-57 26 42 8 5 3-10 12 16 12-9-34-66-31-33Z" fill="#061724"/>
    <path d="M92 112l20 8-3 57-10 41-12 44-10 8 13-52 2-54-32 37-5-3 29-61Z" fill="#174553"/>
    <path d="M137 112l13-8 15 21 29 54-9-7-25-35-1 59 18 82-13 6-18-73-3-48Z" fill="#102f3e"/>
    <circle cx="121" cy="81" r="41" fill="url(#flare)"/><path d="M116 44l7 30 25-18-17 25 42 5-39 8 15 26-26-15-7 29-5-28-27 13 20-26-36-10 36-3-13-24 22 16Z" fill="#f0ffe9"/>
    ${Array.from({length:85},(_,i)=>'<circle cx="'+((i*73+11)%239)+'" cy="'+(195+(i*31)%165)+'" r="'+(.45+i%3*.33)+'" fill="#ecffff" opacity=".48"/>').join('')}
    ${text(120,283,10,"JOHN CARPENTER’S",'#19394e','sans-serif')}${text(120,303,16,'THE','#c4d4e6','Georgia','font-style="italic"')}${text(119,339,46,'THING','#dbe4ef','Georgia','font-style="italic" stroke="#283a55" stroke-width="1" paint-order="stroke"')}
  `);
  const country=wrap(`
    <defs><linearGradient id="dust" x2="0" y2="1"><stop stop-color="#1d1d1a"/><stop offset=".46" stop-color="#74604c"/><stop offset=".66" stop-color="#ddad73"/><stop offset="1" stop-color="#211d18"/></linearGradient><radialGradient id="face"><stop stop-color="#a18769"/><stop offset=".74" stop-color="#66584b"/><stop offset="1" stop-color="#23221d"/></radialGradient><radialGradient id="sun"><stop stop-color="#fff3c9"/><stop offset="1" stop-color="#e2974c" stop-opacity="0"/></radialGradient></defs>
    <rect width="240" height="360" fill="url(#dust)"/><ellipse cx="120" cy="104" rx="116" ry="115" fill="url(#face)"/>
    <path d="M9 55q45-24 93 5l-9 11Q48 56 15 81Zm222 0q-46-24-93 5l9 11q45-15 78 10Z" fill="#302a22"/>
    <path d="M15 81Q43 56 89 83Q66 110 23 94Zm210 0q-28-25-74 2 23 27 66 11Z" fill="#a59a82"/>
    <ellipse cx="53" cy="83" rx="18" ry="17" fill="#312b24"/><ellipse cx="187" cy="83" rx="17" ry="16" fill="#312b24"/><circle cx="53" cy="83" r="9" fill="#10110e"/><circle cx="187" cy="83" r="9" fill="#0f100d"/><circle cx="49" cy="78" r="3" fill="#cfc6ae"/><circle cx="183" cy="78" r="3" fill="#cfc6ae"/>
    <path d="M96 67q-10 44-10 66l25 5 22-5-8-65 16 53q4 21-13 27-19 6-45-4" fill="#574737" opacity=".48"/><path d="M98 136q9-6 14 4m13 0q7-10 14-5" fill="none" stroke="#342923" stroke-width="3"/>
    <circle cx="121" cy="205" r="77" fill="url(#sun)"/><path d="M0 225l36-5 18 12 35-7 37 5 24-7 30 4 17-7 43 4V360H0Z" fill="#191c19"/>
    <g fill="#171f22"><circle cx="119" cy="178" r="6"/><path d="M110 184l-8 28 12 6-1 23 9 1 5-21 6 17 8-3-7-28 6-8-15-15Z"/><path d="M106 193l-14 19-7-3 11-19 11-5M133 193l17-3 2 4-14 9Z"/><path d="M82 210l12 4-4 16-13-6Z"/><path d="M140 194l24-18 2 2-23 20Z"/></g>
    ${text(120,22,8,'THERE ARE NO CLEAN GETAWAYS','#f0e6cb','monospace','letter-spacing="1.3"')}
    ${text(120,250,10,'JONES   BARDEM   BROLIN','#d2b396','Georgia')}${text(120,278,26,'NO COUNTRY','#d9ae7f','Georgia')}${text(120,302,24,'FOR OLD MEN','#d9ae7f','Georgia')}${text(120,318,8,'A COEN BROTHERS FILM','#e0d0b7','sans-serif')}${[329,334,339,345].map((y,i)=>'<rect x="'+(32+i*8)+'" y="'+y+'" width="'+(176-i*16)+'" height="1.8" fill="#c5ac8c" opacity=".65"/>').join('')}
  `);
  const hunter=wrap(`
    <rect width="240" height="360" fill="#aa795c"/><path d="M0 30L41 10l33 39 31-8 26 63-36 38-49-16-18 46L0 171ZM240 60l-30-12-42 46 12 48 42 24 18 50M0 280l65-29 49 36 18 73H0M240 250l-44-19-37 44 47 36 34-9" fill="#956247" stroke="#6e473d" stroke-width="3"/>
    ${Array.from({length:25},(_,i)=>'<path d="M'+(i*53%240)+' '+(i*37%360)+'l'+(i%2?23:-18)+' '+(12+i%4*8)+' 15 -9 10 19" fill="none" stroke="#65483d" stroke-opacity=".36" stroke-width="1.6"/>').join('')}
    <!-- Leorio in a navy suit, behind the other figures -->
    <path d="M153 61l-27 21 9 69 17 37 46-5 17-76-13-28-23-15Z" fill="#153651" stroke="#15242e" stroke-width="2.5"/><path d="M155 72l14 93 16-94-12 10Z" fill="#e9d9c0"/><path d="M171 86l9 17-7 46-6-37Z" fill="#973d30"/><ellipse cx="170" cy="43" rx="18" ry="24" fill="#e4b88d" stroke="#593d2e" stroke-width="2"/><path d="M152 48l-6-23 15-16 4 9 12-12 5 8 11-2-14 17-18 2Z" fill="#1e282c"/><path d="M176 39l16 1-8 9m-1 8l6 3" fill="none" stroke="#533c2e" stroke-width="2"/><path d="M145 94l-7 46 14 13 9-52m44-11l21-20-11-14-26 34" fill="#1d3d56" stroke="#111f2b" stroke-width="3"/><path d="M215 55l8-7 12 10-5 10Z" fill="#eac6a2"/>
    <!-- Kurapika, white trousers and blue red-trimmed tunic -->
    <path d="M42 153l-19 92 17 16 31-56 11 55 29 1-14-109Z" fill="#e6e4d5" stroke="#564c3b" stroke-width="2"/><path d="M37 125l45-8 23 25-13 98-26-16-20 35-29-18 9-48Z" fill="#2d6992" stroke="#bc694a" stroke-width="5"/><path d="M29 141l-4 33 33 7 33-14-6-16-27 10Z" fill="#e2daca" stroke="#847461" stroke-width="2"/>
    <ellipse cx="57" cy="108" rx="20" ry="23" fill="#f0cf9e" stroke="#8c5f39" stroke-width="2"/><path d="M32 109Q19 75 51 70q28-7 34 26l-9 24-4-21-9 17-7-18-13 16-2-18Z" fill="#e3c14d" stroke="#8a632c" stroke-width="2"/><path d="M48 111l5 1m13-2l5-1" stroke="#302b25" stroke-width="2.5"/><path d="M35 256l11 56 18 2 7-58m14 1l-1 56 19 0 8-52" stroke="#d4cbb9" stroke-width="11" fill="none"/><path d="M35 311l-11 14 35 4 6-16m19 0-8 16 32-2-7-14" fill="#45666e"/>
    <!-- Killua, white hair, layered tee and lavender shorts -->
    <path d="M176 182l-21 21-8 44 22 3 12-31 12 26 25 4-3-42-15-26Z" fill="#dcded1" stroke="#4e4c50" stroke-width="3"/><path d="M163 237l50 0 11 44-25 6-13-30-10 30-26-6Z" fill="#777394" stroke="#43465b" stroke-width="2"/><path d="M161 283l-7 39 13 2 13-37m25 0 7 35 16-2-8-38" fill="#e6c3ac"/><path d="M154 319l-9 13 26 3 3-12m37-2-4 14 27 0-4-15" fill="#583c5a"/>
    <ellipse cx="187" cy="164" rx="21" ry="23" fill="#e7c9ad" stroke="#786759" stroke-width="2"/><path d="M164 177l-15-17 11-4-16-13 22 1-8-17 19 11 1-20 13 17 11-18 5 19 18-9-5 17 14 5-14 19-12 8 1-24-14 17-7-19-13 15Z" fill="#f4eee5" stroke="#857b74" stroke-width="1.4"/><path d="M174 168l7 1m12-2l7-2" stroke="#354354" stroke-width="2.8"/>
    <!-- Gon in the foreground -->
    <path d="M97 199l18-15 35 1 18 15-1 42-15 6 3 29-49 0 1-31-14-7Z" fill="#2b884d" stroke="#23482e" stroke-width="3"/><path d="M111 198h42l-4 34h-35Z" fill="#42a75b"/><path d="M99 210l13 4m39-1 16-5m-35-17v50m-23 5h45" stroke="#b65d39" stroke-width="4"/><path d="M111 274l-2 40 15 2 9-41m5 1 4 40 15-1-4-41" fill="#e3b690"/><path d="M108 296l19 0-1 36-26 1 4-8Zm34 0 16 0 7 37-25-1Z" fill="#306e48" stroke="#263d32" stroke-width="2"/>
    <ellipse cx="131" cy="170" rx="23" ry="27" fill="#eec39a" stroke="#8c6249" stroke-width="2"/><path d="M105 166l-9-35 15 9-7-24 20 20 2-31 12 28 16-26-4 28 19-14-14 40-9-13-10 12-9-12-7 13-6-12Z" fill="#183c2a" stroke="#17291e" stroke-width="2"/><ellipse cx="122" cy="171" rx="4" ry="6" fill="#342923"/><ellipse cx="140" cy="171" rx="4" ry="6" fill="#342923"/><path d="M124 184q8 7 15-2" fill="none" stroke="#8e3e31" stroke-width="3"/>
    ${text(120,343,22,'HUNTER × HUNTER','#faf0cc','Arial','stroke="#672d25" stroke-width="2" paint-order="stroke"')}
  `);
  const champloo=wrap(`
    <rect width="240" height="360" fill="#b94f20"/><rect x="10" y="10" width="220" height="340" fill="#db792d" stroke="#e9c6a0" stroke-width="5"/><path d="M15 277Q86 250 145 277L225 290V344H15Z" fill="#c96b2c"/>
    ${text(120,44,22,'SAMURAI CHAMPLOO','#fae9cf','Arial','letter-spacing="-1"')}${text(120,62,10,'サムライチャンプルー','#40281b','sans-serif')}
    <path d="M0 346L43 331 89 337 128 330 181 342 240 331V360H0Z" fill="#39291d"/>
    <g fill="#30291f"><path d="M65 185l-12-11-8 4-6-11-8 8-3-13-9 13 1-15-12 13 8 16-13 13 17 4 7 14 24-6 6-18Z"/><path d="M28 213l-13 24 11 34-4 37 17 40 14-4-17-45 12-22 10 50 22 21 24-4-23-27-11-64-17-33Z"/><path d="M15 238L1 259l2 34 9 0 5-29 18-20m18-25 39 7 25-6 2 7-30 12-38-5Z"/><path d="M74 220l158 18 1 3-159-14Z"/>
    <circle cx="161" cy="263" r="7"/><path d="M152 272l-10 25 6 12-6 35h13l6-25 8 25 10-1-7-43 3-20-10-9Z"/><path d="M148 280l-20 13 4 4 19-7m19-10 10 15 5-4-8-20Z"/><path d="M192 306l12-12 20 3 5 20-11 10-22-2Z"/></g>
  `);
  const late=wrap(`
    <defs><linearGradient id="hall" x2="0" y2="1"><stop stop-color="#171612"/><stop offset=".64" stop-color="#0f100e"/><stop offset="1" stop-color="#778a85"/></linearGradient><linearGradient id="wood" x2="1" y2="0"><stop stop-color="#36251b"/><stop offset=".5" stop-color="#895434"/><stop offset="1" stop-color="#2b211a"/></linearGradient></defs>
    <rect width="240" height="240" fill="url(#hall)"/>
    <path d="M4 0h27v211L4 240Zm236 0h-27v211l27 29Z" fill="#494b42"/><path d="M13 2h5v200h-5m205-200h5v207h-5" fill="#969289"/>
    <path d="M35 3h69v186L35 204Z" fill="url(#wood)" stroke="#251c15" stroke-width="3"/><path d="M205 3h-69v186l69 15Z" fill="url(#wood)" stroke="#251c15" stroke-width="3"/>
    ${[45,66,84,146,166,186].map((x,i)=>'<path d="M'+x+' 15h13v153l-13 '+(i<3?3:-3)+'Z" fill="#593820" stroke="#aa7845" stroke-width="1.5"/><path d="M'+x+' 56h13M'+x+' 111h13" stroke="#1f1c17" stroke-width="3"/>').join('')}
    <path d="M103 91q17-18 34 0v100h-34Z" fill="#111715"/><path d="M100 191h40l87 49H14Z" fill="#93a6a2"/><path d="M117 190h9l27 50H54Z" fill="#182b31"/><path d="M111 18h18v15h-18Z" fill="#c5ad7d"/>
    <!-- Mascot in the doorway, with a dark red jacket and small sneakers. -->
    <g stroke="#171614" stroke-width="2"><circle cx="108" cy="139" r="7" fill="#916044"/><circle cx="132" cy="139" r="7" fill="#916044"/><ellipse cx="120" cy="151" rx="17" ry="18" fill="#9b6b4e"/><ellipse cx="120" cy="157" rx="10" ry="7" fill="#e2bd90"/><ellipse cx="114" cy="149" rx="4" ry="5" fill="#181b18"/><ellipse cx="126" cy="149" rx="4" ry="5" fill="#181b18"/><circle cx="120" cy="154" r="2.8" fill="#181817"/>
    <path d="M109 165l-9 18 8 4 3-7 1 14h17l2-16 3 8 7-4-10-17Z" fill="#502c2d"/><path d="M112 191l-4 13 9 2 4-13 3 13 10-2-5-13Z" fill="#212a32"/><path d="M106 203l12 2v5h-16Zm17 2l12-2 4 7h-16Z" fill="#d6d4c5"/><path d="M113 169l5 4 6-4m-3 7v13" fill="none" stroke="#e6c291" stroke-width="1.3"/></g>
    ${text(177,29,18,'kanYeWest','#d8ae4b','Georgia')}${text(182,40,8,'late registration','#ede3ca','Georgia')}
  `,true);
  window.AnthologyPosters=[thing,country,hunter,champloo,late];
  // The user supplied all five images; source rects omit thumbnail UI margins.
  window.AnthologyPosterRefs=[
    {path:'assets/posters/the-thing.png',size:[246,381],crop:[10,5,229,370],gamma:.92},
    {path:'assets/posters/no-country.png',size:[236,357],crop:[5,7,226,345],gamma:.62},
    {path:'assets/posters/hunter-x-hunter.png',size:[257,378],crop:[16,17,229,355],gamma:.84},
    {path:'assets/posters/samurai-champloo.png',size:[87,116],crop:[7,4,68,105],gamma:1},
    {path:'assets/posters/late-registration.png',size:[253,251],crop:[10,16,229,229],gamma:.70},
    {path:'assets/posters/the-new-abnormal.png',size:[338,334],crop:[13,24,299,299],gamma:.96}
  ];
  // The personal reference files stay local; the committed room can use the
  // earlier original illustrations when no private photo has been supplied.
  window.AnthologyMemoryRefs=['assets/memories/memory-1.jpg','assets/memories/memory-2.jpg','assets/memories/memory-3.jpg','assets/memories/memory-4.jpg','assets/memories/memory-5.jpg'];
  window.AnthologyMemoryRatios=[.75,.75,4/3,.75,.75];
  window.AnthologyMemoryCrop=(image,ratio)=>{
    const w=image.naturalWidth,h=image.naturalHeight;
    if(h/w>ratio){const ch=w*ratio;return [0,(h-ch)/2,w,ch];}
    const cw=h/ratio;return [(w-cw)/2,0,cw,h];
  };
  window.AnthologyMemoryImage=(index,onLoad,onBlank)=>{
    const img=new Image(),ref=window.AnthologyMemoryRefs[index],art=window.AnthologyWallArt?.[index];
    const fallback=()=>{
      if(!art){onBlank?.();return;}
      img.onerror=()=>onBlank?.();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 100 100" preserveAspectRatio="none">'+art+'</svg>');
    };
    img.onload=()=>onLoad(img);
    if(ref){img.onerror=fallback;img.src=ref;}else fallback();
  };
  window.AnthologyArtRasterize=(ctx,image,w,h,mode,crop=null,gamma=1)=>{
    ctx.imageSmoothingEnabled=mode==='smooth'||!!crop;
    if(crop){ctx.drawImage(image,...crop,0,0,w,h);}else ctx.drawImage(image,0,0,w,h);
    if(mode==='16'||crop){
      const d=ctx.getImageData(0,0,w,h);
      // Lift the shadow detail in the supplied character artwork without distorting the figures.

      for(let i=0;i<d.data.length;i+=4){
        for(let ch=0;ch<3;ch++)d.data[i+ch]=Math.pow(d.data[i+ch]/255,gamma)*255;
        if(mode==='16'){d.data[i]=Math.round(d.data[i]*31/255)*255/31;d.data[i+1]=Math.round(d.data[i+1]*63/255)*255/63;d.data[i+2]=Math.round(d.data[i+2]*31/255)*255/31;}
      }
      ctx.putImageData(d,0,0);
    }
  };
})();
