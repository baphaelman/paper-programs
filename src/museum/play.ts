import {$,data,local,set,escape as esc,show,bytes,sha} from '../settings';
import {runBasic,detokenize} from '../interpreter/index.js';
import {pennantExample} from '../interpreter/example.js';
import {available,recover} from '../sampler/index'
import {icon} from '../icons';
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
 if(!playing||($('zoom') as HTMLDialogElement).open||!frameReady||!frame||e.defaultPrevented||e.metaKey||e.altKey||e.ctrlKey||e.isComposing)return;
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
export function savedTitle(id:string){return opened.has(id)}
export async function readBasic(r:any,file:Blob){
 const fromScan=available(r.id)&&file.size>50000;
 if(!fromScan&&file.size>50000)throw Error('Choose the exact edition.');
 const {bytes:raw,image}=fromScan?await recover(file,r.id):{bytes:new Uint8Array(await file.arrayBuffer()),image:null};
 if(!r.programHashes.includes(await sha(raw)))throw Error('No match.');
 detokenize(raw);opened.set(r.id,raw);
 return image
}
export function runTitle(r:any,pennants=false,focus=false){
 const player=$('panel');
 const title=r.title;
 show('play',true);show('work',false);player.replaceChildren();
 if(!pennants&&local){privateScreen(r);return}
 const input=pennants?pennantExample():opened.get(r.id);
 if(!input)return;
 player.innerHTML=`<div class="monitorText" role="group" aria-label="Program screen" tabindex="0"><pre id="console" aria-live="polite"></pre></div>
 <form id="keyboard"><input id="line" type="text" aria-label="Type an answer" autocomplete="off" spellcheck="false" autocapitalize="characters" placeholder="Type your answer">
 <button class="cta" id="submitLine" type="submit">Return</button><button id="runAgain" type="button" class="secondary" title="Restart program">${icon('reset')} Restart</button></form>
 <p id="keyMode" class="controlsHelp" role="status"></p>
 <button class="quiet" id="listing">Save readable listing ${icon('down')}</button>`;
 const entry=$('line') as HTMLInputElement;let state='running';
 basic=runBasic(input,{onScreen:(screen:string,mode:string)=>{
  set('console',screen);state=mode;
  const line=r.hint||'Enter a word with up to 12 letters and press Return.';
  const key=pennants?'Press any key to print another word.':'Press one key. Follow the prompt on the screen.';
  set('keyMode',({key,line,running:'Working…',done:'Program finished. Choose Restart for another run.'} as any)[mode]);
  entry.placeholder=mode==='key'?'Press a key':'Type your answer';
  set('submitLine',mode==='key'?'Space':'Return');
  ($('submitLine') as HTMLButtonElement).disabled=!['key','line'].includes(state);
  entry.readOnly=mode==='done';
 },onError:(message:string)=>set('keyMode',message)});
 entry.oninput=()=>{if(state==='key'&&entry.value){const s=entry.value;entry.value='';basic.send(s[0])}};
 $('keyboard').onsubmit=evt=>{evt.preventDefault();if(['line','key'].includes(state)){basic.send(state==='key'?' ':entry.value+'\r');entry.value='';entry.focus({preventScroll:true})}};
 $('runAgain').onclick=()=>{dispose();runTitle(r,pennants,true)};
 $('listing').onclick=()=>{
  const a=document.createElement('a');a.href='data:text/plain;charset=utf-8,'+encodeURIComponent(detokenize(input));a.download=title+'.txt';a.click()
 };
 if(focus&&matchMedia('(pointer:fine)').matches)entry.focus({preventScroll:true});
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
