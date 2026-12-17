import {data,escape as esc,$,local} from '../settings';
import {icon} from '../icons';
import {printInfo,refs,fetchPrinting,stored,localPages,ownPage} from './sources';
import {readable} from '../museum/capabilities';

export function pagesOf(r:any){
 return localPages(r)?.length || refs(r).length || 1
}
export const external=(r:any)=>!!printInfo(r)&&!printInfo(r).embedded&&!localPages(r);
const graphic=(url:string,alt:string)=>{
 const img=new Image();img.referrerPolicy='no-referrer';img.decoding='async';img.alt=alt;
 img.src=url;img.draggable=false;return img
}
function cover(){
 const source=$('sheet').cloneNode(true) as HTMLElement;
 source.removeAttribute('id');
 for(const el of source.querySelectorAll('[id]'))el.id='insert-'+el.id;
 for(const el of source.querySelectorAll('[fill],[clip-path]')){
  for(const key of ['fill','clip-path'])if(el.hasAttribute(key))el.setAttribute(key,el.getAttribute(key)!.replace('url(#','url(#insert-'))
 }
 return source
}
// A magnifier uses the same original image as the page, including when the
// archive permits display in an <img> but disallows copying to a canvas.
type Crop={url:string,box:number[],turn:number,ratio:number,direct?:boolean};
function cutout(el:HTMLElement,crop:Crop,zoomed=false){
 const [x,y,w,h]=crop.box;
 const box=document.createElement('div');box.className='cutout';
 const img=graphic(crop.url,'');
 if(crop.direct)img.onload=()=>{
   if(img.naturalWidth&&img.naturalHeight)el.style.aspectRatio=String(img.naturalWidth/img.naturalHeight);
 };
 Object.assign(img.style,{width:100/w+'%',height:100/h+'%',left:-100*x/w+'%',top:-100*y/h+'%'});
 box.append(img);
 const quarterTurn=crop.turn===90||crop.turn===270;
 if(crop.turn)box.style.transform='rotate('+crop.turn+'deg)';
 if(quarterTurn){box.classList.add('quarter');box.style.width='100cqh';box.style.height='100cqw'}
 el.replaceChildren(box);
 if(!zoomed)el.style.aspectRatio=String(crop.ratio);
}
function cropsFor(v:any){
 const a:Crop[]=[];
 const n=Math.max(v.strips?.length||0,v.boxes?.length||0);
 for(let i=0;i<n;i++){
  if(v.strips?.[i]){
   const ratio=v.ratios?.[i]||.105;
   a.push({url:v.strips[i],box:[0,0,1,1],turn:0,ratio,direct:true});
  }else{
   const box=v.boxes[i],turn=v.rotations?.[i]||0;
   const ratio=box[2]*(v.width||1)/(box[3]*(v.height||1));
   a.push({url:v.original,box,turn,ratio:turn%180?1/ratio:ratio})
  }
 }
 return a
}
// A sixteen-byte header is non-program metadata. Draw its actual byte
// pairs in a normalized grid, with a visible cut at the end of the header.
export function headerGraphic(hex:string){
 if(!hex||!/^[a-f0-9]{32}$/.test(hex))return '';
 let d='';
 for(let i=0;i<8;i++){
  let bytes=parseInt(hex.slice(i*4,i*4+2),16)+256*parseInt(hex.slice(i*4+2,i*4+4),16);
  const bits=Array.from({length:16},(_,j)=>bytes>>j&1);
  const parity=(s:number)=>bits.reduce((p,b,j)=>j%2===s?p^b:p,0);
  [0,1,3+(i%2),...[parity(1),...bits,parity(0)].map((b,j)=>5+j*2+b),43,44,...(i%2?[45]:[])].forEach(x=>d+='M'+x+' '+i+'h1v1h-1Z');
 }
 return '<svg class="headerInk" viewBox="0 0 46 8" preserveAspectRatio="none" role="img" aria-label="Redrawn header of the first strip, showing only the identifying bytes" shape-rendering="crispEdges"><rect width="46" height="8" fill="#fff"/><path fill="#141d2c" d="'+d+'"/></svg>'
}
function blankStrip(r:any){
 if(r.stripHeader)return headerGraphic(r.stripHeader);
 return '<div class="ticketName">'+icon('page')+esc(r.title)+'</div>'
}
function fallback(r:any){
 if(r.id==='star-catch')return {isCover:true,strips:[($('stripPNG') as HTMLImageElement).src],ratios:[398/1908],caption:'The 160-byte game fits in the strip on the right.'};
 const demo=data.facsimiles[r.id];if(!demo)return null;
 return {drawn:true,strips:demo.strips.map((s:any)=>s.uri),ratios:demo.strips.map((s:any)=>s.width/s.height),source:demo.label,caption:demo.caption};
}
const getPages=(r:any)=>local?.views?.[r.id];
let closing:(()=>void)|undefined;
export function stopSource(){
 closing?.();closing=undefined
}
function hintSource(r:any,n:number){
 const s=printInfo(r,n);
 return s?s.host+' · '+s.mb+' MB':'';
}
export function mountSource(root:HTMLElement,r:any,opts:{direct?:boolean,pageChanged?:(index:number,pending:number)=>void,loaded?:(file?:Blob)=>void|Promise<void>,failed?:(msg:string)=>void,started?:(host:string)=>void}={}){
 const initial=getPages(r),temp=fallback(r),saved=stored(r);
 let i=saved?.index||0,current=saved||temp,which=0,mode='page',pos=38;
 let abort:AbortController|undefined;
 let loading=false,dead=false,message='',request=0,pending=-1;
 const total=pagesOf(r);
 const modal=$('zoom') as HTMLDialogElement;
 let expanded=false;

 const mounts=[root];
 function label(){
  const names=r.printings||[],item=names.length===total?names[i]:refs(r)[i]?.key==='magazine-36'?names.at(-1):names[0];
  if(r.id==='star-catch')return 'Star Catch · Game strip';
  if(current?.drawn)return current.source;
  if(!item)return r.source;
  return item.publication+' · '+item.printed+(total>1&&names.length===1?' · Sheet '+(i+1):'');
 }
 function caption(){
  if(message)return message;
  if(loading)return printInfo(r,i).embedded?'Reading your local copy…':'Reading the page from '+printInfo(r,i).host+'…';
  if(!current)return 'Open the full scan to see the barcode in place.';
  if(current.drawn)return external(r)?'Redrawn from the file. Original at '+hintSource(r,0)+'.':current.caption;
  if(current.isCover)return 'The strip on the right contains the game. Move the slider to explore its dots.';
  if(mode==='strip')return current.strips?.length&&!current.manual?'The scan follows the printed rows, turned upright.':'Use the slider to move along the enlarged strip.';
  if(mode==='clean')return current.remote?'A high-contrast view of the same scan.':'Color and paper shading are reduced so the black ink is easier to see.';
  return 'Move the slider to explore the highlighted barcode.'
 }
 function button(label:string,action:()=>void,cls=''){
   const b=document.createElement('button');b.type='button';b.className=cls;b.innerHTML=label;b.onclick=action;return b
 }
 function shell(host:HTMLElement,big:boolean){
  host.innerHTML='<div class="plateTop"><div class="plateTabs" role="group" aria-label="Print view"></div><button class="enlarge source-icon" aria-label="Enlarge the printed source" title="Enlarge the printed source">'+icon('expand')+'</button></div>'+
   '<div class="plateWindow"><div class="plateStage"></div><div class="glass"><div class="sample"></div></div></div>'+
   '<div class="inspectLine"><label><span>Scan line</span><input aria-label="Position along the printed strip" type="range" min="0" max="100" value="'+pos+'"></label><div class="stripSteps"></div></div>'+
   '<div class="plateFoot"><b></b><div class="pageSteps"></div></div><div class="plateNote" aria-live="polite"></div>';
  const enlarge=host.querySelector('.enlarge') as HTMLButtonElement;
  if(big){enlarge.hidden=true;host.classList.add('largePlate')}else enlarge.onclick=zoom;
  const slider=host.querySelector('input')!;
  slider.oninput=()=>{pos=+slider.value;for(const el of mounts)move(el)};
  const glass=host.querySelector('.glass') as HTMLElement;
  const track=(evt:PointerEvent)=>{
   const box=glass.getBoundingClientRect();pos=Math.round(Math.min(1,Math.max(0,(evt.clientX-box.left)/box.width))*100);
   for(const el of mounts)move(el)
  };
  glass.onpointerdown=ev=>{glass.setPointerCapture(ev.pointerId);track(ev)};
  glass.onpointermove=ev=>{if(glass.hasPointerCapture(ev.pointerId))track(ev)};

 }
 function zoom(){
  if(expanded||dead)return;
  modal.dispatchEvent(new Event('paper-inspect'));expanded=true;
  const holder=$('zoomView');
  modal.classList.add('paperDialog');holder.className='plate largePlate';holder.removeAttribute('tabindex');
  setTimeout(()=>{$('closeZoom').focus({preventScroll:true})},0);
  $('zoomName').textContent=r.title+' · Printed source';
  shell(holder,true);mounts.push(holder);modal.showModal();render(holder);
  modal.addEventListener('close',()=>{
   expanded=false;mounts.pop();modal.classList.remove('paperDialog');holder.className='';holder.tabIndex=0;
   holder.replaceChildren()
  },{once:true})
 }
 function sync(){
  opts.pageChanged?.(current?i:-1,pending);
  for(const el of mounts)render(el)
 }
 function loadingNotice(){
  opts.pageChanged?.(current?i:-1,pending);
  for(const el of mounts){
   el.querySelector('.plateNote')!.textContent=caption();
   el.querySelector('.plateWindow')?.classList.toggle('pending',loading);
   const load=el.querySelector<HTMLButtonElement>('.pullSheet');if(load){load.disabled=loading;load.textContent=loading?'Reading…':message?'Retry':readable(r)?'Read & run':'Show page'}
  }
 }
 async function load(n=0){
  if(dead||n===pending)return;
  // A new issue selection supersedes a slow request for the other printing.
  if(loading)abort?.abort();
  if(initial){i=n;current=initial[n];which=0;mode='page';pos=38;sync();return}
  const info=printInfo(r,n);if(!info)return;
  opts.started?.(info.host);pending=n;loading=true;message='';const id=++request;
  const controller=new AbortController();abort=controller;
  const stop=setTimeout(()=>controller.abort(),30000);
  loadingNotice();
  try{
    const view=await fetchPrinting(r,n,controller.signal);
    if(dead||id!==request)return;
    if(controller.signal.aborted)throw Error('Cancelled');
    i=n;current=view;which=0;mode='page';pos=38;sync();
    if(n===0&&readable(r)){
     if(view.file)await opts.loaded?.(view.file);
     else opts.failed?.('These strips did not pass verification. You can still explore the page or use your own copy.')
    }
  }catch(err){
    if(dead||id!==request)return;
    message=controller.signal.aborted?'The archive took too long. Retry the scan or use the source link below.':'Couldn’t read this copy. You can retry or use the source link below.';
    opts.failed?.(message);
  }finally{
    clearTimeout(stop);
    if(!dead&&id===request){loading=false;pending=-1;loadingNotice()}
  }
 }
 function setMode(key:string){
  mode=key;sync()
 }
 function shift(delta:number){
  const n=cropsFor(current).length;
  which=(which+delta+n)%n;
  sync()
 }
 function stepper(host:HTMLElement,key:string,n:number,count:number,go:(x:number)=>void){
  const parent=host.querySelector('.'+key+'Steps') as HTMLElement;parent.replaceChildren();
  if(count===1){
    parent.textContent=key==='strip'?'1 strip':'';return
  }
  if(!count)return;
  const back=button(icon('prev'),()=>go(-1),'source-icon'),next=button(icon('next'),()=>go(1),'source-icon');
  back.setAttribute('aria-label','Previous '+key);next.setAttribute('aria-label','Next '+key);
  const value=document.createElement('span');value.textContent=(key==='page'?'Page ':'Strip ')+(n+1)+' / '+count;
  parent.append(back,value,next)
 }
 function move(host:HTMLElement){
  const slider=host.querySelector('input')!;
  slider.value=String(pos);
  if(!current)return;
  const mark=host.querySelector<HTMLElement>('.locator');
  if(mark)mark.style.top=pos+'%';
  const section=host.querySelector<HTMLElement>('.sample-image');
  if(section){section.style.top=pos+'%';section.style.transform='translateY(-'+pos+'%)'}
  const large=host.querySelector<HTMLElement>('.largeRoll');
  if(large){large.style.transform='translateY(-'+pos+'%)';large.style.top=pos+'%'}
 }
 function render(host:HTMLElement){
  const big=host!==root;
  const tabs=host.querySelector('.plateTabs') as HTMLElement,stage=host.querySelector('.plateStage') as HTMLElement;
  const sample=host.querySelector('.sample') as HTMLElement,glass=host.querySelector('.glass') as HTMLElement;
  const slider=host.querySelector('input')!;
  const old=host.contains(document.activeElement)?(document.activeElement as HTMLElement)?.getAttribute('aria-label'):null;

  stage.replaceChildren();sample.replaceChildren();tabs.replaceChildren();
  const rules=current?.drawn?[['page','Full strip'+(current.strips.length>1?'s':'')],['strip','Detail']]:current?.isCover?[['page','Cover'],['strip','Barcode']]:[['page','Original'],['clean','Cleaned'],['strip','Barcode']];
  if(!current){tabs.innerHTML='<strong class="smallLabel">Printed source</strong>'}
  else{
   const buttons=rules.map(([key,title])=>{
    const b=button(title,()=>setMode(key));
    b.setAttribute('aria-pressed',String(mode===key));b.setAttribute('aria-label',title);
    b.dataset.look=key;tabs.append(b);return b
   });
   buttons.forEach((b,j)=>b.onkeydown=evt=>{
    if(!['ArrowLeft','ArrowRight'].includes(evt.key))return;
    evt.preventDefault();const next=buttons[(j+(evt.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length];
    next.focus({preventScroll:true});next.click()
   })
  }
  host.querySelector<HTMLElement>('.plateFoot b')!.textContent=label();
  const crops=current?cropsFor(current):[],choice=crops[which];
  host.querySelector<HTMLElement>('.plateNote')!.textContent=caption();
  stepper(host,'strip',which,crops.length,shift);
  stepper(host,'page',i,current&&!current.drawn?total:0,delta=>load((i+total+delta)%total));
  host.querySelector<HTMLElement>('.plateWindow')!.classList.toggle('pending',loading);
  host.classList.toggle('noSource',!current);host.classList.toggle('showInk',mode==='clean'&&!!current?.remote);
  host.classList.toggle('showDetail',mode==='strip');
  slider.disabled=!choice;
  host.querySelector<HTMLElement>('.inspectLine')!.style.visibility=choice?'visible':'hidden';
  glass.hidden=!choice;
  if(!current){
    const data=printInfo(r);
    stage.innerHTML='<div class="paperPlaceholder">'+blankStrip(r)+'<span class="mono">'+(r.stripHeader?'Header · 16 bytes':'Source page')+'</span><p>'+esc(data?.name||'Scan unavailable')+'</p><small>'+esc(hintSource(r,0))+'</small></div>';
    if(data){
      const act=button(loading?'Reading…':readable(r)?'Read &amp; run':'Show page',()=>load(0),'cta pullSheet');
      if(!big)act.id='readArchive';act.disabled=loading;
      stage.firstElementChild!.append(act)
    }
  }else{
   if(mode==='strip'&&choice){
    const shell=document.createElement('div');shell.className='largeRoll';shell.style.aspectRatio=String(choice.ratio);
    cutout(shell,choice,true);stage.append(shell)
   }else if(current.isCover)stage.append(cover());
   else if(current.drawn){
    const roll=document.createElement('div');roll.className='plateStack';
    const max=Math.max(...data.facsimiles[r.id].strips.map((s:any)=>s.height));
    for(const [k,url] of current.strips.entries()){
     const img=graphic(url,r.title+' · strip '+(k+1));img.style.height=100*data.facsimiles[r.id].strips[k].height/max+'%';
     const part=button('',()=>{which=k;sync()},'packet');part.setAttribute('aria-label','Select strip '+(k+1));part.setAttribute('aria-pressed',String(which===k));part.append(img);
     if(k===which)part.classList.add('chosen');
     roll.append(part)
    }
    stage.append(roll)
   }else{
    const page=document.createElement('div');page.className='sourceImage';
    const original=graphic(mode==='clean'?current.clean:current.original,'Scanned page from '+label());
    page.append(original);
    for(const [j,[x,y,w,h]] of (current.boxes||[]).entries()){
      const marker=button('',()=>{which=j;sync()},'boxMark'+(which===j?' here':''));
      marker.setAttribute('aria-label','Inspect strip '+(j+1));marker.setAttribute('aria-pressed',String(which===j));
      Object.assign(marker.style,{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'});page.append(marker)
    }
    const fit=()=>{if(original.naturalWidth)page.style.setProperty('--shape',String(original.naturalWidth/original.naturalHeight))};
    original.onload=fit;if(original.complete)fit();
    stage.append(page);
    if(choice){
     const stripe=document.createElement('div');stripe.className='barcodeSample';cutout(stripe,choice);stage.append(stripe)
    }
   }
   if(choice){
    const image=document.createElement('div');image.className='sample-image';image.style.aspectRatio=String(choice.ratio);cutout(image,choice,true);sample.append(image);
    const target=stage.querySelector('.barcodeSample,.chosen,.printCode');if(target){
     const mark=document.createElement('span');mark.className='locator';target.append(mark)
    }
   }

  }
  if(current?.drawn&&external(r)){
    const box=host.querySelector('.pageSteps')!;
    const ext=button('Original '+icon('external'),()=>load(0),'quiet pullSheet');
    ext.title='Open the original page from '+hintSource(r,0);ext.setAttribute('aria-label',ext.title);
    box.replaceChildren(ext)
  }
  if(!big){
    for(const im of stage.querySelectorAll<HTMLElement>('.sourceImage img,.sheet,.barcodeSample,.largeRoll')){
     im.onclick=zoom;im.style.cursor='zoom-in'
    }
  }
  move(host);
  if(old)Array.from(host.querySelectorAll<HTMLElement>('button[aria-label]')).find(b=>b.getAttribute('aria-label')===old)?.focus({preventScroll:true})
 }
 shell(root,false);sync();
 closing=()=>{dead=true;abort?.abort();if(expanded)modal.close()};
 if(!initial&&(printInfo(r)?.embedded||opts.direct&&external(r)))void load();
 return {
  load,
  add:async(file:Blob,index:number,calibrated=false)=>{
    const item=await ownPage(r,file,index,calibrated);
    if(!dead){current=item;i=index;mode='page';which=0;message='';sync()}
    return item
  },
  zoom
 }
}
