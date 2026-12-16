import index from '../../catalog/locations.json';
import sampler from '../../catalog/sampler-pages.json';
import {entries,local,bytes,sha} from '../settings';
import {fetchVerified} from '../sampler/archive';
import {renderMagazine} from './decode.mjs';
import {dataStrip} from '../sampler/align';
import {lessonPage,gridsForLesson} from '../lessons/index';
import {calibration} from '../sampler/index';
import {recoverMagazine,supportsPage} from '../magazine/index';

const pages:Record<string,any>=index.pages;
const locations:Record<string,any[]>=index.records;
const cache=new Map<string,any>();
export const memory=new Map<string,any>();
export const localPages=(r:any)=>local?.views?.[r.id];
export const refs=(r:any)=>locations[r.id]||[];
export const stored=(r:any)=>memory.get(r.id)??localPages(r)?.[0];
export const printInfo=(r:any,n=0)=>{
 const ref=refs(r)[n];if(!ref)return;
 const [source,part]=ref.key.split('-'),info=source==='sampler'?(sampler as any)[part]:pages[ref.key];
 if(!info)return;
 const embedded=!!local?.scans?.[ref.key];
 return {...info,...ref,source,part:Number(part),embedded,name:embedded?'Your copy':info.jpeg?'Internet Archive':'Apple II mirror',host:embedded?'Stored locally':info.jpeg?'archive.org':'mirrors.apple2.org.za',mb:(info.length/1000000).toFixed(1)};
}
export function remember(r:any,page:any){
 const entry=memory.get(r.id);
 if(entry?.index===page.index)memory.delete(r.id);
 memory.set(r.id,page);
 // Keep recent photographs in this tab only. The small BASIC files are cached independently.
 while(memory.size>5)memory.delete(memory.keys().next().value!);
}
const thumb=(c:HTMLCanvasElement)=>c.toDataURL('image/jpeg',.95);
async function jpegSheet(file:Blob){
 const image=await createImageBitmap(file);
 const c=document.createElement('canvas'),scale=Math.min(1,2600/Math.max(image.width,image.height));
 c.width=Math.round(image.width*scale);c.height=Math.round(image.height*scale);
 const ctx=c.getContext('2d',{willReadFrequently:true})!;
 ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(image,0,0,c.width,c.height);
 image.close();return c
}
async function magazineSheet(bytes:Uint8Array,s:any){
 const page=await renderMagazine(bytes,s);
 const {width,height,image}=page;
 // Keep the page legible even when the optical reading fails. Never
 // release a partial set or sample a resized canvas or compressed preview.
 const programs=supportsPage(s.key)?await recoverMagazine(s.key,page,entries).catch(()=>null):null;
 const c=document.createElement('canvas');c.width=width;c.height=height;
 const ctx=c.getContext('2d',{willReadFrequently:true})!,img=ctx.createImageData(width,height);
 for(let p=0,j=0;p<image.length;p++,j+=4){
  img.data[j]=img.data[j+1]=img.data[j+2]=image[p];img.data[j+3]=255
 }
 ctx.putImageData(img,0,0);return {...processPage(c),programs}
}
function processPage(canvas:HTMLCanvasElement){
 const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d')!;
 const original=thumb(canvas);
 const layer=ctx.getImageData(0,0,w,h),d=layer.data;
 for(let i=0;i<d.length;i+=4)d[i]=d[i+1]=d[i+2]=(Math.max(d[i],d[i+1],d[i+2])-25)*1.18;
 ctx.putImageData(layer,0,0);
 const clean=thumb(canvas);canvas.width=1;canvas.height=1;
 return {original,clean,width:w,height:h}
}
async function alignedStrips(id:string,file:Blob){
 const strips=[];
 // Process one crop at a time so the largest lesson never needs four
 // full-resolution image bitmaps in memory simultaneously.
 for(const grid of gridsForLesson(id)??[calibration(id)]){
  if(!grid)return [];
  const uri=await dataStrip(id,file,grid);
  if(!uri)return [];
  strips.push(uri)
 }
 return strips
}
export async function ownPage(r:any,file:Blob,i:number,calibrated=false){
 const ref=printInfo(r,i);
 if(calibrated&&supportsPage(ref?.key)){
  const bytes=new Uint8Array(await file.slice(ref.offset,ref.offset+ref.length).arrayBuffer());
  const photo=await magazineSheet(bytes,ref);
  if(!photo.programs?.[r.id])throw Error('Incomplete magazine set.');
  const item=await pageView(r,i,ref,photo);
  item.source='Your magazine PDF';remember(r,item);return item
 }
 const photo=processPage(await jpegSheet(file));
 const strips=calibrated?await alignedStrips(r.id,file):[];
 const item={...photo,boxes:ref?.boxes||r.pageRefs?.[i]?.area||[],strips,rotations:ref?.rotations||[],index:i,source:'Your page image',url:r.printings?.[i]?.url||r.url,isOwner:true};
 remember(r,item);return item
}
async function archiveImage(info:any,signal:AbortSignal){
 const url=new URL(info.jpeg);
 if(url.origin!=='https://archive.org'||!url.pathname.startsWith('/download/'))throw Error('Unexpected archive location.');
 const img=new Image();img.referrerPolicy='no-referrer';
 // Removing src does not necessarily settle an image decode promptly.
 // Release the controls on timeout even if the image host never answers.
 let cancel:()=>void=()=>{};
 const stopped=new Promise<never>((_,reject)=>{
  cancel=()=>{reject(Error('Cancelled'));img.removeAttribute('src')};
  signal.addEventListener('abort',cancel,{once:true})
 });
 try{
  if(signal.aborted)throw Error('Cancelled');
  img.src=url.href;await Promise.race([img.decode(),stopped]);
  if(!img.naturalWidth||Math.abs(img.naturalWidth/img.naturalHeight-info.width/info.height)>.045)throw Error('Page layout changed.');
  return {width:img.naturalWidth,height:img.naturalHeight,original:img.src,clean:img.src,remote:true}
 }finally{signal.removeEventListener('abort',cancel)}
}
export async function fetchPrinting(r:any,n:number,signal:AbortSignal){
 const info=printInfo(r,n);
 if(!info)throw Error('No calibrated page');
 let photo=cache.get(info.key);
 if(!photo){
  if(info.jpeg)photo=await archiveImage(info,signal);
  else{
   const body=info.embedded?bytes(local.scans[info.key]):await fetchVerified(info,signal);
   if(info.embedded&&(body.length!==info.length||await sha(body)!==info.sha256))throw Error('Different local page.');
   if(info.source==='sampler'){
    const file=new Blob([body],{type:'image/jpeg'});
    photo={...processPage(await jpegSheet(file)),file}
   }else photo=await magazineSheet(body,info);
  }
  if(signal.aborted)throw Error('Cancelled');
  cache.set(info.key,photo);if(cache.size>4)cache.delete(cache.keys().next().value!)
 }
 const view=await pageView(r,n,info,photo);
 if(!signal.aborted)remember(r,view);
 return view
}
async function pageView(r:any,n:number,info:any,photo:any){
 const {programs,...picture}=photo;
 const calibrated=info.source==='sampler'&&(calibration(r.id)?.page??lessonPage(r.id))===info.part;
 const file=programs?.[r.id]?new Blob([programs[r.id]]):calibrated?photo.file:undefined;
 const strips=calibrated?await alignedStrips(r.id,photo.file):[];
 return {...picture,file,index:n,boxes:info.boxes,rotations:info.rotations,sequence:info.sequence,strips,source:info.name,url:r.printings?.[n]?.url||r.url}
}
