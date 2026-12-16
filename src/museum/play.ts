import {onArchive} from '../sampler/archive';
import {$,data,local,set,escape as esc,show,bytes,sha} from '../settings';
import {runBasic,detokenize} from '../interpreter/index.js';
import {pennantExample} from '../interpreter/example.js';
import {available,recover} from '../sampler/index'
import {viewRecord,storeScan,hasScan} from './scans';
import {inspectConversion} from '../red2blue/index.js';
let basic:any,mp3:HTMLAudioElement|undefined,drawFrame=0;
let frame:HTMLIFrameElement|undefined,playing='',frameReady=false;
const opened=new Map<string,Uint8Array>();
const target=$('play');
function framePost(){
 if(!frameReady)return;
 frame!.contentWindow!.postMessage(playing?{type:'paper-open',title:playing}:{type:'paper-sleep'},'*')
}
window.addEventListener('message',e=>{
 if(!frame||e.source!==frame.contentWindow)return;
 if(e.data?.type==='paper-ready'){frameReady=true;framePost()}
 if(e.data?.type==='paper-size'&&Number.isFinite(e.data.height))frame.style.height=Math.min(2400,Math.max(240,e.data.height+6))+'px'
});
export function dispose(){
 basic?.dispose();basic=null;mp3?.pause();cancelAnimationFrame(drawFrame);mp3=undefined;
 if(frame){playing='';framePost();frame.hidden=true}
}
// A sandboxed frame cannot steal focus. Pass only the active player's
// printable keys until the user moves keyboard focus into the machine.
window.addEventListener('keydown',e=>{
 if(!playing||!frameReady||!frame||e.defaultPrevented||e.metaKey||e.altKey||e.ctrlKey||e.isComposing)return;
 if(e.target!==document.body&&e.target!==$('content'))return;
 const key=({Enter:'\r',Backspace:'\b',ArrowLeft:'\b',ArrowRight:'\x15',Escape:'\x1b'} as Record<string,string>)[e.key]||e.key;
 if(key.length===1&&key.charCodeAt(0)<128){e.preventDefault();frame.contentWindow?.postMessage({type:'paper-key',key},'*')}
})
function privateScreen(r:any){
 const title=r.title;
 if(!frame){
  frame=document.createElement('iframe');frame.className='player-frame';
  frame.sandbox.add('allow-scripts','allow-downloads');frame.srcdoc=local.player;target.append(frame);
 }
 playing=title;frame.hidden=false;frame.title='Apple II · '+title;framePost()
}
export function runTitle(r:any,pennants=false){
 const player=$('panel');
 const title=r?.title||'Paper Pennants';
 player.innerHTML='<div class="entryTop"><a class="link" href="'+(r?'#item/'+r.id:'#collection')+'">← '+(r?'About this program':'Collection')+'</a><span class="mono">'+(r&&local?'Apple II Plus · Original program':r?'Applesoft text interpreter':'New BASIC example')+'</span></div>';
 if(r&&local){privateScreen(r);return}
 if(r&&hasScan(r.id)){
   const look=document.createElement('button');look.className='secondary';look.textContent='Inspect scanned page';look.onclick=()=>viewRecord(r);
   player.querySelector('.entryTop')!.append(look)
 }
 const input=pennants?pennantExample():opened.get(r.id);
 if(!input){location.replace('#item/'+r.id);return}
 player.insertAdjacentHTML('beforeend','<h2 class="entryTitle">'+esc(title)+'</h2><div class="readerBox"><div class="monitorText" tabindex="0" aria-label="Program display"><pre id="console"></pre></div><div><h3>Keyboard</h3><p class="controlsHelp">'+esc(r?.hint||'Type one word and press Return. Your program runs on this page.')+'</p><form id="keyboard"><label for="line">Send a line</label><input id="line" type="text" autocomplete="off" spellcheck="false" autocapitalize="characters"><button class="cta" id="submitLine" type="submit">Return</button><button id="runAgain" type="button" class="secondary">Restart</button></form><p class="statusMsg" id="keyMode" role="status"></p><button class="quiet" id="listing">Save readable listing ↓</button></div></div><p class="note">This interpreter supports text only. Random choices, number formatting and timing may differ from Apple hardware.</p>');
 const entry=$('line') as HTMLInputElement;let state='running';
 basic=runBasic(input,{onScreen:(screen:string,mode:string)=>{
  set('console',screen);state=mode;
  set('keyMode',({key:'Press a key to respond immediately.',line:'Press Return after typing.',running:'Running…',done:'Program finished.'} as any)[mode]);
  set('submitLine',mode==='key'?'Space':'Return');
  ($('submitLine') as HTMLButtonElement).disabled=!['key','line'].includes(state);
  entry.readOnly=mode==='done';
 },onError:(message:string)=>set('keyMode',message)});
 entry.oninput=()=>{if(state==='key'&&entry.value){const s=entry.value;entry.value='';basic.send(s[0])}};
 $('keyboard').onsubmit=e=>{e.preventDefault();if(['line','key'].includes(state)){basic.send(state==='key'?' ':entry.value+'\r');entry.value='';entry.focus()}};
 $('runAgain').onclick=()=>{dispose();runTitle(r,pennants)};
 $('listing').onclick=()=>{
  const a=document.createElement('a');a.href='data:text/plain;charset=utf-8,'+encodeURIComponent(detokenize(input));a.download=title+'.txt';a.click()
 };
 entry.focus({preventScroll:true})
}
export function setupBasic(r:any){
 const input=$('loadFile') as HTMLInputElement;
 if(!input)return;
 async function checkFile(file:Blob){
   const onPage=available(r.id)&&file.size>50000;
   if(!onPage&&file.size>50000)throw Error('Check the selected file.');
   const {bytes:raw,image}=onPage?await recover(file,r.id):{bytes:new Uint8Array(await file.arrayBuffer()),image:null};
   if(!r.programHashes.includes(await sha(raw)))throw Error('No exact match for this edition. Please check the selected file.');
   if(!input.isConnected)return;
   detokenize(raw);opened.set(r.id,raw);
   if(image){try{await storeScan(r,image,0,true)}catch{/* Small devices can run a verified file even when a full-page preview cannot fit. */}}
   if(input.isConnected&&!$('record').hidden)location.hash='run/'+r.id
 }
 input.onchange=async()=>{
  const file=input.files?.[0];if(!file)return;
  try{
   set('fileMessage','Reading the program on this device…');
   await checkFile(file)
  }catch(e){if(input.isConnected)set('fileMessage','Could not verify this file. Check the edition and use the original PDF or a matching reader output.')}
  input.value=''
 }
 onArchive(r,checkFile);

 if(opened.has(r.id))show('reopen',true)
}
export function pcDemo(){
 const form=$('convertForm') as HTMLFormElement;
 form.onsubmit=e=>{
  e.preventDefault();
  const message=($('appleText') as HTMLTextAreaElement).value.replace(/\r?\n/g,'\r');
  if(/[^\x20-\x7e\r]/.test(message)||message.length>4096){set('pcResult','Use plain English letters, punctuation and numbers.');set('convertedRaw','');return}
  const source=Uint8Array.from(message,c=>c.charCodeAt(0)|128);
  const {output,steps}=inspectConversion(source);
  set('pcResult',String.fromCharCode(...output.slice(0,-1)));
  const n=message.split('\r').length-1;
  set('convertedRaw',source.length+' input bytes → '+output.length+' output bytes. '+n+' line feed'+(n===1?'':'s')+' and one end marker added. '+steps+' instructions.');
  show('conversion',true);
 }
}
export function concert(){
 const tracks=[{label:'From Bach’s score · 30 seconds',file:data.audio,desc:data.track.description}];
 if(local)tracks.unshift({label:'From the magazine · 48 seconds',file:local.tracks[0].audio,desc:'Recreated from the two scanned magazine pages. The two parts play in reverse after the midpoint.'},{label:'Opening tune · 7 seconds',file:local.tracks[1].audio,desc:'The shorter example from the same article. Two tones are above the listening range.'});
 const audio=$('concert') as HTMLAudioElement,graph=$('notes') as HTMLCanvasElement,ctx=graph.getContext('2d')!;
 mp3=audio;
 let events:any[]=[];
 const select=(i:number)=>{
  audio.pause();cancelAnimationFrame(drawFrame);
  const curr=tracks[i];audio.src='data:audio/mpeg;base64,'+curr.file;audio.load();
  set('trackDetail',curr.desc);
  const old=i<tracks.length-1;
  if(old){
   let t=0;events=[];
   for(const [ticks,...hz] of local.tracks[i].pitches){
    hz.forEach((p:number,j:number)=>{if(p>0)events.push([t,ticks/60,69+12*Math.log2(p/440),j+1])});t+=ticks/60
   }
  }else events=data.track.notes;
  show('newMusic',!old);draw();
  $('tracks').querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))
 };
 function draw(){
  graph.setAttribute('aria-valuemax',String(Math.ceil(audio.duration||30)));graph.setAttribute('aria-valuenow',String(Math.floor(audio.currentTime||0)));
  const w=graph.width,h=graph.height,len=audio.duration||Math.max(...events.map(e=>e[0]+e[1])),min=Math.min(...events.map(e=>e[2])),max=Math.max(...events.map(e=>e[2]));
  ctx.clearRect(0,0,w,h);ctx.fillStyle='#d2d6d4';
  for(let j=1;j<6;j++)ctx.fillRect(0,j*h/6,w,2);
  ctx.fillRect(w/2,0,2,h);
  for(const [t,n,m,v] of events){
   ctx.fillStyle=v===1?'#1448c9':'#df4a2c';
   ctx.fillRect(t/len*w,10+(h-30)*(max-m)/(max-min),Math.max(3,n/len*w-3),9)
  }
  ctx.fillStyle='#172043';ctx.fillRect(w*(audio.currentTime||0)/len,0,4,h);
 }
 for(const [i,tr] of tracks.entries()){
  const b=document.createElement('button');b.textContent=tr.label;
  b.onclick=()=>select(i);$('tracks').append(b)
 }
 select(0);
 const step=()=>{draw();if(!audio.paused)drawFrame=requestAnimationFrame(step)};
 audio.onplaying=()=>{cancelAnimationFrame(drawFrame);step()};audio.onseeked=audio.onloadedmetadata=draw;
 graph.onkeydown=e=>{
  if(!audio.duration)return;
  const move=({ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1,Home:-audio.duration,End:audio.duration} as any)[e.key];
  if(!move)return;
  e.preventDefault();audio.currentTime=Math.max(0,Math.min(audio.duration,audio.currentTime+move))
 };
 graph.onclick=e=>{if(audio.duration)audio.currentTime=audio.duration*(e.clientX-graph.getBoundingClientRect().left)/graph.clientWidth}
}
