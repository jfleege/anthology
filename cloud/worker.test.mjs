import test from 'node:test';
import assert from 'node:assert/strict';
import worker,{applyDelta,authenticated,authResult} from './worker.mjs';
const env={OWNER_EMAIL:'owner@example.com',CF_ACCESS_AUD:'test-aud',CF_ACCESS_TEAM_DOMAIN:'https://test.cloudflareaccess.com',GITHUB_REPO:'owner/private-test',GITHUB_TOKEN:'fake',ASSETS:{fetch:()=>new Response('room')}};
const enc=new TextEncoder(), b64=b=>Buffer.from(b).toString('base64url');
const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const jwk={...await crypto.subtle.exportKey('jwk',pair.publicKey),kid:'test-key'};
async function token(email=env.OWNER_EMAIL,exp=Date.now()/1000+300,aud=env.CF_ACCESS_AUD){
  const body=b64(JSON.stringify({alg:'RS256',kid:jwk.kid}))+'.'+b64(JSON.stringify({email,iss:env.CF_ACCESS_TEAM_DOMAIN,aud:[aud],exp}));
  return body+'.'+b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,enc.encode(body)));
}
const make=async(path,options={},email=env.OWNER_EMAIL)=>new Request('https://room.example'+path,{...options,headers:{'Cf-Access-Jwt-Assertion':await token(email),...options.headers}});
const empty={format:'anthology-v2',entries:[],planned:[]};
const book={id:'book-1',category:'books',title:'Test title',rating:4};
const planned={id:'q-1',category:'movies',title:'Test film'};
let state=structuredClone(empty), sha='a', conflict=false, writes=0;
globalThis.fetch=async(url,options={})=>{
  if(url===env.CF_ACCESS_TEAM_DOMAIN+'/cdn-cgi/access/certs')return Response.json({keys:[jwk]});
  assert.ok(String(url).startsWith('https://api.github.com/repos/owner/private-test'));
  if(String(url).endsWith('/private-test'))return Response.json({private:true});
  if(/\/assets\/memories\/memory-[1-5]\.jpg$/.test(String(url)))return new Response(new Uint8Array([255,216,255,217]));
  if(String(url).endsWith('/collection.json')){
    if(options.method==='PUT'){
      const body=JSON.parse(options.body);
      if(conflict){conflict=false;state=applyDelta(state,{queueAdd:[{...planned,id:'q-concurrent'}]});sha='b';return Response.json({}, {status:409});}
      if(body.sha!==sha)return Response.json({}, {status:409});
      state=JSON.parse(Buffer.from(body.content,'base64').toString());sha+='x';writes++;
      return Response.json({commit:{sha}});
    }
    const content=Buffer.from(JSON.stringify(state)).toString('base64');
    return Response.json({type:'file',size:content.length,sha,content});
  }
  return Response.json({}, {status:404});
};
test('requires verified Access JWT: no token, wrong email, expired, wrong audience and forged signature denied',async()=>{
  assert.equal((await worker.fetch(new Request('https://room.example/api/collection'),env,{})).status,403);
  assert.equal((await worker.fetch(await make('/',{},'other@example.com'),env,{})).status,403);
  for(const t of [await token(env.OWNER_EMAIL,1),await token(env.OWNER_EMAIL,Date.now()/1000+30,'wrong'),(await token()).slice(0,-5)+'AAAAA']){
    assert.equal(await authenticated(new Request('https://room.example/',{headers:{'Cf-Access-Jwt-Assertion':t}}),env,{}),false);
  }
  assert.equal(await (await worker.fetch(await make('/'),env,{})).text(),'room');
});
test('save, read, conflict retry preserve unrelated queue item; logging removes only target',async()=>{
  const post=async delta=>worker.fetch(await make('/api/collection',{method:'POST',headers:{Origin:'https://room.example','Content-Type':'application/json'},body:JSON.stringify(delta)}),env,{});
  assert.equal((await post({queueAdd:[planned]})).status,200);
  conflict=true;
  const response=await post({entries:[book],queueRemove:['q-1']});
  assert.equal(response.status,200);
  const data=await response.json();
  assert.equal(data.entries[0].title,'Test title');
  assert.deepEqual(data.planned.map(x=>x.id),['q-concurrent']);
  const next=await worker.fetch(await make('/api/collection'),env,{});
  assert.deepEqual(await next.json(),data);
  assert.equal(writes,2);
});
test('reject cross-origin writes, invalid entries, previews',async()=>{
  const n=writes;
  const r=await worker.fetch(await make('/api/collection',{method:'POST',headers:{Origin:'https://evil.example','Content-Type':'application/json'},body:JSON.stringify({entries:[book]})}),env,{});
  assert.equal(r.status,403);
  for(const id of ['../escape','demo-books-0','index'])assert.throws(()=>applyDelta(empty,{entries:[{...book,id}]}));
  assert.equal(writes,n);
});

test('diagnostic reports only error codes and accepts valid signed browser cookie',async()=>{
  const cookie=await token();
  const r=new Request('https://room.example/',{headers:{Cookie:'CF_Authorization='+cookie}});
  assert.equal(await authResult(r,{...env,CF_ACCESS_TEAM_DOMAIN:'test.cloudflareaccess.com'},{}),'OK');
  assert.equal(await authResult(new Request('https://room.example/'),env,{}),'ACCESS_TOKEN_MISSING');
  assert.equal(await authResult(r,{...env,CF_ACCESS_AUD:'other'},{}),'AUDIENCE_MISMATCH');
  assert.equal(await authResult(r,{...env,OWNER_EMAIL:'other@example.com'},{}),'EMAIL_MISMATCH');
  assert.equal(await authResult(r,{...env,CF_ACCESS_AUD:''},{}),'MISSING_CONFIGURATION');
  const body=await (await worker.fetch(await make('/',{},'other@example.com'),env,{})).json();
  assert.deepEqual(body,{error:'Private Anthology: sign-in or configuration required.',diagnostic:'EMAIL_MISMATCH'});
});

test('travel pins validate, survive unrelated media writes, sync and delete with private collection',async()=>{
  const pin={id:'trip-1',title:'Chicago, Illinois, United States',lat:41.8781,lon:-87.6298,date:'2027-01-01'};
  const legacy=applyDelta(empty,{travelAdd:[pin]});assert.deepEqual(legacy.travel,[pin]);
  assert.deepEqual(applyDelta(legacy,{entries:[book]}).travel,[pin]);
  for(const bad of [{...pin,lat:91},{...pin,lon:-181},{...pin,id:'../bad'},{...pin,title:''}])assert.throws(()=>applyDelta(empty,{travelAdd:[bad]}));
  const post=async delta=>worker.fetch(await make('/api/collection',{method:'POST',headers:{Origin:'https://room.example','Content-Type':'application/json'},body:JSON.stringify(delta)}),env,{});
  conflict=true;const saved=await post({travelAdd:[pin]});assert.equal(saved.status,200);const body=await saved.json();
  assert.deepEqual(body.travel,[pin]);assert.equal(body.entries[0].id,book.id);assert.ok(body.planned.some(p=>p.id==='q-concurrent'));
  const synced=await worker.fetch(await make('/api/collection'),env,{});assert.deepEqual((await synced.json()).travel,[pin]);
  const removed=await post({travelRemove:[pin.id]});assert.deepEqual((await removed.json()).travel,[]);assert.equal(state.entries[0].id,book.id);
});

test('new shelf photos require owner authentication and remain private',async()=>{
  for(const i of [4,5]){
    const path='/assets/memories/memory-'+i+'.jpg';
    assert.equal((await worker.fetch(new Request('https://room.example'+path),env,{})).status,403);
    const r=await worker.fetch(await make(path),env,{});
    assert.equal(r.status,200);assert.equal(r.headers.get('Content-Type'),'image/jpeg');
    assert.match(r.headers.get('Cache-Control'),/^private/);
    assert.deepEqual([...new Uint8Array(await r.arrayBuffer())],[255,216,255,217]);
  }
});
