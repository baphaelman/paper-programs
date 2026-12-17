import {$,data,local,escape as e} from '../settings';
import {artwork} from '../art';
import {firstScreen,type Output} from './first-screen';
import {readable} from './capabilities';
import {localThumbnail,printInfo,previewPrinting,previewFiles,retainedRange} from '../print/sources';

type Mode='output'|'page'|'both'|'illustrated'|'art';
type Picture={kind:string,html:string};
type Group={mode:Mode,stop:()=>void};
const groups=new Map<string,Group>();
const cached=new Map<string,string>();
const firstFrames=new Map<string,Output>();
const sample=(r:any)=>data.outputs[r.id]??local?.outputs?.[r.id]??firstFrames.get(r.id);
const names:Record<string,string>={screen:'Screen',text:'Screen',paper:'Sample print',notes:'Pitch chart',page:'Scan',art:'Illustration'};
const picture=(kind:string,src:string,alt:string):Picture=>({
 kind,html:`<span class="previewPhoto ${kind==='page'?'scanPhoto':kind}"><img referrerpolicy="no-referrer" alt="${e(alt)}" src="${e(src)}"></span>`
});
function drawing(r:any):Picture{
 return {kind:'art',html:'<span class="previewPhoto art" role="img" aria-label="Modern illustration">'+artwork(r.id,r.category)+'</span>'}
}
function output(r:any):Picture|undefined{
 const image=sample(r);
 const kind=image?.kind==='screen'&&r.player!=='graphics'?'text':image?.kind;
 if(r.id==='love'&&kind==='paper')return picture(kind,image.uri,'Love run with the message printed on page 60. The gaps in the text spell LOVE.');
 return image&&picture(kind,image.uri,names[kind]+' from a sample run of '+r.title)
}
function page(r:any,url:string):Picture{
 const p=r.printings[0];
 return picture('page',url,'Scanned page from '+p.publication+', '+p.printed)
}
function selected(r:any,mode:Mode,scan?:string){
 const result=output(r);
 if(mode==='art')return [drawing(r)];
 if(mode==='illustrated')return scan?[page(r,scan),drawing(r)]:[drawing(r)];
 if(mode==='output')return [result??drawing(r)];
 if(!scan)return [result??drawing(r)];
 return mode==='page'?[page(r,scan)]:[page(r,scan),result??drawing(r)]
}
export function thumb(r:any){
 return '<span class="previewWindow" data-preview-id="'+r.id+'"></span>'
}
export const previewLabel='<span class="mediaKind"></span>';

export function stopPreviews(){
 for(const group of groups.values())group.stop()
}

// Rendering a list (including search, sorting and history) never initiates a
// scan request. Only the two labelled view buttons below can start a batch.
export function previews(toolbar:string,region:string,records:any[]){
 const bar=$(toolbar),root=$(region);
 const previous=groups.get(toolbar);previous?.stop();
 bar.hidden=!records.length;
 if(!records.length){groups.delete(toolbar);return}
 const unique=new Map<string,any>(),urls=new Map<string,string>();
 const needsReader=new Set(records.filter(r=>!sample(r)&&readable(r)).map(r=>printInfo(r).key));
 const nodes=records.map(r=>{
  const info=printInfo(r),key=info.key;
  unique.set(key,r);
  // An earlier group might have shown a different program on this
  // page. An expired range needs fresh consent before another optical read.
  const uri=localThumbnail(r)??(needsReader.has(key)&&!retainedRange(key)?undefined:cached.get(key));
  if(uri)urls.set(key,uri);
  const box=root.querySelector<HTMLElement>('[data-preview-id="'+r.id+'"]')!;
  const label=box.closest('[data-open]')!.querySelector<HTMLElement>('.mediaKind')!;
  return {r,key,box,label}
 });
 const allLocal=records.every(r=>!!localThumbnail(r));
 const anyOutput=records.some(sample);
 const count=unique.size;
 const missing=()=>[...unique.entries()].filter(([key])=>!urls.has(key));
 const mode=previous?.mode;
 const needPages=(m?:Mode)=>m==='page'||m==='both'||m==='illustrated';
 const ready=missing().length===0;
 const hasPrograms=records.some(r=>sample(r)||readable(r));
 const initial:Mode=mode&&(!needPages(mode)||ready)&&(mode!=='output'||anyOutput)&&(mode!=='both'||hasPrograms)?mode:
  allLocal?hasPrograms?'both':'illustrated':anyOutput?'output':'art';
 const errors=new Set<string>(),attempted=new Set<string>();
 const canRead=(r:any)=>!sample(r)&&readable(r)&&!attempted.has(r.id);
 let queue:AbortController|undefined;
 const group:Group={mode:initial,stop:cancel};
 groups.set(toolbar,group);
 const tabs:[Mode,string][]=[['output','Output'],['page','Pages'],['both','Both'],['illustrated','Page + art'],['art','Art']];
 bar.innerHTML=`<div class="viewModes" role="group" aria-label="Card pictures" aria-describedby="${toolbar}Hint"></div>
  <span class="viewHint" id="${toolbar}Hint" role="status"></span>`;
 const note=bar.querySelector<HTMLElement>('.viewHint')!;
 const buttons=tabs.map(([key,name])=>{
  const button=document.createElement('button');
  button.type='button';button.dataset.view=key;button.textContent=name;
  if(!hasPrograms&&key==='both')button.disabled=true;
  if(key==='both')button.setAttribute('aria-label','Both the page and program output. Show an illustration where no output is available.');
  button.onclick=()=>choose(key);
  bar.querySelector('.viewModes')!.append(button);
  return button
 });
 buttons.forEach((button,index)=>button.onkeydown=ev=>{
  if(ev.key!=='ArrowLeft'&&ev.key!=='ArrowRight')return;
  ev.preventDefault();
  // Move focus without committing a download. Enter or Space activates it.
  const delta=ev.key==='ArrowRight'?1:-1;
  let i=index;
  do{i=(i+delta+buttons.length)%buttons.length}while(buttons[i].disabled);
  buttons[i].focus({preventScroll:true})
 });
 function consent(){
  const want=missing().map(([,r])=>printInfo(r));
  const hosts=[...new Set(want.map(info=>info.host))].join(' and ');
  const size=(want.reduce((sum,x)=>sum+x.length,0)/1e6).toFixed(1);
  return 'Page views load '+want.length+(want.length===1?' scan':' scans')+' from '+hosts+' · ~'+size+' MB.'
 }
 function update(){
  const remaining=missing().length;
  for(const b of buttons){
   const option=b.dataset.view as Mode;
   b.setAttribute('aria-pressed',String(group.mode===option));
   if(option==='output')b.disabled=!records.some(sample);
   b.setAttribute('aria-describedby',note.id);
   b.title=needPages(option)&&remaining&&!queue?consent():''
  }
  if(queue){
   note.textContent=(remaining?'Loading scans · '+(count-remaining)+' of '+count+' ready.':'Reading programs from the scans.')+' Choose Art to stop.';
  }else if(remaining&&needPages(group.mode)){
   note.textContent=consent().replace('load','retry');
  }else if(remaining){
   note.textContent=consent()+(records.some(canRead)?' “Both” also runs silent previews.':'')
  }else{
   note.textContent=allLocal?'Pages are stored locally. Screens and printouts show sample runs.':
     records.some(canRead)?'Scans loaded. “Both” also runs silent previews.':'Scans loaded. Illustrations are labeled where output is unavailable.'
  }
 }
 function render(only?:string){
  for(const {r,key,box,label} of nodes){
   if(only&&key!==only)continue;
   const src=urls.get(key),wanted=needPages(group.mode);
   const views=selected(r,group.mode,src);
   const tag=views.map(v=>v.kind==='paper'&&r.id==='love'?'Page example':names[v.kind]).join(' + ');
   if(box.dataset.showing!==tag){
    box.innerHTML=views.map(v=>v.html).join('');
    box.dataset.showing=tag;box.classList.toggle('paired',views.length===2)
   }
   const busy=!!queue&&wanted&&!src&&!errors.has(key);
   box.classList.toggle('getting',busy);
   label.textContent=busy?'Loading…':wanted&&!src&&errors.has(key)?'Scan unavailable':tag
  }
  update()
 }
 function cancel(){
  if(!queue)return;
  queue.abort();queue=undefined;errors.clear();
  group.mode=anyOutput?'output':'art';render()
 }
 function choose(m:Mode){
  if(!needPages(m)){cancel();group.mode=m;render();return}
  group.mode=m;
  if(queue||(!missing().length&&!(m==='both'&&records.some(canRead)))){render();return}
  const batch=queue=new AbortController();
  errors.clear();render();
  const pending=missing();
  // Keep full-resolution PDF decodes serial. Slow image redirects should
  // not block other hosts. Page keys shared by titles are requested once.
  const images=pending.filter(([,r])=>printInfo(r).jpeg);
  const documents=pending.filter(([,r])=>!printInfo(r).jpeg);
  const fetchNext=async(items:typeof pending)=>{
   while(items.length&&!batch.signal.aborted){
    const [key,r]=items.shift()!;
    const current=new AbortController(),stop=()=>current.abort();
    batch.signal.addEventListener('abort',stop,{once:true});
    const timeout=setTimeout(stop,30000);
    try{
     const url=await previewPrinting(r,current.signal);
     if(batch.signal.aborted)return;
     if(current.signal.aborted)throw Error('Cancelled');
     urls.set(key,url);
     // Reuse local, reduced copies in this tab. Do not persist archive
     // URLs across searches where they could trigger an unasked reload.
     if(url.startsWith('data:')){
      cached.set(key,url);
      while(cached.size>24)cached.delete(cached.keys().next().value!)
     }
    }catch{if(!batch.signal.aborted)errors.add(key)}
    finally{clearTimeout(timeout);batch.signal.removeEventListener('abort',stop)}
    if(!batch.signal.aborted)render(key)
   }
  };
  const compare=async()=>{
   await fetchNext(documents);
   for(const key of unique.keys()){
    if(batch.signal.aborted||group.mode!=='both')return;
    if(!urls.has(key))continue;
    const wanted=nodes.filter(x=>x.key===key&&canRead(x.r)).map(x=>x.r);
    if(!wanted.length)continue;
    try{
     const files=await previewFiles(wanted,batch.signal);
     for(const r of wanted){
      if(batch.signal.aborted||group.mode!=='both')return;
      const bytes=files.get(r.id);
      if(bytes){
       const view=await firstScreen(r,bytes,batch.signal);
       if(view)firstFrames.set(r.id,view)
      }
      if(!batch.signal.aborted)attempted.add(r.id)
     }
    }catch{
     // A failed program verification must never obscure the printed source.
     for(const r of wanted)attempted.add(r.id)
    }
    if(!batch.signal.aborted)render(key)
   }
  };
  void Promise.all([compare(),fetchNext(images),fetchNext(images)]).then(()=>{
   if(batch.signal.aborted)return;
   queue=undefined;render()
  })
 }
 render()
}
