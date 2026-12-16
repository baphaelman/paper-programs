import {dataStrip} from '../sampler/align';
import {$,data,escape as esc,set,show} from '../settings';
const modal=$('zoom') as HTMLDialogElement,holder=$('zoomView');
const sources=new Map<string,any>();
function attach(url:string,alt:string,boxes:number[][]=[],mark=false){
 const figure=document.createElement('div');figure.className='magazine';
 const img=new Image();img.src=url;img.alt=alt;figure.append(img);
 if(mark)for(const [x,y,w,h] of boxes){
  const b=document.createElement('i');b.className='region';Object.assign(b.style,{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'});figure.append(b)
 }
 holder.replaceChildren(figure)
}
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
function toggle(){
 const big=holder.classList.toggle('enlarged');set('magnify',big?'Fit page':'Enlarge')
}
$('closeZoom').onclick=()=>modal.close();
modal.addEventListener('close',()=>{holder.replaceChildren();$('zoomEnd').replaceChildren();$('zoomControls').replaceChildren()});
export function inspect(){
 const copy=$('sheet').cloneNode(true) as HTMLElement;
 copy.removeAttribute('id');copy.querySelector('img')!.removeAttribute('id');
 set('zoomName','Star Catch · Print edition');
 set('zoomNote','A new insert in the 1980s format. The right-hand strip stores the game program. The artwork and controls come from the website.');
 holder.replaceChildren(copy);
 $('zoomEnd').innerHTML='<button class="secondary" id="fullStrip">View strip</button><a class="secondary" id="downloadStrip" download="Star-Catch.png">Save PNG ↓</a><button class="secondary" id="printPage">Print insert</button>';
 ($('downloadStrip') as HTMLAnchorElement).href=($('stripPNG') as HTMLImageElement).src;
 let full=false;
 $('fullStrip').onclick=()=>{
  if(full){holder.replaceChildren(copy);set('fullStrip','View strip')}
  else{const div=document.createElement('div');div.className='stripBig';const img=new Image();img.src=($('stripPNG') as HTMLImageElement).src;img.alt='The program at full resolution';div.append(img);holder.replaceChildren(div);set('fullStrip','View page')}
  full=!full
 };
 $('printPage').onclick=()=>{modal.close();window.print()};
 controls()
}
export function viewRecord(r:any){
 const pages=data.local?.views?.[r.id]||sources.get(r.id);
 if(!pages?.length)return;
 let selected=0,mode='original',highlight=false,strip=0;
 let previous='page',seq=0,drawn=false;
 const positions={page:{x:0,y:0,big:false},strip:{x:0,y:0,big:false}};
 function remember(){
   const view=positions[previous];
   view.big=holder.classList.contains('enlarged');
   view.x=holder.scrollLeft/Math.max(1,holder.scrollWidth-holder.clientWidth);
   view.y=holder.scrollTop/Math.max(1,holder.scrollHeight-holder.clientHeight)
 }
 set('zoomName',r.title);
 const tabs=$('zoomControls'),end=$('zoomEnd');
 function draw(){
  const current=++seq;
  if(drawn)remember();
  previous=mode==='straight'?'strip':'page';
  const view=positions[previous];
  const z=pages[selected];
  holder.classList.toggle('enlarged',view.big);drawn=true;
  if(mode==='straight'){
   const image=z.strips[strip];
   const div=document.createElement('div');div.className='stripBig';
   const img=new Image();img.src=image;img.className='aligned';img.alt='Strip '+(strip+1)+' straightened for reading';div.append(img);holder.replaceChildren(div);
  }else attach(z[mode],z.source,z.boxes,highlight);
  for(const b of tabs.querySelectorAll<HTMLButtonElement>('[data-look]'))b.setAttribute('aria-pressed',String(b.dataset.look===mode));
  set('zoomNote',mode==='original'?z.source+'. '+z.caption:mode==='clean'?'A reading aid. Paper brightness is normalized and colored ink is separated where possible.':z.manual?'A cutout from your image using the recorded page position. It may include surrounding ink.':'These are pixels from the scan aligned to the printed rows. Upside-down strips are rotated for reading. Scroll to see the data.');
  end.innerHTML='<button id="magnify" class="secondary">Enlarge</button>'+
   (mode==='straight'&&z.strips.length>1?'<button id="nextStrip" class="secondary">Strip '+(strip+1)+' of '+z.strips.length+' · Next →</button>':'')+
   (mode!=='straight'&&z.boxes.length?'<button id="markStrip" class="secondary" aria-pressed="'+highlight+'">'+(highlight?'Hide marks':'Locate program')+'</button>':'')+
   '<a class="secondary" href="'+esc(z.url)+'" target="_blank" rel="noreferrer">Source ↗</a>';
  set('magnify',view.big?'Fit page':'Enlarge');
  $('magnify').onclick=toggle;
  if($('markStrip'))$('markStrip').onclick=()=>{highlight=!highlight;draw();$('markStrip').focus()};
  if($('nextStrip'))$('nextStrip').onclick=()=>{strip=(strip+1)%z.strips.length;draw();$('nextStrip').focus()};
  const restore=()=>{
   if(current!==seq||!modal.open)return;
   holder.scrollTo(view.x*Math.max(0,holder.scrollWidth-holder.clientWidth),view.y*Math.max(0,holder.scrollHeight-holder.clientHeight))
  };
  const img=holder.querySelector('img')!;
  if(img.complete)restore();else img.addEventListener('load',restore,{once:true})
 }
 const choices=!pages[0].strips.length?['Original','Clear ink']:pages[0].manual?['Original','Clear ink','Strip detail']:['Original','Clear ink','Straightened strip'];
 tabs.innerHTML='<div class="tabs">'+choices.map((label,i)=>'<button data-look="'+['original','clean','straight'][i]+'">'+label+'</button>').join('')+'</div>';
 if(pages.length>1){
  const sel=document.createElement('select');sel.setAttribute('aria-label','Choose a printing');
  pages.forEach((p:any,i:number)=>sel.add(new Option(p.source,String(i))));
  sel.onchange=()=>{selected=+sel.value;strip=0;draw()};tabs.append(sel)
 }
 const modes=Array.from(tabs.querySelectorAll<HTMLButtonElement>('[data-look]'));
 modes.forEach((b,i)=>{
   b.onclick=()=>{mode=b.dataset.look!;draw()};
   b.onkeydown=e=>{
    if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;
    e.preventDefault();
    const next=modes[(i+(e.key==='ArrowLeft'?-1:1)+modes.length)%modes.length];
    next.focus({preventScroll:true});next.click()
   }
 });
 draw();controls()
}
export const hasScan=(id:string)=>sources.has(id);
export async function storeScan(r:any,file:Blob,i:number,calibrated=false){
   const p=r.pageRefs[i];
   const image=await createImageBitmap(file);
   const canvas=document.createElement('canvas'),scale=Math.min(1,2400/Math.max(image.width,image.height));
   canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);
   const ctx=canvas.getContext('2d',{willReadFrequently:true})!;
   ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);image.close();
   const original=canvas.toDataURL('image/jpeg',.96);
   const layer=ctx.getImageData(0,0,canvas.width,canvas.height);
   for(let i=0;i<layer.data.length;i+=4){
    const d=layer.data;
    d[i]=d[i+1]=d[i+2]=Math.max(0,Math.min(255,(Math.max(d[i],d[i+1],d[i+2])-25)*1.18));
   }
   ctx.putImageData(layer,0,0);
   const strips=p.area.map(([x,y,w,h]:number[])=>{
    const t=document.createElement('canvas');t.width=Math.round(w*canvas.width);t.height=Math.round(h*canvas.height);
    t.getContext('2d')!.drawImage(canvas,Math.round(x*canvas.width),Math.round(y*canvas.height),t.width,t.height,0,0,t.width,t.height);
    return t.toDataURL()
   });
   const aligned=calibrated?await dataStrip(r.id,file):null;
   sources.clear();sources.set(r.id,[{original,clean:canvas.toDataURL('image/jpeg',.96),strips:aligned?[aligned]:strips,manual:!aligned,source:'Browser copy · '+p.publication,caption:aligned?'The highlighted area shows the printed program. The straightened view follows the data rows.':p.area.length?'The boxes use the archive’s page layout. A different crop may shift them.':'This shows the full source. Individual strip positions are still being checked.',url:p.link,boxes:p.area}]);

}
export function compareLocal(r:any){
 const input=$('uploadPage') as HTMLInputElement;
 if(!input)return;
 if(hasScan(r.id)){
   const btn=document.createElement('button');btn.className='secondary';btn.textContent='Inspect the page you opened';
   btn.onclick=()=>viewRecord(r);input.closest('details')!.before(btn)
 }
 input.onchange=async()=>{
  const file=input.files?.[0];if(!file)return;
  const status=$('scanMessage');
  try{
   if(file.size>24000000||!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Select a JPEG, PNG or WebP image under 24 MB.');
   await storeScan(r,file,Number(($('refIdx') as HTMLSelectElement)?.value||0));
   status.textContent='Image opened in this browser. Nothing was uploaded.';
   if(input.isConnected)viewRecord(r)
  }catch{status.textContent='Please select a JPEG, PNG or WebP page image under 24 MB.'}
  input.value=''
 }
}
export function inkExample(){
 const canvas=$('ink') as HTMLCanvasElement,ctx=canvas.getContext('2d',{willReadFrequently:true})!,img=$('stripPNG') as HTMLImageElement,slider=$('inkbar') as HTMLInputElement;
 img.decode().then(()=>{
  canvas.width=770;canvas.height=280;ctx.imageSmoothingEnabled=false;
  ctx.drawImage(img,0,688,398,145,0,0,770,280);
  ctx.globalCompositeOperation='multiply';ctx.font='italic 900 227px "Barlow Condensed",sans-serif';ctx.fillStyle='#ff3220';ctx.fillText('PRINT',113,210);ctx.globalCompositeOperation='source-over';
  const a=ctx.getImageData(0,0,770,280),b=ctx.getImageData(0,0,770,280);
  for(let i=0;i<b.data.length;i+=4)b.data[i+1]=b.data[i+2]=b.data[i];
  function draw(){
   const p=Math.round(7.7*Number(slider.value));ctx.putImageData(a,0,0);
   if(p<770)ctx.putImageData(b,0,0,p,0,770-p,280);
   ctx.fillStyle='#ffc23b';ctx.fillRect(p-3,0,6,280)
  }
  slider.oninput=draw;draw();
  const move=(e:PointerEvent)=>{const b=canvas.getBoundingClientRect();slider.value=String((e.clientX-b.left)*100/b.width);draw()};
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);move(e)};canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))move(e)}
 })
}
