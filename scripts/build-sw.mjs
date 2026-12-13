import {readdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const version=JSON.parse(await readFile('package.json')).version;
async function files(dir){let out=[];for(const d of await readdir(dir,{withFileTypes:true})){const path=dir+'/'+d.name;if(d.isDirectory())out.push(...await files(path));else out.push(path.slice(5));}return out;}
let html=await readFile('dist/index.html','utf8');
html=html.replace(/window\.APP_VERSION\s*=\s*'[^']*'/,`window.APP_VERSION = '${version}'`);
const inline=html.match(/<script>([\s\S]*?)<\/script>/)?.[1]||'';
const hash=createHash('sha256').update(inline).digest('base64');
const csp="default-src 'self'; script-src 'self' 'sha256-"+hash+"' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self'; media-src 'self' blob: https://syyealdlapxmpeccaary.supabase.co; worker-src 'self' blob:; connect-src 'self' https://syyealdlapxmpeccaary.supabase.co wss://syyealdlapxmpeccaary.supabase.co https://feed.evangelizo.org; object-src 'none'; base-uri 'self'; form-action 'none'";
html=html.replace('<meta charset="utf-8">','<meta charset="utf-8">\n  <meta http-equiv="Content-Security-Policy" content="'+csp+'">');await writeFile('dist/index.html',html);
const assets=(await files('dist')).filter(p=>p!=='sw.js'&&p!=='version.json');
await writeFile('dist/version.json',JSON.stringify({version}));
await writeFile('dist/sw.js',`const VERSION=${JSON.stringify(version)};const CACHE='cancionero-v'+VERSION;const ASSETS=${JSON.stringify(assets)};
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await cache.addAll(ASSETS.map(path=>path==='index.html'?new Request(path,{cache:'reload'}):path));
 const index=await cache.match('index.html');
 if(!index||!(await index.text()).includes("window.APP_VERSION = '"+VERSION+"'"))throw new Error('Cancionero HTML does not match this service worker');
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('cancionero-v')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{
 if(e.data==='SKIP_WAITING')self.skipWaiting();
 if(e.data==='GET_CANCIONERO_VERSION')e.ports[0]?.postMessage({version:VERSION});
});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin||!u.pathname.startsWith(new URL(self.registration.scope).pathname))return;
if(r.mode==='navigate'){
 const cached=caches.open(CACHE).then(c=>c.match('index.html')).catch(()=>undefined);
 // An automatic reload opens the HTML verified when this worker was installed.
 if(u.searchParams.get('cancionero-version')===VERSION){
  e.respondWith(cached.then(res=>res||fetch(r,{cache:'no-store'})));
  return;
 }
 const network=fetch(r,{cache:'no-store'}).then(async res=>res.ok?res:(await cached)||res).catch(async error=>{
  const fallback=await cached;
  if(fallback)return fallback;
  throw error;
 });
 e.respondWith((async()=>{
  let timer;
  try{
   const deadline=new Promise(resolve=>{timer=setTimeout(resolve,700);});
   const fallback=deadline.then(async()=>(await cached)||network);
   return await Promise.race([network,fallback]);
  }finally{clearTimeout(timer);}
 })());
 return;
}
if(u.pathname.endsWith('version.json')){e.respondWith(fetch(r,{cache:'no-store'}));return;}
e.respondWith(caches.open(CACHE).then(async c=>(await c.match(r))||fetch(r)));});`);
console.log(`Version ${version}; ${assets.length} public assets; no backend, tests, sources or secrets in dist.`);
