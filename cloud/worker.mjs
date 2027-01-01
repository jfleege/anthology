const encoder=new TextEncoder(), decoder=new TextDecoder();
const categories=new Set(['books','movies','music','games','art']);
const idOk=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(x)&&x.toLowerCase()!=='index';
const json=(obj,status=200)=>Response.json(obj,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const error=(s,status=400)=>json({error:s},status);
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const b64=data=>{let s='';for(let i=0;i<data.length;i+=8192)s+=String.fromCharCode(...data.subarray(i,i+8192));return btoa(s);};
let keysCache;
export async function authenticated(req,env,ctx){
  if(!env.OWNER_EMAIL||!env.CF_ACCESS_AUD||!env.CF_ACCESS_TEAM_DOMAIN)return false;
  const issuer=env.CF_ACCESS_TEAM_DOMAIN.replace(/\/$/,'');
  if(!/^https:\/\/[a-zA-Z0-9-]+\.cloudflareaccess\.com$/.test(issuer))return false;
  // Static Assets are routed through an internal worker; validate the signed Access assertion instead of trusting headers.
  const token=req.headers.get('Cf-Access-Jwt-Assertion');
  if(!token)return false;
  try{
    const [h,p,s,...extra]=token.split('.');
    if(extra.length||!h||!p||!s)return false;
    const header=JSON.parse(decoder.decode(bytes(h))), claims=JSON.parse(decoder.decode(bytes(p)));
    const now=Date.now()/1000;
    if(header.alg!=='RS256'||!header.kid||claims.iss!==issuer||!Array.isArray(claims.aud)||!claims.aud.includes(env.CF_ACCESS_AUD)||!Number.isFinite(claims.exp)||claims.exp<=now||(claims.nbf&&claims.nbf>now)||String(claims.email).toLowerCase()!==env.OWNER_EMAIL.toLowerCase())return false;
    if(!keysCache||keysCache.issuer!==issuer||keysCache.expires<Date.now()||!keysCache.keys.some(k=>k.kid===header.kid)){
      const res=await fetch(issuer+'/cdn-cgi/access/certs');
      if(!res.ok)return false;
      const data=await res.json();
      keysCache={issuer,keys:data.keys,expires:Date.now()+300000};
    }
    const jwk=keysCache.keys.find(k=>k.kid===header.kid&&k.kty==='RSA');
    if(!jwk)return false;
    const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
    return await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,bytes(s),encoder.encode(h+'.'+p));
  }catch{return false;}
}
function clean(value,max,required=false){
  if(typeof value!=='string'||value.length>max||(required&&!value.trim()))throw Error('Invalid entry field.');
  return value.trim();
}
export function entry(raw){
  if(!raw||!categories.has(raw.category)||!idOk(raw.id)||/^(demo|packed)-/.test(raw.id))throw Error('Invalid entry ID or category.');
  const rating=raw.rating??null,year=raw.year??null;
  if(rating!==null&&(!Number.isFinite(rating)||rating<0||rating>5))throw Error('Invalid rating.');
  if(year!==null&&(!Number.isInteger(year)||year<1||year>2100))throw Error('Invalid year.');
  const date=clean(raw.date??'',10);
  if(date&&!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('Invalid date.');
  const cover=clean(raw.cover??'',1000);
  if(cover&&(/^[a-z][a-z0-9+.-]*:/i.test(cover)&&!/^https?:\/\//i.test(cover)||cover.startsWith('//')))throw Error('Invalid image path.');
  return {id:raw.id,category:raw.category,title:clean(raw.title,160,true),creator:clean(raw.creator??'',160),rating,year,date,color:/^#[0-9a-f]{6}$/i.test(raw.color)?raw.color:'#17616d',cover,notes:clean(raw.notes??'',4000)};
}
export function queue(raw){
  if(!raw||!categories.has(raw.category)||raw.category==='art'||!idOk(raw.id))throw Error('Invalid list item.');
  return {id:raw.id,category:raw.category,title:clean(raw.title,160,true)};
}
export function applyDelta(collection,delta){
  if(!delta||typeof delta!=='object'||Array.isArray(delta))throw Error('Invalid operation.');
  const entries=delta.entries??[],add=delta.queueAdd??[],remove=delta.queueRemove??[];
  if(!Array.isArray(entries)||!Array.isArray(add)||!Array.isArray(remove)||!remove.every(idOk)||entries.length>5000||add.length>5000||remove.length>5000)throw Error('Invalid operation.');
  const map=new Map(collection.entries.map(r=>[r.category+':'+r.id,r]));
  entries.map(entry).forEach(r=>map.set(r.category+':'+r.id,r));
  const list=new Map(collection.planned.map(r=>[r.id,r]));
  remove.forEach(id=>list.delete(id));
  add.map(queue).forEach(r=>list.set(r.id,r));
  return {format:'anthology-v2',entries:[...map.values()],planned:[...list.values()]};
}
const root=env=>'https://api.github.com/repos/'+env.GITHUB_REPO;
function github(env,path,options={}){
  return fetch(root(env)+path,{...options,headers:{'Authorization':'Bearer '+env.GITHUB_TOKEN,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'Anthology-Worker',...options.headers}});
}
async function checkRepo(env){
  if(!env.GITHUB_TOKEN||!/^[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+$/.test(env.GITHUB_REPO||''))throw Error('Cloud storage is not configured yet.');
  const res=await github(env,'');
  if(!res.ok||!(await res.json()).private)throw Error('Private data repository is unavailable.');
}
const empty=()=>({format:'anthology-v2',entries:[],planned:[]});
async function readCollection(env){
  const res=await github(env,'/contents/collection.json');
  if(res.status===404){await checkRepo(env);return {data:empty(),sha:undefined};}
  if(!res.ok)throw Error('Could not read GitHub collection.');
  const file=await res.json();
  if(file.type!=='file'||!file.sha||file.size>900000)throw Error('Invalid or oversized collection file.');
  const data=JSON.parse(decoder.decode(bytes(file.content.replace(/\s/g,''))));
  if(data.format!=='anthology-v2'||!Array.isArray(data.entries)||!Array.isArray(data.planned))throw Error('Unexpected collection format; original left untouched.');
  return {data:{format:data.format,entries:data.entries.map(entry),planned:data.planned.map(queue)},sha:file.sha};
}
async function writeCollection(env,delta){
  applyDelta(empty(),delta); // validate before accessing GitHub
  for(let attempt=0;attempt<4;attempt++){
    const {data,sha}=await readCollection(env);
    const next=applyDelta(data,delta), content=encoder.encode(JSON.stringify(next,null,2)+'\n');
    if(content.length>900000)throw Error('Collection storage is full. Export it before adding more.');
    const result=await github(env,'/contents/collection.json',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:'Save Anthology collection',content:b64(content),...(sha?{sha}:{})})});
    if(result.ok)return next;
    if(result.status!==409&&result.status!==422)throw Error('GitHub did not confirm the save. Your entry is not confirmed.');
  }
  throw Error('Concurrent save conflict. Try again.');
}
export default {async fetch(req,env,ctx){
  if(!await authenticated(req,env,ctx))return error('Private Anthology: sign-in or configuration required.',403);
  const url=new URL(req.url),path=url.pathname;
  if(path==='/api/health'&&req.method==='GET')return json({anthology:true,cloud:true});
  try{
    if(path==='/api/collection'&&req.method==='GET'){await checkRepo(env);return json((await readCollection(env)).data);}
    if(path==='/api/collection'&&req.method==='POST'){
      if(req.headers.get('Origin')!==url.origin||!req.headers.get('Content-Type')?.startsWith('application/json'))return error('Only the signed-in Anthology page may save.',403);
      const body=await req.text();if(body.length>900000)return error('Import too large.',413);
      let delta;try{delta=JSON.parse(body);applyDelta(empty(),delta);}catch(e){return error(e.message);}
      await checkRepo(env);return json(await writeCollection(env,delta));
    }
    if(/^\/assets\/memories\/memory-[123]\.jpg$/.test(path)&&req.method==='GET'){
      await checkRepo(env);
      const res=await github(env,'/contents'+path,{headers:{Accept:'application/vnd.github.raw+json'}});
      if(!res.ok)return new Response('',{status:404,headers:{'Cache-Control':'no-store'}});
      return new Response(res.body,{headers:{'Content-Type':'image/jpeg','Cache-Control':'private, max-age=300','X-Content-Type-Options':'nosniff'}});
    }
    if(path.startsWith('/api/'))return error('Unknown route.',404);
    return env.ASSETS.fetch(req);
  }catch(e){return error(e.message||'Cloud storage unavailable.',503);}
}};
