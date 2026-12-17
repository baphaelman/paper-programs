import {$,data,local,set,show,sha} from '../settings';
import {isLesson,recoverLesson} from '../lessons/index';
import {startPoster} from '../printer/poster';
import {startMusic} from '../speaker/player';
import {startTerminal} from './terminal';
import {detokenize} from '../interpreter/index.js';
import {pennantExample} from '../interpreter/example.js';
import {available,recover} from '../sampler/index';
import {inspectConversion} from '../red2blue/index.js';
let basic:any,clearConcert:(()=>void)|undefined;
let frame:HTMLIFrameElement|undefined,playing='',frameReady=false;
const opened=new Map<string,Uint8Array>();
const lessons=new Map<string,Map<string,Uint8Array>>();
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
 basic?.dispose();basic=null;clearConcert?.();clearConcert=undefined;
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
 if(isLesson(r.id)){
  const {image,programs}=await recoverLesson(file,r.id,r.programHashes);
  const main=Array.from(programs.entries()).find(([key])=>!key.endsWith('.INTRO'));
  if(!main)throw Error('Missing lesson.');
  lessons.set(r.id,programs);opened.set(r.id,main[1]);
  return image
 }
 const fromScan=available(r.id)&&file.size>50000;
 if(!fromScan&&file.size>50000)throw Error('Choose the exact edition.');
 const {bytes:raw,image}=fromScan?await recover(file,r.id):{bytes:new Uint8Array(await file.arrayBuffer()),image:null};
 if(!r.programHashes.includes(await sha(raw)))throw Error('No match.');
 detokenize(raw);opened.set(r.id,raw);
 return image
}
export function runTitle(r:any,pennants=false,focus=false){
 const player=$('panel');
 show('play',true);show('work',false);player.replaceChildren();
 if(!pennants&&local?.views?.[r.id]){privateScreen(r);return}
 const input=pennants?pennantExample():opened.get(r.id);
 if(!input)return;
 basic?.dispose();
 if(r.id==='poster-printer')basic=startPoster(r,input,focus);
 else if(r.player==='music')basic=startMusic(r,input,focus);
 else basic=startTerminal(r,input,lessons.get(r.id),focus);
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
// A performance made from the score is available only on the examples
// page. For the archive entry, take pitches and timings from the local scans.
export function concert(host:HTMLElement,source:'magazine'|'score'){
 if(source==='magazine'&&!local)return;
 const fromPrint=source==='magazine';
 const tracks=fromPrint?[
  {label:'Canon · 48 seconds',audio:local.tracks[0].audio,desc:'Reconstructed from the printed notes and timings. The two parts reverse at the halfway point.'},
  {label:'Opening tune · 7 seconds',audio:local.tracks[1].audio,desc:'The shorter example from the same article. Two tones are above the listening range.'}
 ]:[{label:'From the score · 30 seconds',audio:data.audio,desc:data.track.description}];
 host.innerHTML=`<div class="synth">
  ${fromPrint?'<h3>Hear the printed notes</h3><div id="tracks" class="tabs" role="group" aria-label="Magazine examples"></div>':''}
  <canvas id="notes" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="30" aria-valuenow="0" width="960" height="280" aria-label="Note positions. Use the arrow keys to seek."></canvas>
  <audio id="concert" controls preload="metadata"></audio>
  <p id="trackDetail" aria-live="polite"></p>
  ${fromPrint?'':'<a class="link" href="'+data.track.url+'" target="_blank" rel="noreferrer">See the score</a>'}
 </div>`;
 const audio=$('concert') as HTMLAudioElement,graph=$('notes') as HTMLCanvasElement,ctx=graph.getContext('2d')!;
 const options=host.querySelector('#tracks');
 let events:any[]=[],drawFrame=0;
 clearConcert=()=>{
  audio.onplaying=audio.onseeked=audio.onloadedmetadata=null;
  audio.pause();cancelAnimationFrame(drawFrame);
  audio.removeAttribute('src');audio.load();host.replaceChildren()
 };
 const select=(i:number)=>{
  audio.pause();cancelAnimationFrame(drawFrame);
  const curr=tracks[i];audio.src='data:audio/mpeg;base64,'+curr.audio;audio.load();
  audio.setAttribute('aria-label',curr.label);
  set('trackDetail',curr.desc);
  if(fromPrint){
   let t=0;events=[];
   for(const [ticks,...hz] of local.tracks[i].pitches){
    hz.forEach((p:number,j:number)=>{if(p>0)events.push([t,ticks/60,69+12*Math.log2(p/440),j+1])});t+=ticks/60
   }
  }else events=data.track.notes;
  draw();
  options?.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))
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
 if(options)for(const [i,tr] of tracks.entries()){
  const b=document.createElement('button');b.textContent=tr.label;
  b.onclick=()=>select(i);options.append(b)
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
