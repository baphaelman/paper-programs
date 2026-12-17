// Original illustrations. All illustrations are separate from the source page viewer.
import {galleryArt} from './gallery-art';
const base=(bg:string,body:string)=>'<svg viewBox="0 0 340 189" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="340" height="189" fill="'+bg+'"/>'+body+'</svg>';
const stripe=(x:number,y:number,c:string,dy:number)=>Array.from({length:5},(_,k)=>'<path d="M'+x+' '+(y+k*dy)+'h360" stroke="'+c+'" stroke-width="1.5" />').join('');
const spark=(x:number,y:number,s:number,c:string)=>'<path fill="'+c+'" transform="translate('+x+' '+y+') scale('+s+')" d="M0-20L4-4L19 0L4 4L0 20L-4 4L-19 0L-4-4Z"/>';
const computer=(x:number,y:number,fg:string,sign:string,tilt:number)=>`<g transform="translate(${x} ${y}) rotate(${tilt} 44 51)" stroke="#19213d" stroke-width="2.7" stroke-linejoin="round">
<path d="M4 7l13-8h79v98L84 107H4Z" fill="#e1bc83"/><rect x="0" y="7" width="84" height="100" rx="5" fill="#fff1c8"/>
<rect x="9" y="17" width="66" height="52" rx="6" fill="#202946"/>
<rect x="14" y="21" width="56" height="43" rx="5" fill="${fg}"/><path d="M38 84h34" stroke-width="4"/>
<path d="M8 108H78V115H8Z" fill="#19213d"/><path d="M9 81h10v10H9Z" fill="${fg}" stroke-width="1.5"/>
<path d="M6 118h76l9 13H-4Z" fill="#f6e7c3"/><path d="M7 123h70M6 127h75" stroke-width="1.3"/>
<path d="${sign}" stroke="#fff9d6" fill="none" stroke-width="3.8"/></g>`;
const bars=(x:number,y:number,w:number,h:number)=>Array.from({length:17},(_,i)=>`<rect x="${x+(i%9)*w/9}" y="${y+Math.floor(i/9)*h/2}" width="${w/12}" height="${h/2-1}" fill="${['#162042','#ee512e','#ffbd3b','#166957'][i%4]}"/>`).join('');
export function artwork(id:string,kind=''){
 if(id==='floppy-dress'||id==='floppy-letters'){
  const dress=id==='floppy-dress';
  return base(dress?'#f9bc42':'#9bd5ca',`<g transform="translate(20,-8) rotate(-9 100 90)">
   <rect x="29" y="19" width="165" height="196" fill="#fff4d9" stroke="#191e35" stroke-width="3"/>
   <path fill="#c33323" d="M39 31h145v14H39z"/><path stroke="#191e35" stroke-width="4" d="M40 56h100m-100 9h124m-124 9h50m-50 9h88"/>
  </g><circle cx="218" cy="98" r="84" fill="#191b2d"/>
  ${[58,63,67,72,78].map(r=>'<circle cx="218" cy="98" r="'+r+'" stroke="#454861" fill="none"/>').join('')}
  <circle cx="218" cy="98" r="35" fill="${dress?'#e95034':'#ffb727'}"/><circle cx="218" cy="98" r="6" fill="#fff8df"/>
  <g transform="rotate(-8 100 122)" stroke="#171b30" stroke-width="3" fill="#fffbee">${dress?'<path d="M83 58L63 72 80 105 48 172H160L128 105 145 72 125 58Q104 90 83 58ZM81 105H127"/>':'<rect x="33" y="98" width="134" height="79"/><path d="M33 98L100 146 167 98M34 176L84 135M166 176L116 135" fill="none"/>'}</g>`)
 }
 const art=galleryArt(id);
 if(art)return base(...art);
 if(id==='red2blue')return base('#a9d6eb',`<circle cx="170" cy="102" r="77" fill="#bce4ee"/> ${stripe(0,76,'#689fd0',9)}
 ${computer(34,26,'#e74d26','M24 33h25v18H30m8-8l-9 8 9 8',-6)}
 ${computer(205,27,'#184dce','M22 32h31v15H29m6-6l-7 6 7 6m19-8v11',6)}
 <path d="M133 86h34V73l31 23-31 23v-14h-34Z" stroke="#182445" stroke-width="3" fill="#ffb62e"/>${spark(166,34,.6,'#fff7d4')}${spark(39,157,.45,'#234ac5')}`);
 if(id==='sound-of-pascal')return base('#ffbf32',`<g transform="rotate(-12 170 94)">${stripe(-10,68,'#8c5b23',13)}
 <circle cx="174" cy="94" r="79" fill="#192249"/>${Array.from({length:7},(_,i)=>`<circle cx="174" cy="94" r="${45+i*4.4}" stroke="#3c4985" fill="none"/>`).join('')}
 <circle cx="174" cy="94" r="33" fill="#ed522d"/><circle cx="174" cy="94" r="5" fill="#ffedc5"/>
 <path d="M158 87q16-18 32 0M158 101q16 18 32 0" stroke="#2d1a29" fill="none" stroke-width="2"/>
 <path d="M44 94V48l38-4v42M44 60l38-4M286 124V76l32 9" stroke="#152449" stroke-width="6" fill="none"/>
 <g fill="#152449"><ellipse cx="36" cy="94" rx="12" ry="8"/><ellipse cx="74" cy="86" rx="12" ry="8"/><ellipse cx="278" cy="124" rx="13" ry="8"/></g></g>
 ${spark(86,39,.78,'#fff3ce')}${spark(262,143,1.1,'#fff3ce')}${spark(247,33,.52,'#eb4528')}`);
 if(id==='switch')return base('#244ace',`<g transform="rotate(-9 170 94)" stroke="#162044" stroke-width="3">
 <rect x="52" y="23" width="169" height="103" fill="#fa603a"/><path d="M52 39h169M70 55h122M70 64h105M70 73h82" fill="none"/>
 <rect x="105" y="57" width="172" height="110" fill="#171f3e"/><rect x="99" y="50" width="172" height="110" fill="#fff1cd"/>
 <path d="M99 71h172M126 55h135M126 60h135M126 65h135M107 55h10v10h-10Z" stroke-width="2"/>
 <path d="M121 97h39l12 10h39v35h-90Z" fill="#ffbe37"/><path d="M121 107h88"/>
 <path d="M221 92l36 37-18-1 9 19-11 5-9-20-12 12Z" fill="white"/></g>
 ${spark(286,31,.83,'#ffe49a')}${spark(57,158,.85,'#fff1ce')}${spark(84,138,.43,'#fff1ce')}`);
 if(id==='masterguess'||kind==='Game')return base('#8ed1b7',`<g transform="rotate(-8 170 96)">
 <rect x="64" y="31" width="215" height="135" rx="10" fill="#152645"/>
 ${Array.from({length:15},(_,i)=>`<circle cx="${96+i%5*38}" cy="${60+Math.floor(i/5)*38}" r="13" fill="${['#ee623b','#2447bc','#ffbd36','#fff0c9','#157666'][(i*i+i*7+Math.floor(i/5))%5]}"/>`).join('')}
 <path d="M213 80l37 41-20-2 9 18-10 5-9-19-13 12Z" fill="#fff4da" stroke="#0d1832" stroke-width="4"/></g>${spark(47,33,.9,'#fffbdd')}${spark(295,158,.6,'#fffbdd')}`);
 if(kind==='Art')return base('#ffd2ad',`<g transform="translate(170 94) rotate(45)">${Array.from({length:7},(_,i)=>`<rect x="${-70+i*10}" y="${-70+i*10}" width="${140-20*i}" height="${140-20*i}" fill="${['#194fbd','#e85638','#112343','#faf2d2'][i%4]}"/>`).join('')}</g>`);
 return base(kind==='Learning'?'#eeaa3c':'#b0cfeb',`<g transform="translate(120 23) rotate(-5 44 60)">${computer(0,0,'#176955','M23 31l12 11-12 10M41 52h16',0)}</g>${bars(20,86,70,22)}${bars(250,86,70,22)}`)
}
