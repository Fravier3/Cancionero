import {audioPlayer} from './audio.js';
import {searchSongs,matchingSnippet} from './search.js';
import {keyLabel} from './music.js';
import {db} from './db.js';
import {esc} from './util.js';
import {toast,confirmBox} from './ui.js';
import {fetchMass,publishMass,deleteMass} from './shared-mass.js';
import {adjacentMassDate,isSpecialMassDate,massDateFor,massDateFromPicker,sundayLabel} from './dates.js';
import {slotsFrom,planEntries,descriptionLyrics,resolveMassSong,massGloriaPair,splitMassEntries,ALTERNATE_ENTRANCE,MOMENTS} from './mass-plan.js';
export function initMass({getSongs,categoryName,openSong,closeSong,syncSongs,openReadings,canEdit=()=>false}){
 const root=document.querySelector('#view-mass'),nav=document.querySelector('#mass-reader-nav'),prev=document.querySelector('#mass-prev'),next=document.querySelector('#mass-next');
 const viewport = window.visualViewport;
 let searchingForSong = false;
 let searchStartHeight = 0;
 let searchStartWidth = 0;

 function syncSongSearchKeyboard() {
  const fullHeight = Math.max(window.innerHeight, document.documentElement.clientHeight,
    searchStartWidth === window.innerWidth ? searchStartHeight : 0);
  const keyboardOpen = viewport && fullHeight - viewport.height > 100;
  if (!keyboardOpen) searchingForSong = root.contains(document.activeElement)
    && document.activeElement.matches('[data-slot-search]');
  root.classList.toggle('mass-search-keyboard', Boolean(searchingForSong && keyboardOpen));
 }

 root.addEventListener('focusin', event => {
  if (!event.target.matches('[data-slot-search]')) return;
  if (!searchingForSong || !root.classList.contains('mass-search-keyboard')) {
   searchStartHeight = window.innerHeight;
   searchStartWidth = window.innerWidth;
  }
  searchingForSong = true;
  syncSongSearchKeyboard();
 });
 viewport?.addEventListener('resize', syncSongSearchKeyboard);
 window.addEventListener('resize', syncSongSearchKeyboard);
 window.addEventListener('pageshow', syncSongSearchKeyboard);

 let autoDate=massDateFor();
 let knownDate=null,knownRecord,refreshQueued=false;
 let date=autoDate,renderedDate=null,entries=[],revision=null,published=false,online=false,editing=false,busy=false,generation=0,message='',slots=[],extras=[],reading=[],position=0,readingDate='',readingRevision=null;
 function render(){const {songs,alternate}=splitMassEntries(entries,date);renderedDate=date;root.innerHTML=`<div class="mass-heading"><h2>${editing?'Organizar misa':isSpecialMassDate(date)?'Misa especial':'Misa del domingo'}</h2><p>Un mismo repertorio para todos, en el mismo orden.</p></div><div class="mass-date"><button class="icon-btn" data-act="prev" aria-label="Misa anterior">‹</button><div><label for="mass-date">${esc(sundayLabel(date))}</label><input id="mass-date" type="date" value="${date}" aria-label="Fecha de misa"></div><button class="icon-btn" data-act="next" aria-label="Misa siguiente">›</button></div><p class="mass-sync" role="status">${esc(message)}</p>
 ${editing?`<p>Elige una canción o escribe una descripción para cada momento. Puedes dejar momentos vacíos.</p><div class="mass-slots">${slots.map((s,i)=>{const alternateSlot=s.moment===ALTERNATE_ENTRANCE;return `<section class="mass-slot"><h3>${alternateSlot?'Entrada alternativa (opcional)':`${MOMENTS.indexOf(s.moment)+1}. ${esc(s.moment)}`}</h3>${alternateSlot?'':`<div class="mass-slot-mode"><label><input type="radio" name="moment-${i}" data-slot-mode="${i}" value="song" ${s.mode==='song'?'checked':''}> Canción</label><label><input type="radio" name="moment-${i}" data-slot-mode="${i}" value="description" ${s.mode==='description'?'checked':''}> Descripción</label></div>`}${s.mode==='description'?`<input data-slot-description="${i}" maxlength="500" value="${esc(s.description)}" placeholder="Por ejemplo: Abre mis labios señor" aria-label="Descripción de ${esc(s.moment)}">`:`<details class="mass-picker" data-picker="${i}"><summary>${esc(s.song?.title||'Seleccionar canción…')}</summary><div class="mass-picker-menu"><input type="search" data-slot-search="${i}" placeholder="Buscar por título o fragmento de la letra…" aria-label="Buscar canción para ${esc(s.moment)}" autocomplete="off"><div data-slot-results="${i}"></div></div></details>`}</section>`;}).join('')}</div>${extras.length?`<h3>Otras canciones conservadas de la misa anterior</h3>${extras.map((e,i)=>`<p>${esc(e.title)} <button class="btn ghost" data-extra="${i}">Quitar</button></p>`).join('')}`:''}<div class="mass-edit-tools"><button class="btn primary" data-act="save">Guardar misa para todos</button><button class="btn secondary" data-act="cancel">Cancelar</button></div>`:`<div class="mass-edit-tools">${canEdit()?`<button class="btn secondary" data-act="edit" ${online?'':'disabled'}>Organizar misa</button>${published?`<button class="btn ghost" data-act="edit" ${online?'':'disabled'}>Editar misa</button>`:''}`:''}<button class="btn ghost" data-act="refresh">Actualizar</button><button class="btn secondary" data-act="readings" aria-haspopup="dialog" aria-controls="mass-readings">Lecturas</button></div><button class="btn primary block big" data-act="start" ${songs.length?'':'disabled'}>Comenzar misa</button><ol class="mass-order">${songs.map((e,i)=>`<li><span class="mass-number">${i+1}</span><button class="mass-song" data-read="${i}"><small>${esc(e.moment||e.category||'Canción')}${e.moment==='Entrada'&&alternate&&e.kind!=='description'?' · 2 opciones':''}</small><strong>${esc(e.kind==='description'?descriptionLyrics(e.description).replace(/\n+/g,' '):e.title)}</strong>${keyLabel(resolveMassSong(e,getSongs()).key)?`<small>${esc(keyLabel(resolveMassSong(e,getSongs()).key))}</small>`:''}</button></li>`).join('')}</ol>${songs.length?'':'<p class="mass-empty">Todavía no hay canciones para esta misa.</p>'}`}
 ${canEdit()&&published?`<button class="btn ghost block" data-act="delete" ${online?'':'disabled'}>Borrar misa</button>`:''}`;if(editing)slots.forEach((_,i)=>renderResults(i,''));}
 function renderResults(i,query){const box=root.querySelector(`[data-slot-results="${i}"]`);if(!box)return;const matches=searchSongs(getSongs(),query);box.innerHTML=(slots[i].song?`<button type="button" class="btn ghost block" data-pick-song="" data-pick-slot="${i}">Quitar selección</button>`:'')+(matches.length?matches.map(({s})=>`<div class="mass-audio-result"><button type="button" class="mass-pick-result" data-pick-song="${esc(s.id)}" data-pick-slot="${i}"><strong>${esc(s.title)}</strong>${query.trim()&&matchingSnippet(s.lyrics,query)?`<small>${esc(matchingSnippet(s.lyrics,query))}</small>`:''}</button>${audioPlayer(s)}</div>`).join(''):'<p class="note">Sin resultados</p>');}
 async function load(target=date,{quiet=false}={}){
  const id=++generation;date=target;busy=true;root.inert=!quiet;
  try{
   let record, connected;
   const known=knownDate===target?knownRecord:undefined;
   try{record=await fetchMass(target,{known});connected=true;}
   catch{record=await db.masses.get(target);connected=false;}
   if(id!==generation||quiet&&editing)return;
   if(quiet&&renderedDate===target&&connected===online&&(record===known||!connected))return;
   const nextRevision=record?.revision??null;
   const nextPublished=Boolean(record&&!record.deleted_at);
   const nextEntries=(record?.deleted_at?[]:record?.entries||[]).map(e=>resolveMassSong(e,getSongs()));
   if(quiet&&renderedDate===target&&root.children.length&&connected===online&&nextRevision===revision&&nextPublished===published&&JSON.stringify(nextEntries)===JSON.stringify(entries))return;
   if(connected&&record&&record!==known)await db.masses.put(record).catch(()=>{});
   if(id!==generation||quiet&&editing)return;
   if(connected){knownDate=target;knownRecord=record;}
   online=connected;
   if(connected&&reading.length&&readingDate===target&&nextRevision!==readingRevision){
    updateReaderPlan(nextEntries,target,nextRevision);
   }
   entries=nextEntries;revision=nextRevision;published=nextPublished;
   message=online?'Repertorio compartido.':'Sin conexión · copia guardada.';render();
  }finally{if(id===generation)finishLoad();}
 }
 async function leave(target){if(editing&&!await confirmBox({title:'¿Salir de la edición?',message:'Hay cambios sin publicar.',okLabel:'Salir sin guardar'}))return;editing=false;await load(target);}
 const gloriaOptions=document.querySelector('#mass-gloria-options');
 const showGloria=document.querySelector('#mass-show-gloria');
 const gloriaLayout=document.querySelector('#mass-gloria-layout');
 const entranceOptions=document.querySelector('#mass-entrance-options');
 const entranceChoice=document.querySelector('#mass-entrance-choice');
 let readingAlternate=null, useAlternate=false;
 let pairedReading=false;

 function alternateForCurrentSong() {
  const primary=reading[position];
  return primary?.moment==='Entrada'&&primary.kind!=='description'&&readingAlternate
    && primary.songId!==readingAlternate.songId ? readingAlternate : null;
 }

 function selectedReading() {
  const alternate=useAlternate&&alternateForCurrentSong();
  return alternate ? {...alternate,moment:'Entrada'} : reading[position];
 }

 entranceChoice.onchange=()=>{
  if (!alternateForCurrentSong()) return;
  useAlternate=entranceChoice.value==='alternate';
  reader();
 };


 function updateReaderPlan(entries,target,revision){
  const current=selectedReading();
  const {songs,alternate}=splitMassEntries(entries,target);
  if(!songs.length){closeSong({refreshMass:false});return;}
  const sameMoment=current.moment?songs.findIndex(entry=>entry.moment===current.moment):-1;
  const sameSong=current.songId?songs.findIndex(entry=>entry.songId===current.songId):-1;
  position=sameMoment>=0?sameMoment:sameSong>=0?sameSong:Math.min(position,songs.length-1);
  reading=songs;
  readingAlternate=alternate;
  readingRevision=revision;
  const updated=selectedReading();
  const sameSelection=current.kind==='description'
   ? updated.kind==='description' && current.moment===updated.moment
   : updated.kind!=='description' && (current.songId && updated.songId
     ? current.songId===updated.songId : current.title===updated.title);
  reader(sameSelection);
 }

 function reader(refresh=false){
  const primary=reading[position];
  if(!primary)return;
  reading[position]=resolveMassSong(primary,getSongs());
  if(readingAlternate) readingAlternate=resolveMassSong(readingAlternate,getSongs());
  const alternate=alternateForCurrentSong();
  entranceOptions.hidden=!alternate;
  if(alternate){
   entranceChoice.options[0].textContent=reading[position].title;
   entranceChoice.options[1].textContent=alternate.title;
   entranceChoice.value=useAlternate?'alternate':'primary';
  }
  const song=selectedReading();
  const pair=canEdit()?massGloriaPair(reading,position):null;
  const gloria=pair&&pairedReading?resolveMassSong(pair,getSongs()):null;
  if(gloria)reading[position+1]=gloria;
  gloriaOptions.hidden=!pair;
  showGloria.checked=Boolean(gloria);
  gloriaLayout.hidden=!gloria;
  openSong(song.kind==='description'?{title:song.moment||song.title,lyrics:descriptionLyrics(song.description),category:'',source:'mass-description'}:song,refresh,gloria);
  nav.hidden=false;
  const moment=gloria?`${song.moment||'Ten piedad'} y Gloria`:song.moment||'';
  const progress=gloria?`${position+1}–${position+2}`:position+1;
  document.querySelector('#mass-reader-position').textContent=`${sundayLabel(readingDate)} · ${moment} · ${progress} de ${reading.length}`;
  prev.disabled=position===0;
  next.disabled=position+(gloria?1:0)>=reading.length-1;
 }

 function start(i){const {songs,alternate}=splitMassEntries(structuredClone(entries),date);reading=songs;readingAlternate=alternate;useAlternate=false;readingDate=date;readingRevision=revision;position=i;pairedReading=false;reader();}
 showGloria.onchange=()=>{
  if(!canEdit()||!massGloriaPair(reading,position))return;
  pairedReading=showGloria.checked;
  if(pairedReading)gloriaLayout.value='columns';
  reader(true);
 };
 prev.onclick=()=>{
  if(position===0)return;
  const previousIsPair=canEdit()&&pairedReading&&position>=2&&massGloriaPair(reading,position-2);
  position-=previousIsPair?2:1;
  reader();
 };
 next.onclick=()=>{
  if(next.disabled)return;
  position+=showGloria.checked?2:1;
  reader();
 };
 function resetReader(){reading=[];readingAlternate=null;useAlternate=false;entranceOptions.hidden=true;pairedReading=false;showGloria.checked=false;gloriaLayout.hidden=true;gloriaOptions.hidden=true;nav.hidden=true;}
 root.addEventListener('input',e=>{if(e.target.dataset.slotSearch!==undefined){renderResults(Number(e.target.dataset.slotSearch),e.target.value);return;}if(e.target.dataset.slotDescription!==undefined)slots[Number(e.target.dataset.slotDescription)].description=e.target.value;});
 root.addEventListener('change',e=>{if(e.target.id==='mass-date'){const target=massDateFromPicker(e.target.value);if(target)leave(target);return;}if(!editing||!canEdit())return;if(e.target.dataset.slotMode!==undefined){slots[Number(e.target.dataset.slotMode)].mode=e.target.value;render();}if(e.target.dataset.slotSong!==undefined){const s=slots[Number(e.target.dataset.slotSong)];if(e.target.value==='__current__')return;const song=getSongs().find(x=>String(x.id)===e.target.value);s.song=song?{songId:String(song.id),title:song.title,lyrics:song.lyrics,category:categoryName(song),key:song.key,chords:song.chords,number:song.number}:null;}});
 root.addEventListener('click',async e=>{if(root.inert)return;const pick=e.target.closest('[data-pick-song]');if(pick&&editing&&canEdit()){const song=getSongs().find(s=>String(s.id)===pick.dataset.pickSong);slots[Number(pick.dataset.pickSlot)].song=song?{songId:String(song.id),title:song.title,lyrics:song.lyrics,category:categoryName(song),key:song.key,chords:song.chords,number:song.number}:null;render();return;}if(e.target.closest('[data-read]'))return start(Number(e.target.closest('[data-read]').dataset.read));if(e.target.dataset.extra!==undefined&&editing&&canEdit()){extras.splice(Number(e.target.dataset.extra),1);render();return;}const action=e.target.closest('[data-act]')?.dataset.act;if(action==='prev')return leave(adjacentMassDate(date,-1));if(action==='next')return leave(adjacentMassDate(date,1));if(action==='refresh')return Promise.all([syncSongs(),leave(date)]);if(action==='start')return start(0);if(action==='readings')return openReadings(date);if(action==='cancel')return leave(date);if(!canEdit()||!online)return;if(action==='edit'){generation++;busy=false;({slots,extras}=slotsFrom(entries.map(e=>resolveMassSong(e,getSongs())),date));editing=true;render();return;}
 if(action==='save'){
  const alternate=slots.find(s=>s.moment===ALTERNATE_ENTRANCE)?.song;
  const primary=slots[0];
  if(alternate&&(primary.mode!=='song'||!primary.song))return toast('Selecciona primero la canción principal de Entrada.');
  if(alternate&&primary.song.songId===alternate.songId)return toast('Selecciona dos canciones distintas para Entrada.');
 }
 if(action==='save'||action==='delete'){const expected=revision,target=date;if(action==='delete'&&!await confirmBox({title:'¿Estás seguro que quieres borrar esta misa?',message:'Se borrará para todos. Las canciones de la biblioteca se conservan.',okLabel:'Borrar misa',danger:true}))return;generation++;busy=true;root.inert=true;try{const record=action==='delete'?await deleteMass(target,expected):await publishMass(target,planEntries(slots,extras),expected);entries=record.entries;revision=record.revision;published=!record.deleted_at;editing=false;await db.masses.put(record).catch(()=>{});message=action==='delete'?'Misa borrada para todos.':'Misa guardada para todos.';render();window.dispatchEvent(new Event('cancionero:mass-updated'));toast(message);}catch(error){message=error.message;const node=root.querySelector('.mass-sync');if(node)node.textContent=message;toast(message,5000);}finally{finishLoad();}}
 });
 function rollover(){const current=massDateFor();if(current!==autoDate){if(date===autoDate&&!editing)date=current;autoDate=current;}}
 function syncMass(target){
  rollover();
  if(document.visibilityState!=='visible'||root.hidden||editing||(target&&target!==date))return;
  if(busy){refreshQueued=true;return;}
  return load(date,{quiet:true});
 }

 function finishLoad(){
  busy=false;
  root.inert=false;
  if(refreshQueued){
   refreshQueued=false;
   queueMicrotask(()=>syncMass());
  }
 }

 document.addEventListener('click',e=>{root.querySelectorAll('.mass-picker[open]').forEach(p=>{if(!p.contains(e.target))p.open=false;});});
 window.addEventListener('beforeunload',e=>{if(editing){e.preventDefault();e.returnValue='';}});
 function refreshSongs(){
  const songs=getSongs();
  entries=entries.map(entry=>resolveMassSong(entry,songs));
  const current=selectedReading();
  const gloria=canEdit()&&pairedReading?massGloriaPair(reading,position):null;
  const changed=entry=>entry&&JSON.stringify(resolveMassSong(entry,songs))!==JSON.stringify(entry);
  if(current&&(changed(current)||changed(alternateForCurrentSong())||changed(gloria)))reader(true);
  if(!editing&&root.children.length)render();
 }
 return {refreshSongs,syncMass,getDate:()=>date,isBusy:()=>busy,getReadingDate:()=>reading.length?readingDate:null,show:(target)=>{rollover();return editing?Promise.resolve():load(target?massDateFromPicker(target)??date:date);},resetReader,isEditing:()=>editing,setCanEdit:allowed=>{
  if(!allowed){editing=false;pairedReading=false;}
  if(reading.length)reader(true);
  if(root.children.length)render();
 }};
}
