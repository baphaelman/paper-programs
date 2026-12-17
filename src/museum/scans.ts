import {$,set,data,local,show} from '../settings';
import {loadArchiveImage} from '../print/sources';
import {icon} from '../icons';
const modal=$('zoom') as HTMLDialogElement,holder=$('zoomView');
function controls(){
 holder.scrollTo(0,0);holder.classList.remove('enlarged');
 if(!modal.open)modal.showModal();
 requestAnimationFrame(()=>{if(modal.open)size()})
}
function size(){
 holder.style.setProperty('--height',Math.max(120,holder.clientHeight-1)+'px')
}
holder.tabIndex=0;holder.setAttribute('role','region');holder.setAttribute('aria-label','Page image. Use the arrow keys to scroll when enlarged.');
window.addEventListener('resize',()=>{if(modal.open)size()})
$('closeZoom').onclick=()=>modal.close();
modal.addEventListener('close',()=>{holder.replaceChildren();$('zoomEnd').replaceChildren();$('zoomControls').replaceChildren()});
export function inspect(){
 const copy=$('sheet').cloneNode(true) as HTMLElement;
 copy.removeAttribute('id');copy.querySelector('img')!.removeAttribute('id');
 set('zoomName','Star Catch · Print edition');
 set('zoomNote','A new insert in the 1980s format. The right-hand strip stores the game program. The artwork and controls come from the website.');
 holder.replaceChildren(copy);
 $('zoomEnd').innerHTML='<button class="secondary" id="fullStrip">View strip</button><a class="secondary" id="downloadStrip" download="Star-Catch.png">Save PNG ' +icon('down')+'</a><button class="secondary" id="printPage">Print insert</button>';
 ($('downloadStrip') as HTMLAnchorElement).href=($('stripPNG') as HTMLImageElement).src;
 let full=false;
 $('fullStrip').onclick=()=>{
  if(full){holder.replaceChildren(copy);set('fullStrip','View strip')}
  else{const div=document.createElement('div');div.className='stripBig';const img=new Image();img.src=($('stripPNG') as HTMLImageElement).src;img.alt='The program at full resolution';div.append(img);holder.replaceChildren(div);set('fullStrip','View page')}
  full=!full
 };
 $('printPage').onclick=()=>{
  modal.close();
  document.body.classList.add('printInsert');
  window.addEventListener('afterprint',()=>document.body.classList.remove('printInsert'),{once:true});
  window.print()
 };
 controls()
}

// Measured on full strips from the May/June 1986 Nibble Mac PDF. These
// coordinates point into actual scans. No strip pixels are stored here.
const cases=[
 {name:'MacSPRINT',page:25,leaf:26,width:1910,gray:[3],webRed:3,area:[576,893,1060],detail:[639,1086,160]},
 {name:'Cursor Editor',page:38,leaf:39,width:1913,gray:[1,2,4],webRed:0,area:[668,799,975],detail:[1028,976,154]}
];
const issue='https://archive.org/download/nibble-mac-may-june-1986/1986-06_NibbleMac';
export function inkExample(){
 ($('getStrip') as HTMLAnchorElement).href=data.facsimiles.red2blue.strips[0].uri;
 const saved=local?.inkPages;
 const box=$('ink'),slider=$('inkbar') as HTMLInputElement;
 const load=$('inkLoad') as HTMLButtonElement,detail=$('inkDetail') as HTMLButtonElement;
 const tabs=[...document.querySelectorAll<HTMLButtonElement>('[data-ink-page]')];
 const splits=[...document.querySelectorAll<HTMLButtonElement>('[data-ink-split]')];
 const images=new Map<number,HTMLImageElement[]>();
 let active=0,zoom=false,pending:AbortController|undefined;
 set('inkSource',saved?'Nibble Mac · May/June 1986 · Stored locally':'Load a scan from archive.org · About 0.8 MB per page');
 $('inkDivider').innerHTML=icon('prev')+icon('next');
 function result(id:string,label:string,passed:number[]){
  const row=$(id);
  row.innerHTML='<span>'+label+'</span><span class="inkChecks" aria-hidden="true">'+
   [1,2,3,4,5].map(n=>passed.includes(n)?'<i>'+icon('check')+'</i>':'<i class="miss">–</i>').join('')+
   '</span><b>'+passed.length+' / 5</b>';
  row.setAttribute('role','img');
  row.setAttribute('aria-label',label+'. '+passed.length+' of 5 strips passed. Strip numbers '+passed.join(', ')+'.')
 }
 function identify(){
  const item=cases[active];
  tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===active)));
  set('inkName',item.name);
  result('inkGray','Grayscale',item.gray);result('inkRed','Red filter',[1,2,3,4,5]);
  const link='<a href="'+issue+'.pdf#page='+(item.leaf+1)+'" target="_blank" rel="noreferrer">magazine PDF</a>';
  const page='<a href="https://archive.org/details/nibble-mac-may-june-1986/page/n'+item.leaf+'/mode/1up" target="_blank" rel="noreferrer">page '+item.page+'</a>';
  $('inkTest').innerHTML='We tested '+page+' of the '+link+'. '+
   (saved?'The picture uses the same scan.':'On the compressed web image shown here, only '+item.webRed+' of 5 strips passed with the red filter.')
 }
 function draw(){
  const value=Number(slider.value);
  box.style.setProperty('--split',value+'%');
  show('inkDivider',value>0&&value<100);
  slider.setAttribute('aria-valuetext',value+'% original, '+(100-value)+'% filtered');
  const selected=value>0&&value<100?50:value;
  for(const b of splits)b.setAttribute('aria-pressed',String(Number(b.dataset.inkSplit)===selected))
 }
 function crop(){
  const item=cases[active], [x,y,width]=zoom?item.detail:item.area;
  // The same crop and scale apply to both layers, including fractional offsets.
  box.style.setProperty('--scan-width',item.width/width*100+'%');
  box.style.setProperty('--scan-x',-x/width*100+'%');
  box.style.setProperty('--scan-y',-y/width*250+'%');
  box.classList.toggle('magnified',zoom);
  detail.setAttribute('aria-pressed',String(zoom));
  set('inkDetail',zoom?'All strips':'Close-up')
 }
 function display(ready:boolean){
  show('inkImages',ready);show('inkRequest',!ready);
  for(const b of [...splits,detail])b.disabled=!ready
 }
 function resetRequest(){
  display(false);
  set('inkNotice','Nibble Mac · May/June 1986');
  load.disabled=false;set('inkLoad','Load page '+cases[active].page)
 }
 function leave(){
  if(!pending)return;
  pending.abort();pending=undefined;resetRequest()
 }
 async function select(index:number){
  if(pending&&index===active)return;
  leave();active=index;identify();crop();draw();
  const item=cases[index];
  const controller=pending=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),25000);
  try{
   let pair=images.get(index);
   if(!pair){
    display(false);set('inkNotice','Nibble Mac · May/June 1986');
    load.disabled=true;set('inkLoad','Loading page '+item.page+'…');
    const scan=saved?new Image():await loadArchiveImage({
     jpeg:issue+'/page/n'+item.leaf+'_w1600.jpg',width:item.width,height:2500
    },controller.signal);
    if(saved){scan.src=saved[item.leaf];await scan.decode()}
    if(pending!==controller)return;
    scan.alt='Nibble Mac, page '+item.page+'. The red title for '+item.name+' crosses five black barcodes.';
    const filtered=scan.cloneNode() as HTMLImageElement;
    filtered.alt='';
    await filtered.decode();
    if(pending!==controller)return;
    pair=[scan,filtered];images.set(index,pair)
   }
   $('inkOriginal').replaceChildren(pair[0]);$('inkFiltered').replaceChildren(pair[1]);
   display(true)
  }catch{
   if(pending!==controller)return;
   display(false);set('inkNotice','The scan could not be loaded.');
   load.disabled=false;set('inkLoad','Retry page '+item.page)
  }finally{
   clearTimeout(timeout);
   if(pending===controller)pending=undefined
  }
 }
 tabs.forEach((b,i)=>b.onclick=()=>select(i));
 for(const b of splits)b.onclick=()=>{slider.value=b.dataset.inkSplit!;draw()};
 detail.onclick=()=>{zoom=!zoom;crop()};
 slider.oninput=draw;
 load.onclick=async()=>{
  const focus=document.activeElement===load;
  await select(active);
  if(focus&&!$('inkImages').hidden&&document.activeElement===document.body)slider.focus({preventScroll:true})
 };
 identify();resetRequest();
 return {open(){if(saved&&!images.has(active))void select(active)},leave}
}
