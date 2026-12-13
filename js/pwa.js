const CHECK_EVERY_MS = 45 * 60 * 1000;
const UPDATE_PARAM = 'cancionero-version';
const RESUME_KEY = 'cancionero.update-resume';

export function takeUpdateResume(){
  const url = new URL(location.href);
  if(url.searchParams.get(UPDATE_PARAM) !== window.APP_VERSION) return null;
  url.searchParams.delete(UPDATE_PARAM);
  history.replaceState(history.state,'',url);
  try{
    const saved = sessionStorage.getItem(RESUME_KEY);
    sessionStorage.removeItem(RESUME_KEY);
    return JSON.parse(saved);
  }catch{
    return null;
  }
}

function controllerVersion(worker){
  if(!worker) return Promise.resolve(null);
  return new Promise(resolve=>{
    const {port1,port2} = new MessageChannel();
    const finish = version=>{
      clearTimeout(timeout);
      port1.close();
      resolve(version);
    };
    const timeout = setTimeout(()=>finish(null),1500);
    port1.onmessage = ({data})=>finish(data?.version ?? null);
    try{worker.postMessage('GET_CANCIONERO_VERSION',[port2]);}
    catch{port2.close();finish(null);}
  });
}

export function initPWA({onBeforeReload,canReload} = {}){
  const serviceWorker = navigator.serviceWorker;
  if(!serviceWorker) return;

  let pendingVersion, reloadTimer, reloading = false;
  let checking, lastCheck = -Infinity;

  function tryReload(){
    clearTimeout(reloadTimer);
    if(!pendingVersion || reloading || document.visibilityState !== 'visible') return;
    if(canReload?.() === false){
      // A reader or draft can become idle without another visibility event.
      reloadTimer = setTimeout(tryReload,1000);
      return;
    }
    const url = new URL(location.href);
    if(url.searchParams.get(UPDATE_PARAM) === pendingVersion) return;
    url.searchParams.set(UPDATE_PARAM,pendingVersion);
    const resume = onBeforeReload?.();
    try{sessionStorage.setItem(RESUME_KEY,JSON.stringify(resume ?? null));}
    catch{/* The new version can open without restoring the current section. */}
    reloading = true;
    location.replace(url);
  }

  async function inspectController(){
    const worker = serviceWorker.controller;
    const version = await controllerVersion(worker);
    if(worker !== serviceWorker.controller || typeof version !== 'string'
      || version.localeCompare(window.APP_VERSION,'en',{numeric:true}) <= 0) return;
    pendingVersion = version;
    tryReload();
  }

  serviceWorker.addEventListener('controllerchange',inspectController);
  serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(registration=>{
    function check(){
      tryReload();
      if(reloading || document.visibilityState !== 'visible' || checking
        || performance.now()-lastCheck < 1500) return;
      lastCheck = performance.now();
      checking = Promise.allSettled([inspectController(),registration.update()])
        .finally(()=>{checking = null;});
    }

    document.addEventListener('visibilitychange',check);
    window.addEventListener('focus',check);
    window.addEventListener('pageshow',check);
    window.addEventListener('online',()=>{
      lastCheck = -Infinity;
      check();
    });
    setInterval(check,CHECK_EVERY_MS);
    check();
  }).catch(()=>{
    /* La app sigue disponible en línea si no se puede registrar el service worker. */
  });
}
