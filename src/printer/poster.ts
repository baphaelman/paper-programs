import {$,show,set,download} from '../settings';
import {icon} from '../icons';
import {detokenize,runBasic} from '../interpreter/index.js';

import {posterDots} from './dots';

function renderPoster(canvas:HTMLCanvasElement,text:string){
 const {width,height,marks}=posterDots(text);
 const unit=Math.min(90,3200/(width+3),1900/(height+3));
 canvas.width=Math.ceil((width+3)*unit);canvas.height=Math.ceil((height+3)*unit);
 const ctx=canvas.getContext('2d')!;
 ctx.fillStyle='#fffbed';ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.fillStyle='#142144';
 for(const [x,y] of marks){
  const px=(x+1.5)*unit,py=(y+1.5)*unit;
  ctx.beginPath();ctx.arc(px+unit/2,py+unit/2,.472*unit,0,Math.PI*2);ctx.fill()
 }
}
type Option=[string,string];
const digits=(n:number):Option[]=>Array.from({length:n},(_,i)=>[String(i+1),String(i+1)]);
function step(prompt:string){
 if(prompt.includes('ANOTHER POSTER'))return 'again';
 if(prompt.includes('BEGIN PRINTING'))return 'print';
 if(prompt.includes('IS THIS OK'))return 'check';
 if(prompt.includes('CARRIAGE RETURN'))return 'message';
 if(prompt.includes('INVERSE PRINTING'))return 'ink';
 if(prompt.includes('WIDTH OF THE LETTERS'))return 'width';
 if(prompt.includes('HEIGHT OF THE LETTERS'))return 'height';
 return 'slot'
}
const prompts:Record<string,[string,Option[]]>={
 slot:['Pick any slot. The Apple II will print to a virtual roll of paper here.',digits(7)],
 height:['Choose how tall the letters should be. 1 is the smallest.',digits(8)],
 width:['Choose the letter width. Try the same number for square dots.',digits(8)],
 ink:['Print dark letters or reverse the pattern.',[['Normal','N'],['Inverse','I']]],
 message:['Type a short message and press Return. The original uses capital letters.',[]],
 check:['Check the message on the Apple II screen.',[['Looks good','Y'],['Edit message','N']]],
 print:['The virtual printer is ready. The original program will draw every letter.',[['Print poster',' ']]],
 again:['Your poster is ready. The dots come from the Apple II’s sideways printout.',[['Make another','Y'],['Finish','N']]],
 done:['Your poster stays here until you restart or leave. Save a copy to keep it.',[['Start again','restart']]],
 running:['The Apple II is working…',[]]
};
export function startPoster(r:any,input:Uint8Array,focus:boolean){
 const root=$('panel');
 root.innerHTML=`<div id="posterPrinter">
 <div class="monitorText" role="group" aria-label="Poster Printer" tabindex="0"><div class="appleDisplay">
 <pre id="console" aria-live="polite"></pre>
 <div id="posterBoard" hidden><canvas id="posterArt" role="img"></canvas></div>
 <pre id="paperOutput" class="enlarged" aria-label="Original sideways printout" tabindex="0" hidden></pre>
 </div></div>
 <div id="posterPad" role="group" aria-label="Program controls"></div>
 <p id="keyMode" role="status"></p>
 <div class="printerTools"><div class="tabs" role="group" aria-label="Poster views">
 <button id="monitor" aria-pressed="true">Screen</button><button id="upright" aria-pressed="false" disabled>Poster</button><button id="paper" aria-pressed="false" disabled>Paper</button>
 </div><button type="button" id="savePoster" class="cta" disabled>Save PNG ${icon('down')}</button></div>
 <div class="afterScreen"><button id="runAgain" class="quiet">${icon('reset')} Restart</button><button id="savePaper" class="quiet" disabled>Save printout</button><button id="listing" class="quiet">Save readable listing ${icon('down')}</button></div></div>`;
 const group=root.querySelector<HTMLElement>('.monitorText')!;
 const pad=$('posterPad'),canvas=$('posterArt') as HTMLCanvasElement;
 let active='',message='',paper='',startAt=0,footage='',shown='monitor',closed=false,canFocus=focus;
 let task:ReturnType<typeof runBasic>;
 const fine=matchMedia('(pointer:fine)').matches;
 function view(id:string){
  shown=id;
  for(const button of ['monitor','paper','upright'])$(button).setAttribute('aria-pressed',String(button===id));
  show('console',id==='monitor');show('posterBoard',id==='upright');show('paperOutput',id==='paper');
  if(id==='paper')$('paperOutput').focus({preventScroll:true})
 }
 function usable(value:boolean){
  for(const id of ['paper','upright','savePaper','savePoster'])($(id) as HTMLButtonElement).disabled=!value
 }
 function send(key:string){
  if(key==='restart'){restart();return}
  if(!active||active==='running')return;
  if(active==='again'&&key.toUpperCase()==='Y'){
   startAt=paper.length;footage='';message='';usable(false);view('monitor')
  }
  if(active==='print')startAt=paper.length;
  if(active==='check'&&key==='N')view('monitor');
  canFocus=true;
  task.send(key)
 }
 function controls(next:string){
  if(next===active)return;
  active=next;
  const [hint,opts]=prompts[next];
  set('keyMode',hint);
  pad.replaceChildren();
  pad.classList.toggle('numeric',opts.length>2);
  if(next==='message'){
   const form=document.createElement('form');form.id='posterForm';
   form.innerHTML='<input type="text" id="posterText" aria-label="Poster message" placeholder="Your message" autocomplete="off" spellcheck="false" autocapitalize="characters" required maxlength="200"><button type="submit" class="cta">Return</button>';
   pad.append(form);
   const field=$('posterText') as HTMLInputElement;
   field.value=message;
   form.onsubmit=event=>{
    event.preventDefault();
    const text=field.value.toUpperCase();
    if(!/^[ -\x5e]+$/.test(text)||!text.trim()){set('keyMode','Use letters A–Z, numbers, spaces and standard punctuation.');return}
    message=text;send(text+'\r')
   };
   if(fine){field.focus({preventScroll:true});field.select()}
   return
  }
  for(const [label,key] of opts){
   const b=document.createElement('button');b.type='button';
   b.className=opts.length>2||pad.childElementCount?'secondary':'cta';
   b.textContent=label;b.onclick=()=>send(key);
   pad.append(b)
  }
  if(canFocus&&fine)group.focus({preventScroll:true})
 }
 function restart(){
  task?.dispose();
  active=message=paper=footage='';startAt=0;usable(false);
  view('monitor');controls('running');
  task=runBasic(input,{printer:true,delayScale:.16,
   onScreen(text:string,mode:string){
    if(closed)return;
    set('console',text);
    if(mode==='running')return;
    controls(mode==='done'?'done':step(text.replace(/\s+/g,' ')))
   },
   onPrint(text:string){
    if(closed)return;
    paper=text;footage=text.slice(startAt);
    if(!footage.trim())return;
    canvas.setAttribute('aria-label','Printed poster reading '+message);
    renderPoster(canvas,footage);set('paperOutput',footage);
    usable(true);view('upright')
   },
   onError(msg:string){set('keyMode',msg+'. Restart to try a shorter message.')}
  })
 }
 function keys(ev:KeyboardEvent){
  if(ev.defaultPrevented||ev.metaKey||ev.altKey||ev.ctrlKey||ev.isComposing||document.querySelector('dialog[open]'))return;
  if(ev.target!==document.body&&ev.target!==$('content')&&!group.contains(ev.target as Node)&&!pad.contains(ev.target as Node))return;
  if(active==='message'||active==='running'||active==='done'||shown==='paper')return;
  if(ev.target instanceof HTMLButtonElement&&['Enter',' '].includes(ev.key))return;
  const key=ev.key.toUpperCase();
  if(active==='print'&&(key.length===1||key==='ENTER')){ev.preventDefault();send(' ')}
  else if(prompts[active]?.[1].some(([,k])=>k===key)){ev.preventDefault();send(key)}
 }
 window.addEventListener('keydown',keys);
 for(const id of ['monitor','paper','upright'])$(id).onclick=()=>view(id);
 $('savePoster').onclick=()=>{
  const a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download='Paper Programs - poster.png';a.click()
 };
 $('savePaper').onclick=()=>download('Poster Printer.txt',new TextEncoder().encode(footage),'text/plain');
 $('listing').onclick=()=>download(r.title+' listing.txt',new TextEncoder().encode(detokenize(input)),'text/plain');
 $('runAgain').onclick=restart;
 restart();
 return {dispose(){closed=true;task.dispose();window.removeEventListener('keydown',keys)}}
}
