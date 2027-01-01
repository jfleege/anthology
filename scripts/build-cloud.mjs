import { cpSync, mkdirSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const out=resolve('.cloud-assets');
rmSync(out,{recursive:true,force:true});
mkdirSync(out,{recursive:true});
for(const file of ['index.html','style.css','script.js','room.js','three-room.js','poster-art.js','desk-dog.js','travel-map.js','vendor','assets/icon.svg','assets/desk-empty.png','assets/posters','assets/maps']){
  const target=resolve(out,file);
  mkdirSync(resolve(target,'..'),{recursive:true});
  cpSync(file,target,{recursive:true});
}
const index=resolve(out,'index.html');
writeFileSync(index,readFileSync(index,'utf8').replace('</head>','<meta name="anthology-storage" content="cloud">\n</head>'));
console.log('Built allowlisted site assets; private photos, collection data, Git metadata and secrets excluded.');
