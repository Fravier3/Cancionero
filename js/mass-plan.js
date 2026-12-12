import {searchText} from './search.js';
import {norm} from './util.js';
export const MOMENTS=['Entrada','Ten piedad','Gloria','Interleccional','Ofertorio','Santo','Cordero','Comunión','Despedida'];
export const descriptionLyrics=text=>'Cantaremos:\n\n“'+String(text).trim().replace(/[.…]+$/u,'')+'...”';
const ALTERNATE_ENTRANCE_DATE = '2026-12-13';
export const ALTERNATE_ENTRANCE = 'Entrada alternativa';

export function splitMassEntries(entries, date) {
 if (date !== ALTERNATE_ENTRANCE_DATE) return {songs:entries, alternate:null};
 return {
  songs:entries.filter(entry=>entry.moment!==ALTERNATE_ENTRANCE),
  alternate:entries.find(entry=>entry.moment===ALTERNATE_ENTRANCE&&entry.kind==='song')||null
 };
}

export function slotsFrom(entries,date){const {songs,alternate}=splitMassEntries(entries,date);const slots=MOMENTS.map(moment=>({moment,mode:'song',song:null,description:''})),extras=[];for(const entry of songs){let i=MOMENTS.indexOf(entry.moment);if(i<0){const names={'Piedad':'Ten piedad','Aleluya':'Interleccional','Cordero de Dios':'Cordero','Salida':'Despedida'};i=MOMENTS.indexOf(names[entry.category]||entry.category);}if(i<0||slots[i].song||slots[i].description)i=slots.findIndex(s=>!s.song&&!s.description);if(i<0){extras.push(entry);continue;}slots[i]=entry.kind==='description'?{moment:MOMENTS[i],mode:'description',song:null,description:entry.description||entry.lyrics}:{moment:MOMENTS[i],mode:'song',song:entry,description:''};}if(date===ALTERNATE_ENTRANCE_DATE)slots.splice(1,0,{moment:ALTERNATE_ENTRANCE,mode:'song',song:alternate,description:''});return {slots,extras};}
export function planEntries(slots,extras=[]){return [...slots.flatMap(s=>s.mode==='description'?(s.description.trim()?[{moment:s.moment,kind:'description',description:s.description.trim(),title:s.moment,lyrics:descriptionLyrics(s.description),category:s.moment}]:[]):s.song?[{...s.song,moment:s.moment,kind:'song'}]:[]),...extras];}

// Resolve shared songs by stable ID; legacy plans match their original text.
export function resolveMassSong(entry,songs){
 if(entry.kind==='description')return entry;
 let song=entry.songId?songs.find(s=>String(s.id)===entry.songId):null;
 if(!song&&!entry.songId){
  const sameTitle=songs.filter(s=>searchText(s.title)===searchText(entry.title));
  const exact=sameTitle.filter(s=>searchText(s.lyrics)===searchText(entry.lyrics));
  const matches=exact.length?exact:sameTitle.length?sameTitle:songs.filter(s=>searchText(s.lyrics)===searchText(entry.lyrics));
  if(matches.length===1)song=matches[0];
 }
 return song?{...entry,songId:String(song.id),title:song.title,lyrics:song.lyrics,key:song.key,chords:song.chords||[],number:song.number||'',audio_path:song.audio_path||''}:entry;
}

export function massGloriaPair(entries, position) {
 const piedad = entries[position];
 const gloria = entries[position + 1];
 if (!piedad || !gloria || piedad.kind === 'description' || gloria.kind === 'description') return null;
 const moment = norm(piedad.moment || piedad.category);
 const gloriaMoment = norm(gloria.moment || gloria.category);
 return ['piedad', 'ten piedad', 'senor ten piedad'].includes(moment) && gloriaMoment === 'gloria' ? gloria : null;
}
