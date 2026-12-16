import ranges from '../../catalog/sampler-pages.json';
import {sha} from '../settings';

// Only this PDF can be requested. No dynamic host names, credentials, site
// tracking parameters or user data. Nothing is fetched until a direct click.
const original='https://mirrors.apple2.org.za/ftp.apple.asimov.net/documentation/hardware/io/cauzin_softstrip/Cauzin%20Softstrip%20Apple%20Sampler%20Library.pdf';
export function pageFor(r:any){
 const s=(r.sources||[]).find((s:string)=>/^Apple Sampler Library p\. \d+$/.test(s));
 const page=s&&Number(s.split(' ').at(-1));
 if(!page||!Object.prototype.hasOwnProperty.call(ranges,String(page)))return null;
 return {...(ranges as any)[page],page}
}
export function fileInfo(r:any,play:boolean){
 const item=pageFor(r);
 if(!item)return '';
 return '<div class="callout archiveLaunch"><strong>Apple II archive · mirrors.apple2.org.za</strong><p>Your browser will request page '+item.page+' of the Apple Sampler Library ('+(item.length/1000000).toFixed(1)+' MB) from the archive. '+(play?'Decoding happens on your device.':'You can compare the original page with a cleaned view.')+'</p><button class="cta" id="readArchive">'+(play?'Read &amp; run':'Read the original page')+' →</button><p class="note" id="archiveStatus" role="status"></p></div>';
}
export function onArchive(r:any,handle:(file:Blob)=>Promise<void>){
 const btn=document.getElementById('readArchive') as HTMLButtonElement,note=document.getElementById('archiveStatus')!;
 const page=pageFor(r);if(!btn||!page)return;
 btn.onclick=async()=>{
  btn.disabled=true;const abort=new AbortController();
  const timer=setTimeout(()=>abort.abort(),24000);
  const cancel=()=>abort.abort();window.addEventListener('hashchange',cancel,{once:true});
  try{
   note.textContent='Reading one image from the Apple II archive…';
   const end=page.offset+page.length-1;
   const res=await fetch(original,{method:'GET',headers:{Range:'bytes='+page.offset+'-'+end},referrerPolicy:'no-referrer',credentials:'omit',redirect:'error',signal:abort.signal});
   if(res.status!==206||(res.headers.has('content-length')&&Number(res.headers.get('content-length'))!==page.length)){
    await res.body?.cancel();throw Error('Unexpected byte range')
   }
   const bytes=new Uint8Array(await res.arrayBuffer());
   if(bytes.length!==page.length||await sha(bytes)!==page.sha256)throw Error('The scan changed');
   if(!btn.isConnected)return;
   note.textContent='Checking the ink and the page layout…';
   await handle(new Blob([bytes],{type:'image/jpeg'}));
   note.textContent='Verified page '+page.page+'. No copy has been uploaded.'
  }catch{
   note.textContent='The page could not be verified. The archive may be unavailable or have changed its scan. You can still open the linked source or use your own copy.'
  }finally{clearTimeout(timer);btn.disabled=false;window.removeEventListener('hashchange',cancel)}
 }
}
