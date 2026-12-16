import {fileInfo,onArchive,pageFor} from '../sampler/archive';
import {$,show,set,data,local,entries,escape as e,repo,download,bytes} from '../settings';
import {concert,pcDemo,setupBasic} from './play';
import {artwork} from '../art';
import {available} from '../sampler/index';
import {viewRecord,compareLocal,storeScan} from './scans';

const query=$('search') as HTMLInputElement,computer=$('system') as HTMLSelectElement,genre=$('genre') as HTMLSelectElement;
const supports=(r:any)=>r.status==='trial'&&r.id!=='albers';
const inPlayer=(r:any)=>local&&['tested','trial'].includes(r.status);
const playable=(r:any)=>inPlayer(r)||available(r.id)||r.id==='red2blue';
const count=9;
let filter='all',start=0;
const matches=(r:any,key:string)=>key==='all'||(key==='play'&&playable(r))||(key==='files'&&data.files[r.id])||(key==='verify'&&r.status==='wait')||(key==='text'&&supports(r))||(key==='sound'&&r.id==='sound-of-pascal');
const categories=[...new Set(entries.map(r=>r.category))].sort();
const jump=(r:any)=>'#item/'+r.id;
const link=(url:string,name:string)=>'<a href="'+e(url)+'" target="_blank" rel="noreferrer">'+e(name)+' ↗</a>';
const selected=()=>entries.filter(r=>{
 const haystack=[r.title,r.platform,r.author,r.id,r.credit,r.description,...(r.sources||[]),r.source].join(' ').toLowerCase();
 return matches(r,filter)&&(!computer.value||r.platform===computer.value)&&(!genre.value||r.category===genre.value)&&query.value.trim().toLowerCase().split(/\s+/).every(w=>haystack.includes(w))
});
export const find=(id:string)=>entries.find(r=>r.id===id);
function badge(r:any){
 if(inPlayer(r))return ['open',r.status==='trial'?'Try program':'Run program'];
 if(available(r.id))return ['open','Read &amp; run'];
 if(r.id==='red2blue')return ['open','Try online'];
 if(r.status==='music')return ['open','Listen'];
 if(r.status==='archive')return ['open','Archived file'];
 if(r.status==='wait')return ['pending','In review'];
 if(supports(r))return ['','Bring a file'];
 return ['','Source record']
}
export function library(){
 set('count',String(entries.length));
 const features=[
 ['red2blue','The 562-byte fix','Try the real 1986 program that helped Apple and IBM computers read the same letters.','Try it'],
 ['sound-of-pascal','A magazine that plays Bach','Hear a melody that runs forward and backward, and meet the damaged page that carried it.','Listen'],
 ['mugwump','The Mugwump hunt','Can you find four hidden creatures in ten guesses? Read this 1985 printing and play.','Play']
 ];
 $('highlights').innerHTML=features.map(([key,title,text,verb])=>{
  const r=find(key);return '<a class="feature" href="'+jump(r)+'"><div class="featureArt">'+artwork(key)+'</div><div class="mono">'+e(r.platform)+' &nbsp; / &nbsp; '+e(verb)+'</div><h3>'+e(title)+' <i>↗</i></h3><p>'+e(text)+'</p></a>'
 }).join('');
 if(local){
  $('highlights').insertAdjacentHTML('beforebegin','<div class="callout localBar"><b>Personal collection</b> · 23 Apple II programs, both magazine tunes and the print views. <a href="#collection/play">Run a program →</a></div>')
 }
 const intro=local?'This personal copy contains 23 playable Apple II titles. Six have detailed tests and 17 have passed a short trial. Choose a title to play or see its original page.':'Try a 1980s program, hear Bach, or help check a page. “Read & run” uses the original scan from a public archive. You choose whether to load it. “In review” means we’re still checking the files or controls.';
 set('collectionIntro',intro);
 for(const name of categories)genre.add(new Option(name,name));
 const options=[['all','All'],['play',local?'Run here':'Try online'],['sound','Listen'],['files','Archived files'],...[...(local?[]:[['text','Text programs']])],['verify','In review']];
 for(const [id,label] of options){
  const b=document.createElement('button');b.dataset.filter=id;b.textContent=label+' · '+entries.filter(x=>matches(x,id)).length;
  b.onclick=()=>{filter=id;start=0;list()};$('filters').append(b)
 }
 query.oninput=computer.onchange=genre.onchange=()=>{start=0;list()};
 $('clear').onclick=()=>{computer.value='';genre.value='';query.value='';filter='all';start=0;list();query.focus()};
 const priorities=(local?['mugwump','the-monster-in-the-marsh','algebra','paint-brush']:[]).concat(['mugwump','red2blue','sound-of-pascal','switch','masterguess','algebra','hour-glass','paint-brush','bubble-sort']);
 const rank=(r:any)=>priorities.includes(r.id)?priorities.indexOf(r.id):r.status==='wait'?200:100;
 entries.sort((a,b)=>rank(a)-rank(b)||a.title.localeCompare(b.title,'en'));
 list();
}
export function list(subset?:string){
 if(subset&&['all','play','sound','files','text','verify'].includes(subset)){
   filter=subset;start=0;query.value=genre.value=computer.value='';
 }
 const results=selected(),n=results.length;
 $('filters').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)));
 set('total',n?('Showing '+(start+1)+'–'+Math.min(start+count,n)+' of '+n):'No matches. Try another title or clear the filters.');
 $('shelf').innerHTML=results.slice(start,start+count).map(r=>{
  const [cls,s]=badge(r);
  return '<a class="entryRow" href="'+jump(r)+'">'+artwork(r.id,r.category)+'<div><h3>'+e(r.title)+'</h3><p>'+e(r.description)+'</p></div><div class="origin"><b>'+e(r.platform)+'</b>'+e(r.source)+'</div><span class="pill '+cls+'">'+s+'</span></a>'
 }).join('');
 show('pages',true);
 $('pages').innerHTML='<button class="secondary" id="previous">← Previous</button><span>Page '+(n?1+Math.floor(start/count):0)+' of '+Math.ceil(n/count)+'</span><button class="secondary" id="next">Next →</button>';
 function change(delta:number){
  start+=delta*count;list();
  const next=$(delta<0?'previous':'next') as HTMLButtonElement;
  (next.disabled?$(delta<0?'next':'previous'):next).focus({preventScroll:true});
 }
 for(const [id,delta,off] of [['previous',-1,start===0],['next',1,start+count>=n]] as const){
  const b=$(id) as HTMLButtonElement;b.disabled=off;b.onclick=()=>change(delta)
 }
}
function sourceInfo(r:any){
 const refs=r.pageRefs?.length?r.pageRefs.map((p:any)=>link(p.link,p.publication+' · PDF '+p.page)).join('<br>'):link(r.url,r.source);
 let content='<h2>Where it appeared</h2><dl class="meta"><div><dt>Computer</dt><dd>'+e(r.platform)+'</dd></div>'+
 (r.author?'<div><dt>Credited to</dt><dd>'+e(r.author)+'</dd></div>':'')+
 (r.credit?'<div><dt>Also credited</dt><dd>'+e(r.credit)+'</dd></div>':'')+
 '<div><dt>Printing</dt><dd>'+refs+'</dd></div>'+
 (r.barcodeCount?'<div><dt>Printed strips</dt><dd>'+r.barcodeCount+'</dd></div>':'')+'</dl>';
 if(r.creditNote)content+='<p class="note">'+e(r.creditNote)+'</p>';
 if(r.sources?.length>1)content+='<p class="note">Other locations in the collection include '+e(r.sources.filter((x:string)=>x!==r.source).join(' and '))+'.</p>';
 if(r.status==='music')content+='<p>'+link('https://vintageapple.org/macuser/pdf/MacUser_8610_October_1986.pdf#page=110','Printed music tables')+' · '+link('https://vintageapple.org/macuser/pdf/MacUser_8612_December_1986.pdf#page=206','The reprint notice')+'</p>';
 return content
}
function inspection(r:any){
 if(!r.pageRefs?.length)return '';
 const own=local?.views?.[r.id]?.[0];
 if(own)return '<button class="scanPreview" id="look"><img alt="Open the original printed page" src="'+own.thumb+'"></button><div class="actions"><button class="secondary" id="lookBtn">Inspect scan &amp; cleaned view</button></div><p class="note">Original page shown first. You can highlight the program, switch printings, or inspect the straightened strip.</p>';
 return '<details><summary>Compare a page from your copy</summary><p>Open the original PDF from this record. Save the whole page as a JPEG or PNG with its margins. You can compare your image with a cleaned view and see where the strips sat. Nothing is sent online.</p><label class="load">Choose your page image'+(r.pageRefs.length>1?'<select aria-label="Printing" id="refIdx">'+r.pageRefs.map((ref:any,i:number)=>'<option value="'+i+'">'+e(ref.publication)+'</option>').join('')+'</select>':'')+'<input type="file" id="uploadPage" accept="image/jpeg,image/png,image/webp"></label><p class="uploadNote" id="scanMessage" role="status"></p></details>'
}
function activity(r:any){
 if(r.id==='red2blue')return '<h2>Try the original utility</h2><p>This 1986 program fixed a problem with line breaks. Type two lines. We’ll store them the way an Apple II did, then let the original program convert them for a PC.</p><form id="convertForm" class="callout"><label for="appleText">Apple text · plain English characters</label><textarea id="appleText" rows="3" maxlength="4096">Greetings from 1986!\nWish you were here.</textarea><button class="cta" type="submit">Run Red to Blue →</button><div id="conversion"><b>PC text</b><pre id="pcResult" role="status">Run the program to see the result.</pre><p id="convertedRaw">The words will look the same. Check the byte count for the extra line breaks.</p></div></form><p class="note">The original 8086 instructions run against two temporary files in memory. No disk access or uploads.</p>';
 if(r.status==='music')return '<section class="synth"><h2>Bach’s Crab Canon</h2><div id="tracks" class="tabs"></div><canvas id="notes" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="30" aria-valuenow="0" width="960" height="280" aria-label="Two instrumental parts over time. Select a note to jump there."></canvas><audio id="concert" controls preload="metadata"></audio><p id="trackDetail"></p><p id="newMusic"><strong>New performance from Bach’s score.</strong> This recording was made independently of the 1986 Macintosh program. '+link(data.track.url,'See the score')+'</p></section><div class="storyBlock"><h3>One note went missing</h3><p>The initial reading passed every barcode check. Yet one note in the file was unreadable. A closer look at October recovered the pitch. Combining it with the December reprint also fixed errors elsewhere.</p><p>Our test used only the two barcode images. The printed music tables were used afterward to check the result.</p></div>';
 if(r.status==='archive')return '<div class="smallArt">'+artwork(r.id,r.category)+'</div><h2>'+ (r.id==='switch'?'Two paths to the same file':'From two pages to a disk match')+'</h2><p>'+(r.id==='switch'?'Scott Gillespie posted Switch and its source in 1985. The following year the accessory appeared as barcodes in Nibble Mac. The surviving magazine copy matches the author’s program.':'We combined strips from consecutive pages in Nibble Mac and checked the file against a surviving Boston Computer Society disk.')+'</p>';
 if(inPlayer(r))return '<div class="actions"><a class="cta" href="#run/'+r.id+'">Run '+e(r.title)+' →</a></div><p>Use your keyboard or the keys on screen. The Apple II runs the recovered program from a read-only disk.</p>'+(r.hint?'<p>'+e(r.hint)+'</p>':'')+'<div class="callout"><strong>'+ (r.status==='trial'?'Short trial':'Detailed tests')+'</strong><p>'+e(r.trial)+'</p></div>';
 if(available(r.id))return '<h2>Read the program from paper</h2><p>The reader finds the strip in the 1985 Apple Sampler Library and checks the file before opening it. You can inspect the page while you play.</p>'+fileInfo(r,true)+'<details><summary>Use your own file instead</summary><p>'+link(r.url,'Get the original PDF (71 MB)')+'</p><label class="load">Choose that PDF or a matching .bin file<input type="file" id="loadFile" accept="application/pdf,.bin,.jpg,.jpeg"></label></details><p id="fileMessage" class="uploadNote" role="status"></p><a class="link" id="reopen" hidden href="#run/'+r.id+'">Run this program again →</a><p class="note">Nothing is uploaded. This is a text interpreter. Random choices and timing may differ from the original Apple II.</p><p><a href="#pennants">Try a short BASIC example without a file →</a></p>';
 if(supports(r))return '<h2>Run your copy</h2><p>We tested this edition from paper. This public record contains its fingerprint and instructions.</p><ol><li>'+link(r.url,'Open the scanned publication')+' and save a personal copy if you have permission.</li><li>Use the '+link(repo+'/tree/main/reader','local reader')+' on PDF page '+e(String(r.pageRefs[0].page))+'.'+(r.pageRefs[0].page===28?' Use the catalog comparison for this shared page.':'')+'</li><li>Choose the matching BASIC file below. Only this edition can run.</li></ol><label class="load">Recovered file · .bin<input type="file" id="loadFile" accept=".bin"></label><p id="fileMessage" class="uploadNote" role="status"></p><a class="link" id="reopen" hidden href="#run/'+r.id+'">Run the selected file again →</a><p class="note">The text interpreter runs locally. Timing and random numbers can differ. Your file stays on this device.</p><p><a href="#pennants">No file? Try an original BASIC example →</a></p>';
 return '<div class="smallArt">'+artwork(r.id,r.category)+'</div><h2>'+(r.status==='wait'?'Help check this edition':'What survives')+'</h2><p>'+(r.status==='wait'?'Have you seen another printing or a disk copy? An issue, page number or file listing can help us confirm what belongs together.':'The program ran on a virtual Apple II during our tests. We link to the printing here because we have not confirmed permission to share a separate copy of the program.')+'</p>';
}
export function record(r:any){
 const file=data.files[r.id],own=!!local?.views?.[r.id];
 const downloadBox=file?'<div class="callout"><h3>Preserved file</h3><p>'+e(file.filename)+' · '+bytes(file.data).length.toLocaleString('en-US')+' bytes</p><p class="note">“'+e(r.notice)+'” '+link(r.evidence,'Source')+'</p><div class="actions"><button id="download" class="secondary">Save archival copy ↓</button></div><p class="note">Saved as inert .bin data for study. This site never installs it.</p>'+(r.sourceCode?'<p>'+link(repo+'/blob/main/archive/Switch.ras','Read the original source')+'</p><p class="note">From the author’s '+link(r.sourceCode,'separate 1985 post')+'.</p>':'')+'</div>':'';
 const hashes=r.programHashes??[];
 $('record').innerHTML='<div class="entryTop"><a class="link" href="#collection">← Collection</a><span class="mono">'+e(r.platform)+' / '+e(r.category)+'</span></div><h1 class="entryTitle">'+e(r.title)+'</h1><p class="lede">'+e(r.description)+'</p><div class="recordGrid"><div>'+activity(r)+downloadBox+'</div><aside>'+(own?inspection(r):'')+sourceInfo(r)+(!own&&!available(r.id)?fileInfo(r,false):'')+(!own?inspection(r):'')+
  (!inPlayer(r)&&r.trial?'<div class="callout"><strong>What we checked</strong><p>'+e(r.trial)+'</p></div>':'')+(r.diskMatch?'<p>A preserved disk confirms the BASIC file contents. The program still needs a separate check in the player.</p>':'')+
  (hashes.length?'<details><summary>File fingerprints &amp; evidence</summary><p>Each long number identifies one exact file. A different printing can have the same name and different contents.</p>'+hashes.map((h:string)=>'<p class="codehash">SHA-256 · '+e(h)+'</p>').join('')+'<p>'+link(repo+'/blob/main/catalog/editions/'+r.id+'.json','Catalog record')+'</p></details>':'')+'<a class="link" href="#help/'+r.id+'">Add evidence or a correction →</a></aside></div>';
 if(file)$('download').onclick=()=>download(r.id+'-archive.bin',bytes(file.data));
 if(r.id==='red2blue')pcDemo();if(r.status==='music')concert();
 if(own){$('look').onclick=$('lookBtn').onclick=()=>viewRecord(r)}
 else{
  compareLocal(r);
  if(!available(r.id))onArchive(r,async file=>{
    const item=pageFor(r);
    const rec=r.pageRefs?.[0]?.page===item.page?r:{...r,pageRefs:[{page:item.page,publication:'Apple Sampler Library',link:r.url,area:[]}]};
    await storeScan(rec,file,0);if($('record').querySelector('#readArchive'))viewRecord(rec)
  })
 }
 if(supports(r)&&!own)setupBasic(r)
}
