import { $,data,local,entries,repo,show } from './settings'
import {library,list,find,record} from './museum/library'
import {inkExample,inspect} from './museum/scans'
import {runTitle,dispose} from './museum/play'
import {about,contribute} from './museum/help'
import {showGame,leaveGame,scan} from './arcade/play'

const panel=document.createElement('div');panel.id='panel';$('play').prepend(panel);
document.querySelectorAll<HTMLAnchorElement>('[data-repo]').forEach(link=>{link.href=repo+'/'+link.dataset.repo;link.target='_blank';link.rel='noreferrer'});
document.querySelectorAll<HTMLButtonElement>('[data-action]').forEach(b=>b.onclick=b.dataset.action==='scan'?scan:inspect);
document.querySelector<HTMLAnchorElement>('.skip')!.onclick=e=>{e.preventDefault();$('content').focus()};
const labels:any={collection:'Collection',home:'The printed software archive',help:'Contribute',how:'How it works',about:'Credits',game:'Star Catch',pennants:'Paper Pennants'};
library();inkExample();
let prior='',oldY=0;
function route(){
 const [key,slug]=location.hash.slice(1).split('/');
 if(key==='libraryHead')return;
 const r=find(slug);
 if(prior==='collection'&&key==='item')oldY=window.scrollY;
 const back=prior==='item'&&key==='collection'&&!slug;
 const root=key==='item'&&r?'record':(key==='pennants'||key==='run'&&r&&['trial','tested'].includes(r.status))?'play':key==='about'?'help':['home','collection','help','how','game'].includes(key)?key:'home';
 const dialog=$('zoom') as HTMLDialogElement;if(dialog.open)dialog.close();
 dispose();if(root!=='game')leaveGame();
 for(const p of document.querySelectorAll<HTMLElement>('.page'))p.hidden=p.id!==root;
 for(const a of document.querySelectorAll<HTMLAnchorElement>('.mast nav a')){
   if(a.hash==='#'+(root==='record'?'collection':root))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')
 }
 document.title=(r?.title||labels[key]||'The printed software archive')+' · Paper Programs';
 window.scrollTo(0,0);
 if(prior)$('content').focus({preventScroll:true});
 if(root==='record')record(r);
 if(root==='collection'){list(slug);if(back)window.scrollTo(0,oldY)}
 if(root==='game')showGame();
 if(root==='play')runTitle(r,key==='pennants');
 if(root==='help'){if(key==='about')about();else contribute(r)}
 prior=key||'home';
}
window.addEventListener('hashchange',route);route();
