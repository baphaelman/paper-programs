import {$,show,set,data,local,entries,escape as e,repo,download,bytes} from '../settings';
import {concert,pcDemo,runTitle,readBasic,savedTitle} from './play';
import {artwork} from '../art';
import {previews,thumb,previewLabel} from './previews';
import {supports,readable} from './capabilities';
import {availableMagazine} from '../magazine/index';
import {isLesson} from '../lessons/index';
import {icon} from '../icons';
import {inPlayer,playable,origin,heart,star,visitMark,galleryControls,openExhibit,setupGallery,galleryStatus,visitorResults,visitMode,emptyLabel} from './gallery';
import {mountSource} from '../print/view';
import {printInfo,localPages,stored} from '../print/sources';

const query=$('search') as HTMLInputElement,computer=$('system') as HTMLSelectElement,genre=$('genre') as HTMLSelectElement;
const count=9;
let filter='all',start=0;
function matches(r:any,key:string){
 switch(key){
  case 'all':return true;
  case 'play':return playable(r);
  case 'files':return !!data.files[r.id];
  case 'verify':return r.status==='wait';
  case 'text':return r.player==='text';
  case 'printer':return r.player==='printer';
  case 'graphics':return r.player==='graphics';
  case 'sound':return r.player==='music'||(!!local&&r.status==='music');
  default:return false
 }
}
const categories=[...new Set(entries.map(r=>r.category))].sort();
const jump=(r:any)=>'#item/'+r.id;
const link=(url:string,name:string)=>'<a href="'+e(url)+'" target="_blank" rel="noreferrer">'+e(name)+' '+icon('external')+'</a>';
const first=(r:any)=>r.printings?.[0]||{publication:r.source,printed:'',page:'',url:r.url};
const year=(r:any)=>first(r).printed.match(/[12]\d{3}/)?.[0]||'';
const selected=()=>entries.filter(r=>{
 const haystack=[r.title,r.platform,r.author,r.id,r.credit,r.description,r.dated?.year,
   ...(r.printings||[]).map((p:any)=>p.printed+' '+p.publication+' '+p.page),
   ...(r.sources||[]),r.source,r.player,r.question].join(' ').toLowerCase();
 return matches(r,filter)&&(!computer.value||r.platform===computer.value)&&(!genre.value||r.category===genre.value)&&query.value.trim().toLowerCase().split(/\s+/).every(w=>haystack.includes(w))
});
export const find=(id:string)=>entries.find(r=>r.id===id);
function badge(r:any){
 if(inPlayer(r))return ['open','Run program'];
 if(r.id==='poster-printer')return ['open','Make poster'];
 if(r.player==='music')return ['open',r.id==='music-composer'?'Play music':'Listen'];
 if(readable(r))return ['open','Read &amp; run'];
 if(r.id==='red2blue')return ['open','Try utility'];
 if(r.status==='music')return ['open',local?'Listen':'Read story'];
 if(r.status==='archive')return ['open','View file'];
 if(r.status==='wait')return ['pending','In review'];
 if(supports(r))return ['','Use a file'];
 return ['','View page']
}
function pageLabel(p:any){
 return !p.page?'':/^\d/.test(p.page)?'p. '+p.page:p.page.replace('Archive leaf ','scan ').replace('Archive leaves ','scans ').replace('Clipping ','scan ')
}
function frontGallery(){
 const firstLook=['polar-coords','poster-printer','kaleidoscope'].map(find);
 const copy:Record<string,[string,string]>={
  'polar-coords':['Draw a curve','Choose how intricate the pattern should be, then watch the Apple II trace it.'],
  'poster-printer':['Make a poster','Type a message. The program prints it sideways, one column of asterisks at a time.'],
  kaleidoscope:['Watch it run','A tiny program turns a handful of colored squares into a changing patchwork.']
 };
 set('count',String(entries.length));
 $('browseCollection').insertAdjacentHTML('beforeend',icon('right'));
 $('browsePicks').insertAdjacentHTML('afterbegin',icon('pick'));
 $('runAll').innerHTML='See all '+entries.filter(playable).length+' '+icon('right');
 $('highlights').innerHTML=firstLook.map(r=>{
  const edition=first(r),[action,intro]=copy[r.id];
  return `<article class="galleryItem"><a class="feature" data-open="${r.id}" href="${jump(r)}">
   <div class="featureArt">${thumb(r)}</div>
   <div class="printCaption"><span>${e(edition.publication)} · ${e(edition.printed)}</span>${previewLabel}</div>
   <h3>${e(r.title)}${icon('right')}</h3><p>${intro}</p>
   <span class="featureHost"><b>${action}</b>${e(origin(r))}</span></a>${star(r)}${heart(r)}</article>`
 }).join('');
 previews('frontDisplay','highlights',firstLook);
 const utility=find('red2blue'),p=first(utility);
 $('stripFeature').innerHTML=`<a class="specimen" data-open="${utility.id}" href="${jump(utility)}">
  <span class="specimenTop"><span>${e(p.publication)} · ${e(p.printed)} · p. ${e(p.page)}</span><span>${data.facsimiles.red2blue.bytes} bytes</span></span>
  <span class="inkStrip"><img src="${data.facsimiles.red2blue.strips[0].uri}" alt="Barcode redrawn from the recovered Red to Blue strip"></span>
  <span class="specimenName"><b>Red to Blue</b>${icon('right')}<span>Reconstructed strip</span></span>
  <small>${e(origin(utility).replace('Scan from ',''))}</small></a>`;
 const trio=['robot-minefield','grand-prix','kentucky-derby'].map(find);
 $('issueFeature').innerHTML=`<section class="sharedIssue">
  <div class="issueIntro"><div class="over">inCider · May 1986</div>
   <h2>Three games on one page</h2>
   <p>One strip held all of Robot Minefield and the start of Grand Prix. The second finished the race and still had room for Kentucky Derby.</p></div>
  <div>${trio.map(r=>`<a data-open="${r.id}" href="${jump(r)}">
    <span>${artwork(r.id,r.category)}</span><div><b>${e(r.title)}</b>
    <small>${e(origin(r))}</small></div>${icon('right')}</a>`).join('')}</div>
 </section>`;
 if(local)$('issueFeature').insertAdjacentHTML('beforebegin','<div class="callout localBar"><b>Personal collection</b> · '+entries.filter(r=>r.platform==='Apple II'&&playable(r)).length+' Apple II programs and both magazine performances stored offline. <a href="#collection">Open your collection '+icon('right')+'</a></div>');
}
export function library(){
 frontGallery();
 setupGallery(reset=>{
  if(reset){filter='all';query.value=genre.value=computer.value=''}
  start=0;list()
 });
 set('collectionIntro',local?'Locally stored programs open offline. Other titles load the scan from the archive named on the card.':'Open a program to see its printed barcode. The archive named on each card supplies the scan.');
 for(const name of categories)genre.add(new Option(name,name));
 const options=[['all','All'],['play','Run here'],['graphics','Graphics'],['printer','Print'],['text','Text'],['sound','Listen'],['files','Files'],['verify','In review']];
 for(const [id,label] of options){
  const b=document.createElement('button');b.dataset.filter=id;b.innerHTML=e(label)+' <span>'+entries.filter(x=>matches(x,id)).length+'</span>';
  b.onclick=()=>{filter=id;start=0;list()};$('filters').append(b)
 }
 const extra=$('extraFilters');
 const optionsOpen=(open:boolean)=>extra.setAttribute('aria-expanded',String(open));
 extra.onclick=()=>optionsOpen(extra.getAttribute('aria-expanded')!=='true');
 document.addEventListener('click',ev=>{
  if(!(ev.target as Element).closest('.search'))optionsOpen(false)
 });
 document.addEventListener('keydown',ev=>{
  if(ev.key==='Escape'&&extra.getAttribute('aria-expanded')==='true'){optionsOpen(false);extra.focus()}
 });
 $('filterMenu').addEventListener('focusout',ev=>{
  if(!(ev.relatedTarget instanceof Element&&ev.relatedTarget.closest('.search')))optionsOpen(false)
 });
 query.oninput=computer.onchange=genre.onchange=()=>{start=0;list()};
 $('clear').onclick=()=>{computer.value='';genre.value='';query.value='';filter='all';visitMode('all');start=0;list();query.focus({preventScroll:true})};
 const priorities=['mugwump','music-composer','poster-printer','pyramid','algebra','kaleidoscope','sound-of-pascal','red2blue','grand-prix','love','home-on-range','bubble-sort','hour-glass','paint-brush','switch','masterguess'];
 const rank=(r:any)=>priorities.includes(r.id)?priorities.indexOf(r.id):r.status==='wait'?200:100;
 entries.sort((a,b)=>rank(a)-rank(b)||a.title.localeCompare(b.title,'en'));
 list()
}
export function list(subset?:string){
 if(subset&&['seen','unseen','favorites','new','notes','picks'].includes(subset)){
  filter='all';visitMode(subset);start=0;query.value=genre.value=computer.value=''
 }else if(subset&&['all','play','sound','files','text','graphics','printer','verify'].includes(subset)){
  filter=subset;visitMode('all');start=0;query.value=genre.value=computer.value=''
 }
 const results=visitorResults(selected()),n=results.length;
 if(start>=n)start=Math.max(0,Math.floor((n-1)/count)*count);
 galleryStatus();
 const numFilters=Number(!!computer.value)+Number(!!genre.value);
 set('extraFilters','Filters'+(numFilters?' · '+numFilters:''));
 $('filters').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)));
 set('total',n?('Showing '+(start+1)+'–'+Math.min(start+count,n)+' of '+n):'No programs in this view');
 show('shelfEmpty',!n);set('shelfEmpty',n?'':emptyLabel());
 $('shelf').innerHTML=results.slice(start,start+count).map(r=>{
  const [cls,s]=badge(r),p=first(r);
  return `<article class="galleryItem"><a class="entryRow" href="${jump(r)}" data-open="${r.id}">
   <div class="editionThumb">${thumb(r)}<span class="cardCaption"><span class="printYear"><span>Printed</span> <b>${e(year(r))||'—'}</b></span>${previewLabel}${visitMark(r.id)}</span></div>
   <div class="rowTitle"><h3>${e(r.title)}</h3><p>${e(r.description)}</p><small>${e(origin(r))}</small></div>
   <div class="origin"><b>${e(r.platform)}</b>${e(p.publication)}</div>
   <span class="pill ${cls}">${s}${icon('right')}</span></a>${star(r)}${heart(r)}</article>`
 }).join('');
 previews('cardDisplay','shelf',results.slice(start,start+count));
 $('pages').innerHTML='<button class="secondary" id="previous" aria-label="Previous page">'+icon('prev')+' Previous</button><span>Page '+(n?1+Math.floor(start/count):0)+' of '+Math.ceil(n/count)+'</span><button class="secondary" id="next" aria-label="Next page">Next '+icon('next')+'</button>';
 function change(delta:number){
  start+=delta*count;list();
  const next=$(delta<0?'previous':'next') as HTMLButtonElement;
  (next.disabled?$(delta<0?'next':'previous'):next).focus({preventScroll:true});
 }
 const bottom=$('returnPages');bottom.hidden=n<=count;
 bottom.innerHTML=bottom.hidden?'':$('pages').innerHTML.replace('id="previous"','id="lowerPrev"').replace('id="next"','id="lowerNext"');
 for(const [id,delta,off] of [['previous',-1,start===0],['next',1,start+count>=n]] as const){
  const b=$(id) as HTMLButtonElement;b.disabled=off;b.onclick=()=>change(delta);
  const lower=$(delta<0?'lowerPrev':'lowerNext') as HTMLButtonElement;
  if(lower){
   lower.disabled=off;lower.onclick=()=>{change(delta);$('pages').scrollIntoView({block:'start'})}
  }
 }
}
const shortDated=(d:any)=>d.label.includes('copyright')?'© '+d.year:d.label==='Author release'?'Released '+d.year:d.label==='Program date'||d.label==='Author credit'?'Program · '+d.year:d.label+' · '+d.year;
function head(r:any){
 const p=first(r),by=r.author?[r.author]:[];
 if(r.dated)by.push(shortDated(r.dated));
 by.push((r.id==='pennants'?'Made in 2026':p.publication+(p.printed?' · '+p.printed:'')+(p.page?' · '+pageLabel(p):'')));
 return `<div class="trail"><a class="link" href="${r===pennants?'#extras':'#collection'}">${icon('left')} ${r===pennants?'Modern examples':'Collection'}</a><span class="mono">${e(r.platform)} / ${e(r.category)}</span>${r.id==='pennants'?'':galleryControls(r)}</div>
 <header class="exhibitHead"><div><h1>${e(r.title)}</h1><div class="factsLine">${by.map(k=>'<span>'+e(k)+'</span>').join('')}</div></div>
 <p>${e(r.description)}</p></header>`
}
function credits(r:any){
 if(r.id==='pennants')return '<div class="footnotes"><div><h2>Made for this archive</h2><p>This 2026 example uses the Applesoft BASIC file format. It stores its letters as instructions in the barcode. The text interpreter reads the same program in this browser.</p></div><div><h2>Try another</h2><a class="link" href="#collection/play">Browse original programs '+icon('right')+'</a></div></div>';
 const recordLink=link(repo+'/blob/main/catalog/editions/'+r.id+'.json','Catalog entry');
 const hashes=r.programHashes||[];
 const printings=(r.printings||[first(r)]).map((p:any)=>link(p.url,[p.publication,p.printed,pageLabel(p)].filter(Boolean).join(' · '))).join('<br>');
 const mention=r.dated?'<div><dt>'+e(r.dated.label)+'</dt><dd>'+r.dated.year+'</dd></div>':'';
 const file=data.files[r.id];
 const notes=r.dateNote||r.creditNote||'';
 return `<div class="footnotes">
 <section><h2>About this edition</h2><dl class="meta">
 ${r.author?'<div><dt>Credited to</dt><dd>'+e(r.author)+'</dd></div>':''}
 ${mention}<div><dt>Printed in</dt><dd>${printings}</dd></div>
 ${r.credit?'<div><dt>Source credit</dt><dd>'+e(r.credit)+'</dd></div>':''}
 <div><dt>Computer</dt><dd>${e(r.platform)}</dd></div></dl>
 ${notes?'<p class="note">'+e(notes)+'</p>':''}
 ${r.id==='mugwump'?'<p class="note">The <a href="https://mirrors.apple2.org.za/ftp.apple.asimov.net/unsorted/Basic_Computer_Games_Microcomputer_Edition_1978_Creative_Computing.pdf#page=129">1978 book</a> credits Project SOLO students and modifications by Bob Albrecht. The Apple II port has no separate credit.</p>':''}
 ${r.status==='music'?'<p>'+link('https://vintageapple.org/macuser/pdf/MacUser_8610_October_1986.pdf#page=110','Music tables')+' · '+link('https://vintageapple.org/macuser/pdf/MacUser_8612_December_1986.pdf#page=206','Reprint notice')+'</p>':''}
 </section>
 <section><h2>${r.trial||r.diskMatch?'What we checked':'What’s missing'}</h2>
 <p>${e(r.trial||r.review||'We’re looking for another printing or an independent disk copy to help check this recovery.')}</p>
 ${file?'<p>'+e(file.filename)+' · '+bytes(file.data).length.toLocaleString('en-US')+' bytes</p><p class="note">“'+e(r.notice)+'” '+link(r.evidence,'Notice source')+'</p><div class="actions"><button id="download" class="secondary">Save archival copy '+icon('down')+'</button></div><p class="note">Saved as a .bin file for study. Nothing is installed.</p>':''}
 ${hashes.length?'<details><summary>File fingerprints</summary><p>A SHA-256 fingerprint identifies the contents of a file, even if its name changes.</p>'+hashes.map((s:string)=>'<p class="codehash">'+e(s)+'</p>').join('')+'<p>'+recordLink+'</p></details>':''}
 ${!localPages(r)&&r.pageRefs?.length?'<details><summary>Compare an image from your copy</summary><label class="load">Choose a whole page with its margins. It stays in your browser.'+(r.pageRefs.length>1?'<select aria-label="Printing" id="refIdx">'+r.pageRefs.map((q:any,i:number)=>'<option value="'+i+'">'+e(q.publication)+'</option>').join('')+'</select>':'')+'<input type="file" id="uploadPage" accept="image/jpeg,image/png,image/webp"></label><p class="uploadNote" id="scanMessage" role="status"></p></details>':''}
 <a class="link" href="#help/${r.id}">Help with this entry ${icon('right')}</a></section></div>`
}
function pc(){
 return `<div class="pcShell"><div class="instrumentName"><h2>Try Red to Blue</h2><span class="mono">IBM PC</span></div><p>Apple and PC files used different line breaks. Enter a couple of lines and let the original utility convert them.</p>
 <form id="convertForm"><label for="appleText">Apple text</label><textarea id="appleText" rows="3" maxlength="4096" spellcheck="false">Greetings from 1986!\nWish you were here.</textarea><button class="cta" type="submit">Convert text ${icon('right')}</button>
 <div id="conversion"><b>PC text</b><pre id="pcResult" role="status">The converted text will appear here.</pre><p id="convertedRaw">The words should stay the same. Watch the byte count change.</p></div></form></div>`
}
function sound(r:any){
 return `<article class="printingStory">
  <div class="over">MacUser · 1986</div>
  <h2>Why the magazine printed it twice</h2>
  <p>Steven Martin found a way to fit Bach’s two-part canon into four strips. He stored half the piece and had the Macintosh play the same notes in reverse for the second half.</p>
  <div class="issueButtons" role="group" aria-label="Compare the two printings">
   ${r.printings.map((p:any,n:number)=>
    `<button type="button" data-issue="${n}" aria-pressed="false">
     <span><b>${e(p.printed)}</b> · p. ${e(p.page)}</span>
     <span>${n?'The replacement is upside down. Look for the four strips on the left.':'Look at the four strips on the right. Black blotches made them hard for scanners to read.'}</span>
     <small>${localPages(r)?'View local scan':'View scan from '+e(printInfo(r,n).host)+' · '+printInfo(r,n).mb+' MB'} ${icon('right')}</small>
    </button>`
   ).join('')}
  </div>
  <p class="note">The recovered file agrees with all 184 musical values we checked in the article. We haven’t run the original Macintosh program.</p>
  ${local?'<div id="printedRecording"></div>':''}
 </article>`
}
function archive(r:any){
 const sw=r.id==='switch';
 return `<div class="smallArt">${artwork(r.id,r.category)}</div><h2>${sw?'A match from 1985':'A program in six strips'}</h2>
 <p>${sw?'Scott Gillespie posted Switch in 1985. The following year it appeared on paper. The application’s data matches the copy the author posted.':'MasterGuess fills six printed strips on two pages. We read them in sequence and compared the program with a copy from the Boston Computer Society.'}</p>
 <div class="actions">${sw?link(repo+'/blob/main/archive/Switch.ras','Read the original code'):link(r.evidence,'Compare the disk source')}</div>
 <p class="note">${sw?'The source comes from the author’s separate post. ':''}This is a preserved Macintosh file. You can save it below.</p>`
}
function startPanel(r:any,direct:boolean){
 const page=printInfo(r);
 const loading=page.key==='magazine-28'?'Reading three programs from two strips…':page.boxes.length>1?'Reading all '+page.boxes.length+' strips…':'Reading the barcode from the page…';
 return `<div class="booting"><div class="monitorText" role="status"><div class="bootMessage">
 <div class="over">${icon('scan')} Apple II · ${e(r.title)}</div>
 <p id="archiveStatus">${direct||page.embedded?loading:'Choose “Read &amp; run” on the printed page to start.'}</p>
 <span>Source · ${e(page.host)}</span>
 </div></div>
 <p class="loadHint"><strong>First move</strong> ${e(r.hint)}</p>${ownFile(r)}</div>`
}
function review(r:any){
 return `<section class="review"><div class="over">In review · Page only</div><h2>Help verify this copy</h2>
 <p>${e(r.question||'Can you point us to another printing or an original disk?')}</p>
 <p class="note">The program isn’t ready to run here. A detail from the printed page, a manual or a working copy can help.</p>
 <a class="link" href="#help/${r.id}">Share a finding ${icon('right')}</a></section>`
}
function ownFile(r:any){
 const magazine=availableMagazine(r.id),lesson=isLesson(r.id);
 const source=magazine?'Magazine Strips':'Apple Sampler Library';
 const choose='Choose the original '+source+' PDF'+(lesson?' or the full page JPEG. Both parts of the lesson must match.':', or a matching program file.');
 return `<details class="ownFile" ${readable(r)?'':'open'}><summary>${readable(r)?'Use your own file instead':'Run your copy'}</summary>
 <p>${readable(r)?choose:'Internet Archive lets us display this scan, but the browser can’t read its pixels. Open the matching .bin file made with '+link(repo+'/tree/main/reader','the offline reader')+'.'}</p>
 <label class="load">Open a file on this device<input type="file" id="loadFile" accept="${magazine?'application/pdf,.bin':lesson?'application/pdf,.jpg,.jpeg':readable(r)?'application/pdf,.jpg,.jpeg,.bin':'.bin'}"></label>
 <p id="fileMessage" role="status"></p></details>`
}
export const pennants={id:'pennants',platform:'Apple II',category:'Example',title:'Paper Pennants',author:'Paper Programs',description:'Type a word and watch a short BASIC program turn it into a string of flags.',source:'2026',printings:[{publication:'Original example',printed:'2026'}]};
let generation=0;
export function record(r:any,direct=false){
 const token=++generation,live=()=>token===generation&&!$('record').hidden;
 $('programHeader').innerHTML=head(r);$('facts').innerHTML=credits(r);openExhibit(r);
 show('play',false);show('work',true);
 const canPlay=supports(r)&&!inPlayer(r);
 const start=(focus=false)=>{
  if(!live())return;
  show('work',false);runTitle(r,r===pennants,focus)
 };
 const ready=inPlayer(r)||r===pennants||savedTitle(r.id);
 const panel=$('work');
 panel.replaceChildren();
 if(ready)start();
 else if(r.id==='red2blue'){panel.innerHTML=pc();pcDemo()}
 else if(r.status==='music'){
  panel.innerHTML=sound(r);
  if(local)concert($('printedRecording'),'magazine')
 }
 else if(r.status==='archive')panel.innerHTML=archive(r);
 else if(readable(r))panel.innerHTML=startPanel(r,direct);
 else panel.innerHTML=canPlay?ownFile(r):review(r);
 function progress(text:string){if(live()&&$('archiveStatus'))set('archiveStatus',text)}
 async function startFile(file?:Blob){
  if(!live()||!file||ready||!readable(r)||savedTitle(r.id))return;
  progress('Checking the program…');
  try{await readBasic(r,file);if(live())start(true)}
  catch{progress('Could not verify the program. The printed page is still available.')}
 }
 const view=mountSource($('printView'),r,{
   direct,loaded:startFile,failed:progress,
   pageChanged:r.status==='music'?(index,loading)=>{
    panel.querySelectorAll<HTMLButtonElement>('button[data-issue]').forEach((b,i)=>{
     b.setAttribute('aria-pressed',String(i===index));
     b.setAttribute('aria-busy',String(i===loading))
    })
   }:undefined,
   started:host=>{if(!direct&&!printInfo(r)?.embedded)progress('Reading the page from '+host+'…')}
 });
 panel.querySelectorAll<HTMLButtonElement>('button[data-issue]').forEach((b,i)=>b.onclick=()=>view.load(i));
 if(!direct&&!printInfo(r)?.embedded&&stored(r)?.file)void startFile(stored(r).file);
 function bindFile(){
  const file=$('loadFile') as HTMLInputElement;if(!file)return;
  file.onchange=async()=>{
   const f=file.files?.[0];if(!f)return;
   try{
    const blob=availableMagazine(r.id)&&f.size>50000?(await view.add(f,0,true)).file:f;
    const image=await readBasic(r,blob);
    if(!live())return;
    if(image)await view.add(image,0,true);
    if(live())start(true)
   }catch{if(live()&&$('fileMessage'))set('fileMessage','Could not match this file with the listed edition.')}
   file.value=''
  }
 }
 bindFile();
 if($('download'))$('download').onclick=()=>download(r.id+'-archive.bin',bytes(data.files[r.id].data));
 const upload=$('uploadPage') as HTMLInputElement;
 if(upload)upload.onchange=async()=>{
  const file=upload.files?.[0];if(!file)return;
  try{
   if(file.size>24000000||!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Size');
   await view.add(file,Number(($('refIdx') as HTMLSelectElement)?.value||0));if(live()){set('scanMessage','Image opened on this device.');view.zoom()}
  }catch{if(live())set('scanMessage','Choose a JPEG, PNG or WebP under 24 MB.')}
  upload.value=''
 }
}
