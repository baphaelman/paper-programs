import { $,set,show,sha } from '../settings';
import { makeComputer,scene } from './game';
import { readPage } from './read';
import layout from './layout.json';

const field=$('field') as HTMLCanvasElement,ctx=field.getContext('2d')!;
let cart:Uint8Array|undefined,board:ReturnType<typeof makeComputer>|undefined;
let scanning=false,running=false,time=0,target=120,turn=0,frame=0,accumulator=0,previous=0;
let request=0;
async function recover(){
 const page=$('stripPNG') as HTMLImageElement;
 await page.decode();
 const bytes=readPage(page);
 if(await sha(bytes)!==layout.hash)throw Error('The dots did not match the published program.');
 return bytes
}
export async function scan(){
 if(scanning)return;
 const id=++request;
 scanning=true;set('scan-status','Reading the white and black squares…');
 const atHome=!$('home').hidden;
 $('paperStage').classList.add('scanning');
 try{
   const [bytes]=await Promise.all([recover(),new Promise(resolve=>setTimeout(resolve,
     matchMedia('(prefers-reduced-motion: reduce)').matches?0:atHome?1050:200))]);
   if(id!==request)return;
   cart=bytes;set('scan-status','');location.hash='game';
 }catch(e){set('scan-status','Could not read this image. Reload the page and try again.');location.hash='home'}
 finally{scanning=false;$('paperStage').classList.remove('scanning')}
}
function describe(){
 const r=board!.ram;
 set('stars','Stars '+r[4]+' / 8');set('life','Misses '+r[5]+' / 3')
}
function display(){
 scene(ctx,board!.ram,time);describe()
}
function banner(message:string,button:string){
 $('gameBanner').replaceChildren();show('gameBanner',true);
 const l=document.createElement('h3');l.textContent=message;
 const b=document.createElement('button');b.className='cta';b.id='begin';b.textContent=button;
 b.onclick=()=>{if(!board||board.ram[0]!==1)reset();resume()};
 $('gameBanner').append(l,b);set('pauseGame','Resume');
 ($('pauseGame') as HTMLButtonElement).disabled=true;
}
function reset(){
 board=makeComputer(cart!,1+Math.floor(Math.random()*255));time=0;turn=0;target=120;display()
}
export async function showGame(){
 const id=++request;stop();set('result','Reading strip…');
 try{
  cart=cart||await recover();
  if(id!==request||$('game').hidden)return;
  reset();set('result','160 bytes read from the image. All 97 rows passed their checks.');
  banner('Ready for takeoff?','Start game');
 }catch{
  set('result','The strip could not be verified. Please reload the page.');
  show('gameBanner',false)
 }
}
function tick(now:number){
 if(!running||!board)return;
 accumulator+=Math.min(85,Math.max(0,now-previous));previous=now;
 const stepMs=($('relax') as HTMLInputElement).checked?2000/30:1000/30;
 while(accumulator>=stepMs){
  accumulator-=stepMs;time++;
  if(turn)target=Math.min(226,Math.max(14,board.ram[1]+turn*6));
  board.step(target);
  if(board.ram[0]>1){
   const won=board.ram[0]===2;
   display();stop();banner(won?'Eight stars caught!':'Flight over','Play again');
   set('result',won?'You caught all eight stars.':'You caught '+board.ram[4]+' of 8 stars. Try half speed for more time.');
   $('begin').focus({preventScroll:true});return
  }
 }
 display();frame=requestAnimationFrame(tick)
}
function resume(){
 if(!board||running)return;
 show('gameBanner',false);set('pauseGame','Pause');
 ($('pauseGame') as HTMLButtonElement).disabled=false;
 running=true;previous=performance.now();accumulator=0;field.focus({preventScroll:true});
 frame=requestAnimationFrame(tick)
}
function stop(){
 running=false;turn=0;cancelAnimationFrame(frame)
}
function pause(){
 if(running){stop();banner('Paused','Resume game');$('begin').focus({preventScroll:true})}
}
export function leaveGame(){
 request++;stop();board=undefined
}
$('pauseGame').onclick=pause;
function key(e:KeyboardEvent){
 if($('game').hidden||!board||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='Escape'||e.code==='KeyP'){
   if(running)pause();else if(board.ram[0]===1)resume();return;
 }
 const dir=e.key==='ArrowLeft'||e.code==='KeyA'?-1:e.key==='ArrowRight'||e.code==='KeyD'?1:0;
 if(!dir||!running)return;
 turn=dir;target=board.ram[1]+dir*7;e.preventDefault()
}
window.addEventListener('keydown',key);
window.addEventListener('keyup',e=>{if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code))turn=0});
window.addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function steer(e:PointerEvent){
 if(!running)return;
 const box=field.getBoundingClientRect();turn=0;target=(e.clientX-box.left)*240/box.width
}
field.onpointerdown=e=>{field.setPointerCapture(e.pointerId);steer(e)};
field.onpointermove=e=>{if(e.buttons||e.pointerType==='mouse')steer(e)};
for(const side of [-1,1]){
 const b=$(side<0?'left':'right');
 b.onpointerdown=e=>{if(running){e.preventDefault();b.setPointerCapture(e.pointerId);turn=side}};
 b.onpointerup=b.onlostpointercapture=b.onpointercancel=()=>{turn=0;if(board)target=board.ram[1]};
 b.onclick=e=>{if(!e.detail&&board&&running)target=board.ram[1]+side*18}
}
