import {$} from '../settings';
import {icon} from '../icons';
import {artwork} from '../art';
import {readTable,pageURL,pageSize} from './table.js';
import {readFloppyFiles} from './zip.js';
import {recoverLetters} from './audio.js';
import {readDressArchive,readIntegerBasic} from './dress-source.js';
import {letterDesk} from './desk';
import {mountDress} from './dress';

// Keep only a verified selection in this document, so the visitor can turn
// the record over without selecting it twice. A refresh clears it.
let selected:File|undefined;
const archive='https://archive.org/details/floppy-rom-5';
const zipLink='https://archive.org/download/floppy-rom-5/Floppy%20Rom%20%235.zip';
const link=(url:string,title:string)=>`<a href="${url}" target="_blank" rel="noreferrer">${title} ${icon('external')}</a>`;

function sample(raw:Uint8Array,start:number){
 const first=44+Math.floor(Math.max(0,start-1)*16000)*2;
 const data=raw.slice(first,first+8*32000);
 const pcm=new Int16Array(data.buffer);
 for(let j=0;j<pcm.length;j++)pcm[j]=Math.round(pcm[j]*.12*Math.min(1,j/640,(pcm.length-j)/640));
 const header=raw.slice(0,44),view=new DataView(header.buffer);
 view.setUint32(4,data.length+36,true);view.setUint32(40,data.length,true);
 return URL.createObjectURL(new Blob([header,data],{type:'audio/wav'}))
}

export function mountRecord(r:any,direct:boolean){
 const dress=r.engine==='dress',side=dress?1:2;
 const source=$('printView'),workspace=$('work');
 source.className='flexSource';
 source.setAttribute('aria-label','Floppy ROM No. 5 · Side '+side);
 const flip=dress?'floppy-letters':'floppy-dress';
 source.innerHTML=`
 <div class="flexLabel"><span>Floppy ROM No. 5</span> Side ${side}</div>
 <div class="flexWindow">
   <div class="flexDrawing">${artwork(r.id)}<small>Illustration</small></div>
   <button type="button" class="flexImage" hidden><img alt="Table III, the letter writer printed in the upper left of page 94"><span>${icon('expand')} Enlarge page</span></button>
   <button type="button" class="flexWave" hidden aria-label="Play eight seconds of data tones"><canvas width="850" height="140"></canvas><span>${icon('play')} Hear the record · 8 s</span></button>
 </div>
 <div class="flexActions">
   ${dress?'':`<button class="cta flexRead" type="button">Read page 94 &amp; run ${icon('right')}</button>
   <p class="note">Internet Archive · 3.1 MB · ${link(r.url,'View issue')}</p>`}
   <div class="flexGet">${link(zipLink,'Download record ZIP')}<span>11 MB</span></div>
   <p class="note">From the ${link(archive,'Internet Archive')}. Keep the ZIP closed. Choose it below to read the grooves on this device. One ZIP holds both sides.</p>
   <button class="secondary flexChoose" type="button">Choose record ZIP</button>
   <input class="flexFile" type="file" accept=".zip,application/zip" hidden>
   <button class="cta flexApple" type="button" ${dress?'disabled':'hidden'}>Load Apple Integer BASIC &amp; run ${icon('right')}</button>
   ${dress?'<p class="note appleNote">This button reads 12 KB of Apple Integer BASIC from the Apple II mirror.</p>':''}
 </div>
 <p class="flexStatus" role="status" aria-live="polite"></p>
 <a href="#item/${flip}" class="link flexFlip">Turn over · ${dress?'Letter writer':'Dress pattern'} ${icon('right')}</a>
 <dialog class="flexZoom" aria-label="Interface Age, September 1978, page 94">
  <div><button class="secondary flexSize">Zoom in</button><button class="secondary flexClose">Close ${icon('close')}</button></div>
  <section tabindex="0" aria-label="Zoomable magazine page"><img alt="The printed letter writer. Table III is at the top left."></section>
 </dialog>`;
 const get=<T extends HTMLElement=HTMLElement>(sel:string)=>source.querySelector<T>(sel)!;
 const read=get<HTMLButtonElement>('.flexRead'),file=get<HTMLInputElement>('.flexFile');
 const apple=get<HTMLButtonElement>('.flexApple'),choose=get<HTMLButtonElement>('.flexChoose');
 const zoom=get<HTMLDialogElement>('.flexZoom'),size=get('.flexSize'),viewport=get('section');
 const status=get('.flexStatus'),image=get<HTMLButtonElement>('.flexImage'),wave=get<HTMLButtonElement>('.flexWave'),drawing=get('.flexDrawing');
 const audio=new Audio();
 let pending:AbortController|undefined,dead=false,photo='',sound='',
     fromPage:Uint8Array|undefined,fromDisc:Uint8Array|undefined,
     dressData:Awaited<ReturnType<typeof readDressArchive>>|undefined,
     machine:ReturnType<typeof mountDress>|undefined,
     desk:ReturnType<typeof letterDesk>|undefined;
 const initial=()=>{
  workspace.innerHTML=`<section class="flexStart"><div class="over">Interface Age &nbsp; / &nbsp; September 1978</div>
   <h2>${dress?'How do you print a dress?':'A letter hidden in 42 rows'}</h2>
   ${dress?`<p>In 1978 the editors of <em>Interface Age</em> imagined picking out a dress on your TV and printing the pattern at home that evening. To try it, you needed a turntable.</p>
   <p>The first side of this record carries the program and the front yoke, the piece that fits across the shoulders. Its archive also has four lists of numbers for the printer.</p>
   <p><b>Start with the record ZIP.</b> If you already chose it on the other side, it’s here until you reload.</p>`:
   `<p>On page 94 you’ll see a table of numbers. We read all 1,338 digits, two at a time. They gave us the very same program we heard on the other side of a dress pattern.</p>
   <p><b>Choose Read page 94 &amp; run</b> to try it straight from the magazine. Or choose the record ZIP to recover the program from the sound.</p>
   <p>Once it’s running, change the name and watch how the computer greets the recipient.</p>`}
   <p class="note">Your files and anything you type stay in this tab.</p></section>`
 };
 initial();
 const extra=document.createElement('p');extra.className='note';
 extra.innerHTML=`${link(archive,'Floppy ROM No. 5 · recording')} · ${dress?
   'The title and program load into a simulated Apple II. The recording was archived by Random Tek. The printer uses wider strokes when a whole sheet is fitted to the screen. Enlarge it to inspect the characters. The four numbered choices use the ZIP’s text, checked against the printed listings.':
   'The original Z80 instructions compose the letter. The address tape, keyboard and printer are simulated. The form and fictional example are new. The record transfer was archived by Random Tek.'}`;
 $('facts').querySelector('section')?.append(extra);
 function pause(){
  audio.pause();audio.currentTime=0;
  wave.querySelector('span')!.innerHTML=icon('play')+' Hear the record · 8 s';
  wave.setAttribute('aria-label','Play eight seconds of data tones')
 }
 audio.onended=pause;
 wave.onclick=async()=>{
  if(!audio.paused){pause();return}
  try{
   await audio.play();if(dead)return;
   wave.querySelector('span')!.innerHTML=icon('pause')+' Stop sound';
   wave.setAttribute('aria-label','Stop sound')
  }catch{if(!dead)status.textContent='Sound unavailable. Your program still works.'}
 };
 const illustration=(raw:Uint8Array,at:number)=>{
  if(sound)URL.revokeObjectURL(sound);
  sound=sample(raw,at);audio.src=sound;
  const canvas=get<HTMLCanvasElement>('.flexWave canvas'),ctx=canvas.getContext('2d')!;
  const data=new Int16Array(raw.buffer,raw.byteOffset+44,(raw.length-44)/2);
  const offset=Math.floor(Math.max(0,at-1)*16000);
  ctx.clearRect(0,0,850,140);
  for(let i=0;i<170;i++){
   let sum=0;
   for(let j=0;j<750;j++){const a=data[offset+i*750+j]||0;sum+=a*a}
   const height=Math.min(69,Math.max(1,Math.sqrt(sum/750)/320));
   ctx.fillStyle=i<21?'#ffbd36':'#fff8e4';ctx.fillRect(i*5,70-height,3,2*height)
  }
 };
 function fit(big:boolean){
  viewport.classList.toggle('detail',big);size.textContent=big?'Fit page':'Zoom in';
  viewport.scrollTo(0,0);viewport.focus({preventScroll:true})
 }
 image.onclick=()=>{zoom.showModal();fit(false)};
 size.onclick=()=>fit(!viewport.classList.contains('detail'));
 get('.flexClose').onclick=()=>zoom.close();
 const compare=(channel:string)=>{
  const data=channel==='page'?fromPage:fromDisc;
  if(!data)return;
  if(fromPage&&fromDisc&&!fromPage.every((n,i)=>fromDisc![i]===n))throw Error('Unmatched program.');
  if(desk)desk(data);else desk=letterDesk(workspace,data);
  drawing.hidden=true;image.hidden=channel!=='page';wave.hidden=!image.hidden;
  read.innerHTML=(fromPage?(channel==='page'?'Enlarge page 94':'Use printed page'):'Read page 94 &amp; run')+' '+icon(channel==='page'?'expand':'right');
  read.setAttribute('aria-haspopup',channel==='page'?'dialog':'false');
  choose.textContent=fromDisc?(channel==='record'?'Record ZIP verified':'Use record ZIP'):'Choose record ZIP';
  choose.disabled=channel==='record';
  status.textContent=(channel==='page'?'Reading from print. ':'Reading from the record. ')+(fromPage&&fromDisc?'All 669 bytes match across both sources.':'669 bytes verified.')
 };
 const wait=(text:string)=>{
  pending?.abort();pause();status.textContent=text;
  pending=new AbortController();return pending
 };
 async function scan(){
  const job=wait('Reading 42 rows of numbers on page 94…');
  if(fromPage){compare('page');return}
  read.disabled=true;
  const timer=window.setTimeout(()=>job.abort(),40000);
  try{
   const res=await fetch(pageURL,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:job.signal});
   if(!res.ok||Number(res.headers.get('content-length')??pageSize)!==pageSize){await res.body?.cancel();throw Error('Unexpected response.')}
   const blob=await res.blob();job.signal.throwIfAborted();
   const code=await readTable(blob);job.signal.throwIfAborted();
   if(dead||pending!==job)return;
   photo=URL.createObjectURL(blob);
   get<HTMLImageElement>('.flexImage img').src=photo;
   get<HTMLImageElement>('.flexZoom img').src=photo;
   fromPage=code;compare('page')
  }catch{
   if(!dead&&pending===job)status.textContent='Couldn’t verify page 94. Retry the scan or use the record ZIP.'
  }finally{
   window.clearTimeout(timer);read.disabled=false
  }
 }
 async function useFile(f:File){
  const job=wait(dress?'Reading the three recordings and four listings…':'Reading two recordings of the letter writer…');
  choose.disabled=true;
  try{
   if(dress){
    const material=await readDressArchive(f,job.signal);job.signal.throwIfAborted();
    dressData=material;
    const track=material.tracks[1];illustration(track.raw,track.start);
    drawing.hidden=true;wave.hidden=false;apple.disabled=false;
    choose.textContent='Record ZIP verified';choose.disabled=true;
    status.textContent='Side 1 is ready. Choose the Apple button to start.';
   }else{
    const tracks=await readFloppyFiles(f,2,job.signal);
    const result=await recoverLetters([tracks.LETTER2,tracks.LETTER3]);job.signal.throwIfAborted();
    illustration(tracks.LETTER2,result.pair[0].blocks[0].stamp);
    fromDisc=result.program;compare('record')
   }
   selected=f
  }catch{
   if(!dead&&pending===job){
    status.textContent=typeof DecompressionStream==='undefined'?'This browser cannot open ZIPs. Use an up-to-date browser.':'Choose the unchanged Floppy Rom #5 ZIP from the Internet Archive. No file was uploaded.';
    if(f===selected)selected=undefined
   }
  }finally{choose.disabled=!!dressData||!!fromDisc&&!wave.hidden}
 }
 apple.onclick=async()=>{
  if(!dressData||machine)return;
  const job=wait('Reading 12 KB of Apple Integer BASIC from the Apple II mirror…');
  const timer=window.setTimeout(()=>job.abort(),30000);
  apple.disabled=true;
  try{
   const system=await readIntegerBasic(job.signal);
   job.signal.throwIfAborted();
   machine=mountDress(workspace,{...dressData,system});
   apple.textContent='Apple Integer BASIC loaded';
   get('.appleNote').textContent='Loaded 12 KB of Apple Integer BASIC from the Apple II mirror.';
   status.textContent='The title, program and first yoke came from the record. The numbered pieces came from text in the ZIP.'
  }catch{
   job.abort();if(dead)return;
   apple.disabled=false;status.textContent='Couldn’t verify the Apple software. Retry the 12 KB request. Your ZIP is still here.'
  }finally{window.clearTimeout(timer)}
 };
 choose.onclick=()=>{
  if(fromDisc){wait('');compare('record');return}
  file.click()
 };
 file.onchange=()=>{const f=file.files?.[0];file.value='';if(f)void useFile(f)};
 if(read)read.onclick=()=>{if(fromPage&&!image.hidden)image.click();else void scan()};
 // A shared URL alone never starts a network request.
 if(selected)void useFile(selected);
 else if(direct&&!dress)void scan();
 return ()=>{
  dead=true;pending?.abort();machine?.dispose();pause();audio.removeAttribute('src');audio.load();
  if(zoom.open)zoom.close();
  if(photo)URL.revokeObjectURL(photo);if(sound)URL.revokeObjectURL(sound);
  source.replaceChildren();workspace.replaceChildren()
 }
}
