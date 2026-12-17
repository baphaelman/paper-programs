import {$,set,data} from '../settings';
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
export function inkExample(){
 const canvas=$('ink') as HTMLCanvasElement,ctx=canvas.getContext('2d',{willReadFrequently:true})!,img=new Image(),slider=$('inkbar') as HTMLInputElement;
 img.src=data.facsimiles.red2blue.strips[0].uri;
 ($('getStrip') as HTMLAnchorElement).href=img.src;
 img.decode().then(()=>{
  canvas.width=770;canvas.height=280;ctx.imageSmoothingEnabled=false;
  ctx.drawImage(img,0,Math.floor(img.naturalHeight*.32),img.naturalWidth,Math.round(img.naturalWidth*280/770),0,0,770,280);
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
