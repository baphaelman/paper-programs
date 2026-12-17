import {$,set,show,bytes,local,escape as e} from '../settings';
import {printInfo} from '../print/sources';
import {noteGraph} from '../museum/notes';
import {icon} from '../icons';
import {openListings} from './listings.js';
import {perform,recording} from './sound.js';
import {readPascalPage} from './page';

let saved:Uint8Array|undefined;
export function pascalPlayer(host:HTMLElement,r:any,onPhoto?:(file:File)=>Promise<unknown>){
 let disposed=false,reading=false;
 let removePlayer:(()=>void)|undefined;
 const large=$('zoom') as HTMLDialogElement;
 function filePrompt(){
  host.innerHTML=`<section class="macImport">
  <div class="over">The Sound of Pascal · Macintosh</div>
  <h2>Play the two pieces</h2>
  <p>The four strips on the right of the October page hold the program. Your browser needs a copy of the image to read them.</p>
  <ol>
   <li><a id="octoberPhoto" href="${e(printInfo(r).jpeg)}" target="_blank" rel="noreferrer">Open the October image ${icon('external')}</a> and choose <b>Copy Image</b> from its right-click menu. <small>archive.org · 4.3 MB</small></li>
   <li>Come back here and paste. The reader checks all four strips and opens the program.</li>
  </ol>
  <input id="pascalInput" type="file" hidden accept=".jpg,.jpeg,.png,.bin,image/jpeg,image/png">
  <button id="openPascal" class="cta">Choose saved image ${icon('right')}</button>
  <p id="pascalStatus" role="status">You can also use the saved full-size JPEG or the recovered .bin file. Your copy stays in this tab.</p>
  </section>`;
  const picker=$('pascalInput') as HTMLInputElement;
  $('openPascal').onclick=()=>picker.click();
  picker.onchange=()=>{const f=picker.files?.[0];if(f)void accept(f);picker.value=''}
 }
 async function start(raw:Uint8Array){
  const launch=await openListings(raw,r.programHashes[0]);
  if(disposed)return;
  const first=launch();
  removePlayer=display(host,launch,first);
  saved=raw;
  if(large.open&&large.classList.contains('issueDialog'))large.close()
 }
 async function accept(file:File){
  if(disposed||reading||removePlayer)return;
  reading=true;
  const choose=$('openPascal') as HTMLButtonElement;
  choose.disabled=true;choose.textContent='Reading…';
  set('pascalStatus','Checking the four strips against the recovery from October and December.');
  try{
   const raw=file.size===11648?new Uint8Array(await file.arrayBuffer()):await readPascalPage(file);
   await start(raw);
   if(!disposed&&file.size!==11648&&!document.querySelector('#printView .sourceImage img'))void onPhoto?.(file).catch(()=>{})
  }catch{
   if(disposed)return;
   choose.disabled=false;choose.textContent='Choose another file';
   set('pascalStatus','This copy did not match all four strips. Try the full-size October JPEG, saved without resizing, or the recovered .bin file.')
  }finally{reading=false}
 }
 function paste(ev:ClipboardEvent){
  if(disposed||removePlayer||reading||document.querySelector('#visitorNote[open]'))return;
  if(ev.target instanceof Element&&ev.target.closest('textarea,input,[contenteditable=true]'))return;
  const image=ev.clipboardData?.files[0];
  if(!image?.type.startsWith('image/'))return;
  ev.preventDefault();void accept(image)
 }
 const file=saved??(local?.pascal?bytes(local.pascal):undefined);
 if(file){
  host.innerHTML='<p role="status">Opening the recovered music listings…</p>';
  void start(file).catch(()=>{if(!disposed)filePrompt()})
 }else filePrompt();
 document.addEventListener('paste',paste);
 return ()=>{
  disposed=true;document.removeEventListener('paste',paste);
  removePlayer?.();host.replaceChildren()
 }
}

type Session=ReturnType<Awaited<ReturnType<typeof openListings>>>;
function display(host:HTMLElement,launch:()=>Session,first:Session){
 let guest=first,stopGraph:(()=>void)|undefined,url='',run=0;
 const option=(index:number)=>e(guest.menu[index].split('/')[0]);
 const commands=guest.menu.map((item:string,i:number)=>item.startsWith('-')?'<hr>':
  `<button type="button" role="menuitem" data-item="${i+1}">${option(i)}</button>`).join('');
 const shortcuts=[0,1].map(i=>`<button type="button" data-item="${i+1}" aria-pressed="false">${icon('play')} ${option(i)}</button>`).join('');
 host.innerHTML=`<section class="macProgram" aria-label="The Sound of Pascal">
  <div class="macTop"><b>1986 Pascal listings</b><span>Reconstructed Mac window</span></div>
  <div class="macDisplay">
   <div id="macDesktop">
    <div class="macBar"><button id="macFile" aria-controls="macMenu" aria-haspopup="menu" aria-expanded="false">${e(guest.file)}</button></div>
    <div role="menu" aria-label="File" id="macMenu" hidden>${commands}</div>
    <div class="macWindow">
     <div class="macHeading"><span>Untitled</span></div>
     <svg viewBox="0 0 ${guest.width} ${guest.height}" role="img" aria-label="${e(guest.title.map((t:any)=>t.text).join('. '))}" class="macPaper">
      ${guest.title.map(({x,y,text}:any)=>`<text x="${x}" y="${y}" textLength="${text.length*8}" lengthAdjust="spacingAndGlyphs">${e(text)}</text>`).join('')}
     </svg>
    </div>
   </div>
   <button type="button" class="secondary" id="macReopen" hidden>Reopen program ${icon('reset')}</button>
  </div>
  <div id="tracks" role="group" aria-label="Play a piece">${shortcuts}</div>
  <p class="macStatus" id="macStatus" role="status">Choose either piece above or use the File menu in the window.</p>
  <div class="macListening">
   <div class="macTransport" hidden>
    <canvas id="notes" tabindex="0" role="slider" aria-label="Tune position. Use arrow keys to seek." aria-valuemin="0" aria-valuenow="0" width="1080" height="140"></canvas>
    <audio id="concert" controls preload="auto"></audio>
   </div>
   <div class="macGuide">
    <p><b>Play Music</b> opens with a seven-second tune for a single voice.</p>
    <p><b>Crab Canon</b> combines two voices. Listen for the reversal at 24 seconds.</p>
   </div>
  </div>
  </section>`;
 const menu=$('macMenu'),file=$('macFile') as HTMLButtonElement;
 const options=[...menu.querySelectorAll<HTMLButtonElement>('button')];
 const controls=[...$('tracks').querySelectorAll<HTMLButtonElement>('button')];
 const transport=host.querySelector<HTMLElement>('.macTransport')!;
 const audio=$('concert') as HTMLAudioElement,canvas=$('notes') as HTMLCanvasElement;
 function toggle(open:boolean,focus=false){
  menu.hidden=!open;file.setAttribute('aria-expanded',String(open));
  if(focus)(open?options[0]:file).focus({preventScroll:true})
 }
 function stop(){
  ++run;stopGraph?.();stopGraph=undefined;
  audio.pause();audio.removeAttribute('src');audio.load();
  if(url){URL.revokeObjectURL(url);url=''}
  for(const b of controls)b.setAttribute('aria-pressed','false')
 }
 function choose(index:number){
  const menuFocus=menu.contains(document.activeElement);
  toggle(false,menuFocus);stop();
  const {sounds,quit}=guest.select(index);
  if(quit){
   show('macDesktop',false);show('macReopen',true);
   for(const b of controls)b.disabled=true;
   transport.hidden=true;
   set('macStatus','Program closed. Reopen it to play again.');
   $('macReopen').focus({preventScroll:true});return
  }
  const result=perform(sounds);
  url=URL.createObjectURL(recording(result));
  const name=guest.menu[index-1];
  audio.src=url;audio.setAttribute('aria-label',name);
  transport.hidden=false;controls[index-1].setAttribute('aria-pressed','true');
  set('macStatus',name+' · '+result.seconds+' seconds. '+(index===1?'The Mac plays a single square wave.':'The two parts reverse halfway through.'));
  stopGraph=noteGraph(audio,canvas,result.notes);
  const turn=run;
  void audio.play().catch(()=>{if(turn===run)set('macStatus','Press Play in the audio controls to hear '+name+'.')})
 }
 $('macReopen').onclick=()=>{
  guest=launch();show('macDesktop',true);show('macReopen',false);
  for(const b of controls)b.disabled=false;
  set('macStatus','Choose either piece above or use the File menu in the window.');
  file.focus({preventScroll:true})
 };
 for(const b of [...controls,...options])b.onclick=()=>choose(Number(b.dataset.item));
 file.onclick=()=>toggle(menu.hidden,true);
 file.onkeydown=ev=>{if(ev.key==='ArrowDown'){ev.preventDefault();toggle(true,true)}};
 menu.onkeydown=ev=>{
  const index=options.indexOf(document.activeElement as HTMLButtonElement);
  if(ev.key==='Escape'){ev.preventDefault();toggle(false,true)}
  if(['ArrowDown','ArrowUp'].includes(ev.key)){
   ev.preventDefault();options[(index+(ev.key==='ArrowDown'?1:options.length-1))%options.length].focus({preventScroll:true})
  }
 };
 const outside=(ev:Event)=>{
  if(ev.target instanceof Node&&ev.target!==file&&!menu.contains(ev.target))toggle(false)
 };
 document.addEventListener('pointerdown',outside);
 document.addEventListener('focusin',outside);
 return ()=>{
  stop();document.removeEventListener('pointerdown',outside);
  document.removeEventListener('focusin',outside)
 }
}
