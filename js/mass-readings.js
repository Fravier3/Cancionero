import {$} from './util.js';
import {hasAdventCorona,sundayLabel} from './dates.js';
import {cachedReadings,fetchReadings,refreshPsalm,saveReadings} from './gospel.js';
import {lectionaryFor} from './lectionary.js';

const ALMA_DE_CRISTO=`Alma de Cristo, santifícame.
Cuerpo de Cristo, sálvame.
Sangre de Cristo, embriágame.
Agua del costado de Cristo, lávame.
Pasión de Cristo, confórtame.
¡Oh, buen Jesús!, óyeme.
Dentro de tus llagas, escóndeme.
No permitas que me aparte de Ti.
Del maligno enemigo, defiéndeme.
En la hora de mi muerte, llámame.
Y mándame ir a Ti.
Para que con tus santos te alabe.
Por los siglos de los siglos. Amén.`;

export function initMassReadings({getDate,getAdventLyrics,getFontSize,fontSteps}){
  const adventButton=$('#mass-open-advent');
  const dialog=$('#mass-readings');
  const heading=$('#mass-readings-title');
  const dateLabel=$('#mass-readings-date');
  const choice=$('#mass-readings-choice');
  const status=$('#mass-readings-status');
  const scroll=$('#mass-reading-scroll');
  const title=$('#mass-reading-title');
  const reference=$('#mass-reading-reference');
  const text=$('#mass-reading-text');
  const prev=$('#mass-readings-prev');
  const next=$('#mass-readings-next');
  const smaller=$('#mass-readings-smaller');
  const bigger=$('#mass-readings-bigger');
  const retry=$('#mass-readings-retry');
  const celebration=$('#mass-readings-celebration');
  const fallback=$('#mass-readings-fallback');
  const footer=dialog.querySelector('.mass-readings-footer');
  let date,lectionary,readings=[],request=0,font=0,closing=false,adventOpen=false,selectedLabel='',readingSet=null,loading=false,psalmDirty=false;

  function display({resetScroll=true}={}){
    const index=readings.findIndex(reading=>reading.label===selectedLabel);
    const reading=readings[index];
    for(const button of choice.querySelectorAll('button')){
      button.setAttribute('aria-pressed',String(button.dataset.reading===selectedLabel));
    }
    title.textContent=reading?.label||'';
    reference.textContent=reading?.title||'';
    text.textContent=reading?.text||'';
    prev.disabled=index<=0;
    next.disabled=index<0||index>=readings.length-1;
    if(resetScroll)scroll.scrollTop=0;
  }

  function setReadings(result,{preserve=false}={}){
    const previousLabel=selectedLabel;
    readings=result?.readings||[];
    const keepSelection=preserve&&readings.some(reading=>reading.label===previousLabel);
    const firstReading=readings.find(reading=>reading.label==='Primera lectura')??readings[0];
    selectedLabel=keepSelection?previousLabel:firstReading?.label??'';
    choice.replaceChildren(...readings.map(reading=>{
      const button=document.createElement('button');
      button.type='button';
      button.className='mass-reading-choice';
      button.dataset.reading=reading.label;
      button.textContent=reading.label;
      button.setAttribute('aria-controls','mass-reading-scroll');
      button.onclick=()=>{selectedLabel=reading.label;display();};
      return button;
    }));
    display({resetScroll:!keepSelection});
  }

  function setStatus(message=''){
    status.textContent=message;
    status.hidden=!message;
  }

  async function load(force=false){
    const token=++request;
    loading=true;
    const previous=cachedReadings(date);
    if(!force){readingSet=previous;setReadings(previous);}
    retry.hidden=true;
    fallback.hidden=true;
    setStatus(readings.length?'':'Cargando las lecturas…');
    const result=await fetchReadings(date,{force,previous}).catch(()=>null);
    if(token!==request||!dialog.open)return;
    loading=false;
    if(!result){
      setStatus('No se pudieron cargar las lecturas.');
      fallback.hidden=!lectionary.differentCalendar;
      retry.hidden=false;
      return;
    }
    readingSet=result;
    saveReadings(result);
    setReadings(result,{preserve:true});
    setStatus(result.usedOfflineCopy?'Mostrando las lecturas guardadas.':'');
    retry.hidden=!result.usedOfflineCopy;
    if(psalmDirty){psalmDirty=false;syncPsalm(date);}
  }

  async function syncPsalm(target=date){
    if(!dialog.open||footer.hidden||target!==date)return;
    if(loading){psalmDirty=true;return;}
    const previous=readingSet;
    const generation=request;
    const updated=await refreshPsalm(previous);
    if(!updated||request!==generation||readingSet!==previous||!dialog.open)return;
    readingSet=updated;
    readings=updated.readings;
    saveReadings(updated);
    if(selectedLabel==='Salmo responsorial')display({resetScroll:false});
  }

  function setFont(index){
    font=Math.max(0,Math.min(fontSteps.length-1,index));
    text.style.setProperty('--fs',`${fontSteps[font]}px`);
    smaller.disabled=font===0;
    bigger.disabled=font===fontSteps.length-1;
  }

  function showDialog(headingText='Lecturas de la misa',{singleText=false}={}){
    closing=false;
    heading.textContent=headingText;
    dateLabel.hidden=celebration.hidden=choice.hidden=title.hidden=reference.hidden=footer.hidden=singleText;
    setFont(fontSteps.indexOf(getFontSize()));
    dialog.showModal();
    history.pushState({...history.state,massReadings:true},'');
  }

  function open(target){
    if(!target||dialog.open)return;
    lectionary=lectionaryFor(target);
    if(!lectionary)return;
    date=target;
    dateLabel.textContent=sundayLabel(date);
    celebration.textContent=lectionary.title||'';
    fallback.querySelector('a').href=lectionary.url;
    showDialog();
    load();
  }

  function openSingleText(headingText,body){
    setStatus();
    fallback.hidden=true;
    text.textContent=body;
    showDialog(headingText,{singleText:true});
    scroll.scrollTop=0;
  }

  function refreshAdvent(){
    adventButton.hidden=!hasAdventCorona(getDate());
    if(!adventOpen)return;
    if(adventButton.hidden){
      dismiss();
      return;
    }
    const lyrics=getAdventLyrics();
    if(text.textContent!==lyrics)text.textContent=lyrics;
    setStatus(lyrics?'':'La letra aún no está disponible en la biblioteca de este dispositivo.');
  }

  function openAdvent(){
    if(dialog.open||!hasAdventCorona(getDate()))return;
    openSingleText('Ven, ven Señor no tardes',getAdventLyrics());
    adventOpen=true;
    refreshAdvent();
  }

  function close(){
    if(!dialog.open)return;
    request++;
    loading=false;
    psalmDirty=false;
    readingSet=null;
    closing=false;
    adventOpen=false;
    dialog.close();
  }

  function dismiss(){
    if(closing)return;
    if(history.state?.massReadings){
      closing=true;
      history.back();
    }else close();
  }

  function step(direction){
    const index=readings.findIndex(reading=>reading.label===selectedLabel);
    const reading=readings[index+direction];
    if(index<0||!reading)return;
    selectedLabel=reading.label;
    display();
  }

  $('#mass-open-readings').onclick=()=>open(getDate());
  $('#mass-open-prayer').onclick=()=>{
    if(!dialog.open)openSingleText('Oración Alma de Cristo',ALMA_DE_CRISTO);
  };
  adventButton.onclick=openAdvent;
  $('#mass-readings-close').onclick=dismiss;
  dialog.addEventListener('cancel',event=>{event.preventDefault();dismiss();});
  prev.onclick=()=>step(-1);
  next.onclick=()=>step(1);
  smaller.onclick=()=>setFont(font-1);
  bigger.onclick=()=>setFont(font+1);
  retry.onclick=()=>load(true);

  return {open,syncPsalm,isOpen:()=>dialog.open,close,refreshAdvent};
}
