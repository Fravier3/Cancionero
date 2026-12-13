import {RealtimeClient} from '@supabase/realtime-js';
import {PUBLIC_KEY,URL_BASE} from './api.js';

export function initLiveSync({onChange,onConnect,shouldListen}){
  const endpoint = URL_BASE.replace(/^https:/,'wss:') + '/realtime/v1';
  let client, connected = false, retry;

  function stop(){
    clearTimeout(retry);
    retry = undefined;
    const previous = client;
    client = undefined;
    connected = false;
    // The transport closes immediately, even if leaving the channel cannot be acknowledged.
    previous?.disconnect().catch(()=>{});
  }

  function update(){
    if(!shouldListen() || navigator.onLine === false){
      stop();
      return;
    }
    if(client || retry) return;
    try{
      const connection = new RealtimeClient(endpoint,{params:{apikey:PUBLIC_KEY}});
      client = connection;
      connection.channel('cancionero:content:v1')
        .on('broadcast',{event:'changed'},({payload})=>{
          if(client !== connection || !shouldListen()) return;
          const {scope,date} = payload ?? {};
          if(scope === 'library' || (['mass','psalm'].includes(scope) && /^\d{4}-\d{2}-\d{2}$/.test(date))){
            onChange(scope,date);
          }
        })
        .subscribe(status=>{
          if(client !== connection) return;
          if(status === 'SUBSCRIBED'){
            connected = true;
            onConnect();
          }else if(['CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(status)){
            reconnect();
          }
        });
    }catch{
      reconnect();
    }
  }

  function reconnect(){
    stop();
    retry = setTimeout(()=>{
      retry = undefined;
      update();
    },10000);
  }

  document.addEventListener('visibilitychange',update);
  window.addEventListener('online',update);
  window.addEventListener('offline',update);
  window.addEventListener('pagehide',stop);
  window.addEventListener('pageshow',update);
  return {update,isConnected:()=>connected && client?.isConnected()};
}
