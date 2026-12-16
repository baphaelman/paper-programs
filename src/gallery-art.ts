// Original cover art, composed from flat inks and geometric shapes. The
// museum passes only a catalog identifier. No scan or program is consulted.
const navy='#172343', indigo='#244dc2', red='#ed512e', gold='#ffbe3e', ivory='#fff1cf',
 mint='#92d8b7', pine='#12634f', sky='#abd9ec', peach='#ffc798', rose='#ed8291';
const inks=[red,gold,mint,indigo,ivory];
const repeat=(n:number,draw:(i:number)=>string)=>Array.from({length:n},(_,i)=>draw(i)).join('');
const num=(v:number)=>Math.round(v*10)/10;
const point=(x:number,y:number)=>num(x)+' '+num(y);
const polar=(degrees:number,r:number,x=170,y=94)=>point(x+r*Math.cos(degrees*Math.PI/180),y+r*Math.sin(degrees*Math.PI/180));
const stroke=(color:string,w:number)=>color?` stroke="${color}" stroke-width="${w}"`:'';
const path=(d:string,fill='none',s='',w=3)=>`<path d="${d}" fill="${fill}"${stroke(s,w)}/>`;
const line=(d:string,s=navy,w=3)=>path(d,'none',s,w);
const dot=(x:number,y:number,r:number,f:string,s='',w=3)=>`<circle cx="${num(x)}" cy="${num(y)}" r="${r}" fill="${f}"${stroke(s,w)}/>`;
const box=(x:number,y:number,w:number,h:number,c:string,r=0,s='',weight=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"${stroke(s,weight)}/>`;
const group=(t:string,body:string)=>`<g transform="${t}">${body}</g>`;
const tilt=(deg:number,body:string)=>group('rotate('+deg+' 170 94)',body);
const star=(x:number,y:number,c:string,r=13)=>group(`translate(${x} ${y}) scale(${r/10})`,path('M0-10 2-2 9 0 2 2 0 10-2 2-9 0-2-2Z',c));
const glints=(c=ivory)=>star(46,49,c,14)+star(280,135,c,11)+star(65,145,c,6)+star(242,29,c,6);
const stars=()=>glints()+repeat(18,i=>dot((29+39*i)%333,(12+61*i)%178+6,i%3===0?1.9:1,ivory));
const rays=(x:number,y:number,c:string)=>repeat(16,i=>line('M'+polar(22.5*i,45,x,y)+' L'+polar(22.5*i,62,x,y),c,4));
const music=(x:number,y:number,c:string,s=1)=>group(`translate(${x} ${y}) scale(${s})`,
 path('M0 0V-44L34-51V-6H29V-36L5-31V0Z',c)+dot(-4,0,9,c)+dot(25,-6,9,c));
const paper=(body:string)=>box(106,24,144,150,navy,4)+box(99,17,144,150,ivory,4,navy)+body;
const holes=(x:number,y:number,n:number)=>repeat(n,i=>dot(x,y+12*i,2.6,navy));
const skyGrid=(y:number)=>repeat(15,i=>line(`M${102+10*i} ${y} L${-180+i*50} 190`,indigo,1.3))
 +[0,5,13,24,39,60,86].map(k=>line(`M0 ${y+k}h340`,indigo,1.3)).join('');
function pyramid(){
 const face=(x:number,y:number,xx:number,yy:number,c:string,s:string)=>{
  const side=(n:number)=>point(165+(x-165)*n/8,23+(y-23)*n/8);
  const far=(n:number)=>point(165+(xx-165)*n/8,23+(yy-23)*n/8);
  return path('M165 23 L'+side(8)+' '+far(8)+'Z',c,s,3)
   +repeat(7,i=>line('M'+side(i+1)+' L'+far(i+1)+' M165 23 L'+point(x+(i+1)*(xx-x)/8,y+(i+1)*(yy-y)/8),s,1.15))
 };
 return stars()+dot(219,84,58,gold)+repeat(5,i=>box(155,87+i*10,123,i+1,navy))
  +box(0,115,340,74,navy)+skyGrid(115)
  +face(58,130,190,166,indigo,sky)+face(190,166,269,124,'#a63834',peach)
  +line('M58 130 165 23 269 124 190 166 58 130M165 23 190 166',ivory,3)
  +star(165,23,ivory,12)+star(59,130,ivory,8)
}
function printer(){
 return glints()+tilt(-7,
  box(67,94,210,59,navy,8)+box(61,80,214,64,sky,8,navy)+box(72,90,191,12,navy,6)
  +box(91,15,154,81,ivory,2,navy)+holes(100,23,6)+holes(236,23,6)
  +line('M110 16v78 M226 16v78',peach,1.5)+dot(184,60,28,gold)
  +path('M114 76l36-35 27 30 19-17 25 22v13H114Z',indigo)
  +path('M114 82l31-14 29 4 25-8 22 17v8H114Z',pine)
  +box(62,103,212,7,navy)+box(78,116,46,16,ivory,3,navy,2)+dot(230,124,6,red,navy,2)+dot(250,124,6,gold,navy,2)
  +path('M116 128H219L191 176H88Z',ivory,navy)+repeat(3,i=>path(`M${137+16*i} 129h12l-26 45h-12Z`,inks[i]))
 )
}
function piano(){
 return tilt(-10,box(64,76,224,84,navy,8)+box(58,62,224,89,red,7,navy)
 +repeat(10,i=>box(70+i*20,84,20,57,ivory,2,navy,2))
 +[1,2,4,5,6,8,9].map(i=>box(64+i*20,84,12,34,navy,1)).join('')
 +repeat(5,i=>dot(80+12*i,74,3.6,inks[i===0?3:i]))+box(213,70,57,7,navy,3)
 +music(92,42,navy,.65)+music(156,49,indigo,.9)+music(237,48,navy,.6))
 +star(44,96,ivory,17)+star(278,152,ivory)
}
function landscape(song:boolean){
 const x=song?116:170;
 return rays(x,79,red)+dot(x,79,37,gold,red)
 +path('M0 107L36 90 71 101 147 76 180 89 222 60 340 101V189H0Z',red)
 +path('M0 118Q93 90 198 123L340 83V189H0Z',pine)
 +path('M0 135Q156 105 340 151V189H0Z',mint)
 +(song?path('M155 74L194 36 208 50V36h11v26l12 12h-17v44h-44V74Z',navy)
  +path('M179 76L194 62 209 76V120H179Z',ivory,navy)+box(189,94,10,24,red)+music(257,67,navy,.74)+music(47,86,navy,.61)
  :repeat(4,i=>line(`M${31+24*i} ${152+10*i}h${255-47*i}`,ivory,5)))
 +path('M180 119C235 137 119 151 168 189H96C68 149 242 142 180 119Z',song?gold:ivory)
}
function love(){
 const d='M170 166 89 88A42 42 0 0 1 149 28L170 48 191 28A42 42 0 0 1 251 88Z';
 return group('translate(5 7)',path(d,navy))+path(d,red,navy)+line('M98 59Q108 25 135 40',ivory,7)
 +repeat(7,i=>repeat(9-i,j=>dot(131+10*j+i*5,78+i*10,2.7,gold)))+glints()
}
function race(){
 return repeat(6,i=>line(`M0 ${46+i*18}h${48+i%3*23}`,ivory,5))
 +tilt(-9,repeat(4,j=>repeat(8,i=>box(85+i*16,22+j*16,16,16,(i+j)%2?navy:ivory)))
 +box(90,88,36,28,navy,3)+path('M69 86H122L132 99 157 100Q157 63 185 70L209 104 263 115 272 138H74Z',red,navy,4)
 +dot(176,85,17,indigo,navy)+path('M165 81H193V91H167Z',ivory,navy,2)
 +path('M81 113H192L215 124H81Z',ivory)+dot(155,117,14,ivory)+line('M263 122H288V139H256',navy,5)
 +[111,229].map(x=>dot(x,133,27,navy)+dot(x,133,16,ivory)+dot(x,133,9,indigo)).join(''))
}
function algebra(add:boolean){
 if(add)return tilt(-8,repeat(3,i=>group('translate('+(49+90*i)+' '+(i===1?78:25)+')',
  box(4,7,72,73,navy,6)+box(0,0,72,73,inks[(i+2)%5],6,navy)
   +line(i===1?'M14 36H58M36 14V58':i?'M15 26H58M15 46H58':'M15 18H56L15 55',navy,9))))+glints();
 return dot(168,130,8,red)+path('M169 71L121 161H217Z',red,navy)
  +line('M39 162H301',navy,4)+box(51,69,237,10,navy,3)
  +box(78,21,47,47,ivory,4,navy)+line('M89 33L114 57M89 57L114 33',indigo,6)
  +dot(219,49,19,indigo,navy)+dot(258,49,19,mint,navy)+line('M155 113h28m-28 13h28',ivory,5)
  +star(153,34,ivory)+star(274,116,ivory,14)
}
function quilt(){
 const slice=path('M170 94L138 13 202 13Z',red,navy)+path('M170 94L151 45 170 29 189 45Z',gold,navy)
 +path('M138 13L186 57 169 65 155 53Z',ivory,navy,2)+dot(185,28,6,mint,navy,2);
 return repeat(8,i=>tilt(45*i,slice))+dot(170,94,31,indigo,navy)+repeat(8,i=>tilt(i*45,path('M170 94l-8-12 8-16 8 16Z',mint,navy,2)))+dot(170,94,8,red)+glints()
}
function bubbles(){
 return tilt(-7,repeat(6,i=>repeat(4,j=>dot(74+38*i,40+36*j,15,
  inks[(j+(i<3?(i+j*2)%4:0))%4],navy,2)))+path('M125 34H177V21L207 47 177 71V59H125Z',ivory,navy))
 +star(43,79,gold)+star(297,135,red)
}

// Small differences in the repeated shapes are visible even at list size.
function graphPaper(c=ivory){
 return line(repeat(16,i=>`M${12+22*i} 0v189`)+repeat(9,i=>`M0 ${7+22*i}h340`),c,1.5)
}
function hunt(monster=false){
 const eyes=(x:number,y:number)=>[0,22].map(dx=>dot(x+dx,y,9,ivory,navy,2)+dot(x+dx+2,y,4,navy)).join('');
 if(monster)return dot(93,68,42,gold)+path('M0 145Q52 102 119 119Q180 60 253 120Q301 131 340 107V189H0Z',pine)
 +path('M101 132Q112 101 125 74Q140 40 154 54L180 68 Q214 31 226 106L245 134Z',mint,navy)
 +eyes(158,82)+line('M150 104Q171 124 198 101',navy,5)
 +repeat(4,i=>line(`M${45+i%2*40} ${132+13*i}h${250-i*31}`,sky,5))
 +line('M260 137Q258 92 274 58M67 153L53 89',pine,6)+line('M265 86L271 59M54 94L50 68',navy,11);
 const blobs=group('translate(51 44)',path('M0 45V27L8 13 19 16 27 0 38 17 47 13 58 24V45Z',pine,navy)+eyes(17,30))
 +path('M203 131Q211 79 230 96Q260 68 272 131Z',red,navy)+eyes(225,114);
 return graphPaper()+blobs
 +tilt(-12,line('M164 90L222 150',navy,21)+line('M163 90L221 148',gold,12)+dot(139,67,52,sky,navy,7)
 +path('M104 95Q111 47 124 65Q137 28 154 57Q175 45 179 93Q140 133 104 95',gold,navy)+eyes(128,81)
 +line('M106 58Q113 36 137 32',ivory,6))
}
function abacus(){
 return tilt(-6,box(58,22,224,144,navy,8)+box(65,29,210,130,peach,4)
  +repeat(4,j=>line(`M62 ${48+31*j}h215`,navy,4)+repeat(8,i=>box(72+i*18+(i>=7-j*2?54:0),35+j*31,17,26,inks[j],7,navy,2))))+glints()
}
function timer(){
 return stars()+tilt(10,
 path('M113 30H227Q216 77 178 94Q216 106 227 159H113Q124 106 162 94Q124 77 113 30Z',sky,ivory)
 +path('M132 57H208Q187 89 170 89Q150 85 132 57Z',gold)+path('M119 158L170 124 221 158Z',gold)
 +line('M170 87V132',gold,3)
 +box(94,18,152,16,red,6,navy)+box(94,154,152,16,red,6,navy)
 +line('M113 37L111 152M227 37V152',ivory,6))
}
function maze(){
 return tilt(-5,box(73,20,196,151,navy,7)+box(68,13,196,151,ivory,7,navy)
 +line('M84 31h70m22 0h71v116H84V31M99 31v48h30V47h23M99 92v37h18M145 146v-31h-30V97h38V51h58V31M166 53v76H190V83h23v46h17V69H190V48M131 114v16M247 48h-17V32',indigo,7)
 +line('M166 4v33h-30v21M170 38h8v32h25',red,5)+dot(203,70,7,red))+glints()
}
function robot(){
 return tilt(-5,line('M170 48V24M85 91H64V121M255 91H275V121',navy,9)+dot(170,21,11,red,navy)
 +box(86,45,177,121,navy,13)+box(82,41,176,118,indigo,13,navy)
 +box(98,54,144,64,navy,13)
 +[134,205].map(x=>dot(x,85,24,ivory)+dot(x,85,12,red)+dot(x-4,81,4,ivory)).join('')
 +box(120,130,98,15,gold,3,navy)+repeat(7,i=>line(`M${134+i*12} 130v15`,navy,2)))+glints()
}
function calendar(){
 return tilt(-8,box(92,28,169,147,navy,4)+box(85,21,169,147,ivory,4,navy)
 +box(85,21,169,38,red,4,navy)+[117,221].map(x=>box(x,11,9,26,gold,4,navy)).join('')
 +repeat(28,i=>box(98+i%7*21,72+Math.floor(i/7)*22,15,14,i%7===0?red:sky,1))
 +dot(170,101,17,'none',red,5))+glints(gold)
}
function disk(m:number){
 return tilt(m%2?-9:7,box(102,22,144,151,navy,7)+path('M97 16H221L241 36V166H97Z',inks[m],navy)
 +box(112,15,94,46,navy,2)+box(123,16,77,42,ivory,2,navy,2)+box(173,21,17,32,navy)
 +box(115,86,109,80,ivory,2,navy,2)+box(116,86,107,15,m===3?gold:red)+line('M126 118h89M126 133H215M126 148h61',navy,2)
 +(m===1?path('M158 91V70H184V91H205V117H184V138H158V117H137V91Z',red,navy):''))+glints()
}
function TV(){
 return tilt(4,line('M118 12L167 51 209 12',navy,5)+box(73,46,214,126,navy,17)+box(64,38,214,126,red,17,navy)
 +box(77,51,147,99,navy,18)+repeat(6,i=>box(86+i*22,61,19,62,[ivory,gold,mint,pine,red,indigo][i],2))
 +line('M90 135h77',ivory,6)+[75,110].map(y=>dot(249,y,13,gold,navy)+line(`M244 ${y+6}l10-12`,navy,3)).join(''))+glints()
}
function mask(){
 const eye=(x:number)=>group('translate('+x+' 92)',path('M-48 0Q0-65 48 0Q0 65-48 0Z',ivory,navy)
 +dot(0,0,25,gold)+dot(7,0,17,navy)+dot(14,-9,6,ivory));
 return tilt(-4,path('M32 45L151 57 170 75 190 57 308 45 279 120 223 145 170 113 118 145 61 120Z',navy)
 +eye(111)+eye(228))+star(172,32,ivory,14)+star(83,151,gold)
}
function patterned(id:string):[string,string]|null {
 const circle=(n:number,step:number,color:string)=>repeat(n,i=>line('M'+polar(360*i/n,77)+'L'+polar((i*step)%360,77),i%2?color:ivory,1.8));
 switch(id){
  case 'circle':return [indigo,dot(170,94,79,navy,ivory,3)+circle(60,18,gold)+glints()];
  case 'snowflake':return [navy,stars()+repeat(6,i=>tilt(i*60,line('M170 12V94 M151 28L170 45 189 28M146 52L170 72 194 52',sky,5)+dot(170,14,6,ivory)))+dot(170,94,17,indigo,ivory)];
  case 'vortex':return [navy,repeat(19,i=>tilt(13*i,box(79+i*4,3+i*4,182-i*8,182-i*8,inks[i%4],0,navy,3)))];
  case 'big-zeez':return [gold,repeat(15,i=>tilt(i*5-30,line(`M${91+i*4} ${24+i*4}h${157-i*8}l${-157+i*8} ${139-i*8}h${157-i*8}`,[indigo,red,navy,ivory][i%4],5)))];
  case 'albers':return [peach,repeat(9,i=>box(65+i*12,0+i*14,210-i*24,195-i*20,[red,gold,pine,navy,mint,sky,indigo,ivory,red][i]))];
  case 'triangle':return [indigo,repeat(16,i=>tilt(i*11,path(`M170 ${8+5*i}L${70+i*6} ${165-i*4}H${270-i*6}Z`,[navy,ivory,red,gold][i%4])))];
  case 'rotating-fan':return [navy,repeat(40,i=>tilt(i*9,path('M170 94L68-12H103Z',inks[Math.floor(i/2)%5])))+dot(170,94,19,red,navy)];
  case 'polar-hex-sign':return [pine,dot(170,94,84,gold,ivory,4)+repeat(6,i=>tilt(i*60,path('M170 94Q114 61 170 18Q226 61 170 94',red,navy)+path('M170 94L152 60 170 34 188 60Z',ivory)))+dot(170,94,19,navy)+glints()];
  case 'polar-coords':return [sky,repeat(4,i=>tilt(i*90,path('M170 94C79-2 265-6 170 94',inks[i],navy,4)+line('M170 92V53',navy,3)))+dot(170,94,12,ivory,navy)+glints()];
  case 'moire':return [gold,repeat(2,i=>repeat(12,j=>dot(139+i*62,94,5+j*9,'none',i?pine:navy,4)))];
  case 'slinky':return [peach,tilt(-17,repeat(23,i=>group('translate('+point(66+i*9,91-Math.sin(i*.22)*30)+')',`<ellipse rx="29" ry="53" fill="none" stroke="${i%5===0?red:indigo}" stroke-width="3"/>`)))];
  case 'surface-plane':return [navy,skyGrid(119)+path('M96 17L239 58V172L96 122Z',red)+repeat(14,i=>line(`M0 ${142+i*4}Q75 ${199-i*8} 129 ${88+i*4}T235 ${77+i*6}T340 ${88+i*4}`,sky,2.1))];
  case 'compuglory':return [ivory,tilt(-8,repeat(7,i=>box(-25,3+i*30,411,16,red))+box(-20,-14,187,128,indigo)+repeat(12,i=>star(46+i%4*32,24+Math.floor(i/4)*33,ivory,12)))];
  case 'golden-days':return [ivory,graphPaper(sky)+[red,indigo,pine].map((s,i)=>line('M-10 90 '+repeat(62,j=>'L'+point(j*6,94+Math.sin(j*(.16+.05*i)+i)*65)),s,6)).join('')];
 }
 return null
}

// Each print is a background ink and the plates laid over it.
export function galleryArt(id:string):[string,string]|null {
 switch(id){
  case 'pyramid':return [navy,pyramid()];
  case 'poster-printer':return [indigo,printer()];
  case 'music-composer':return [gold,piano()];
  case 'home-on-range':return [sky,landscape(true)];
  case 'love':return [rose,love()];
  case 'grand-prix':return [mint,race()];
  case 'algebra':return [gold,algebra(false)];
  case 'addition':return [red,algebra(true)];
  case 'kaleidoscope':return [navy,quilt()];
  case 'bubble-sort':return [sky,bubbles()];
  case 'sunrise':return [peach,landscape(false)];
  case 'mugwump':return [mint,hunt()];
  case 'the-monster-in-the-marsh':return [indigo,hunt(true)];
  case 'amazing':return [gold,maze()];
  case 'black-mask':return [red,mask()];
  case 'robot-minefield':return [gold,robot()];
  case 'hour-glass':return [navy,timer()];
  case 'perpetual-calendar':return [pine,calendar()];
  case 'tv-plot':return [sky,TV()];
  case 'electric-abacus':return [mint,abacus()];
  case 'disk-doctor':return [sky,disk(1)];
  case 'cider-zap':return [gold,disk(3)];
  case 'heading':return [peach,disk(2)];
  case 'demo':return [indigo,disk(0)];
 }
 return patterned(id)??extras(id)??finalPlates(id);
}

function orbit(n:number){
 const x=[109,154,198,146,223][n];
 const planet=dot(x,98,48,inks[n],ivory,2)+dot(x-10,76,11,navy)+dot(x+14,106,15,navy)+dot(x-26,110,5,navy)
 +group(`rotate(-19 ${x} 98)`,path(`M${x-47} 90a79 17 0 1 0 94 0`,'none',peach,5));
 const comet=tilt(-22,path('M123 49L365 75 226 90 359 106 125 141Z',n===1?mint:red)+dot(123,95,46,gold)
 +path('M123 73L299 94 123 117Z',ivory)+dot(123,95,22,ivory));
 return stars()+(n<2?comet:n===2?planet+path('M92 49L102 69 127 70 109 87 114 112 92 99 70 112 75 87 57 70 81 69Z',gold,red)
 :n===3?planet+dot(244,39,15,gold):planet+dot(92,53,27,red)+dot(54,110,10,sky))
}
function chart(n:number){
 const c=[mint,gold,peach,sky][n];
 return tilt(-6,paper(line('M116 42h88M116 53h56M116 144h110',navy)
 +repeat(5,i=>box(117+i*22,135-(22+(13*i+11*n)%59),17,22+(13*i+11*n)%59,inks[(n+i)%4],0,navy,2))))
 +dot(253,125,39,c,navy)+dot(253,125,31,'none',navy,2)
 +line(['M253 107v36M235 125h36','M237 125h32','M242 138l22-26','M239 125l11 10 17-23'][n],navy,5)
 +star(58,79,ivory,16)
}
function typewriter(n:number){
 return glints()+tilt([-7,6,-5,8][n],
  box(105,17,130,86,ivory,3,navy)
  +repeat(5,i=>box(118,31+i*10,97-(i*29+n*36)%53,4,inks[(n+i)%4]))
  +path('M85 83H255L276 162H64Z',navy,navy)
  +box(68,78,204,16,inks[n],6,navy)
  +repeat(30,i=>box(83+i%10*18+(Math.floor(i/10)-1)*4,99+Math.floor(i/10)*15,14,11,(i+n*9)%13===0?red:ivory,2))
  +box(117,145,106,10,inks[n],3))
}
function phone(n:number){
 return glints()+tilt(n?4:-7,line('M98 89c-94 69 20 88 35 60',navy,5)
 +path('M119 67V48h20V70H201V48H220V67L244 145V162H95V145Z',n?red:indigo,navy)
 +dot(170,111,41,ivory,navy)+dot(170,111,19,gold,navy)
 +repeat(10,i=>dot(170+30*Math.sin(i*.61),111+30*Math.cos(i*.61),6,navy))
 +path('M66 54C80 3 259 3 274 54L277 73 232 86 222 59Q170 42 118 59L108 86 63 73Z',navy)
 +line('M89 43Q153 9 239 37',ivory,4))
}
function tiles(n:number){
 return glints()+tilt(n%2===0?7:-8,
  box(100,22,152,152,navy,6)
  +repeat(16,i=>{
   const x=91+38*(i%4), y=16+38*Math.floor(i/4);
   const tile=box(x,y,38,38,inks[(i*3+(i%3)*n+n)%5],5,navy);
   const mark=(i+n)%5;
   return tile+(mark===0?star(x+19,y+19,navy):mark===1?box(x+11,y+11,16,16,navy):mark===2?dot(x+19,y+19,9,navy):'')
  })+(n===2?line('M110 36L224 149',red,9):''))
}
function ball(n:number){
 return tilt(n?-30:29,dot(169,92,78,ivory,navy)
 +repeat(2,k=>tilt(180*k,line('M124 32Q193 92 124 153',red,4)
 +repeat(9,i=>line('M'+point(121+26*Math.sin(i*Math.PI/8),43+13*i)+'l15 -4',red,3))))
 +star(51,114,gold,17)+star(273,77,gold,11))
}
function math(n:number){
 const symbols=['M-20 0h40M0-20v40','M-19-19l38 38M-19 19l38-38','M-20 0h40','M-18-9h36M-18 9h36'];
 return glints()+tilt(n===1?8:-8,repeat(3,i=>group(`translate(${89+i*81} ${i===1?72:111}) rotate(${(i-1)*13})`,
 box(-35,-39,78,95,navy,5)+box(-40,-45,78,95,inks[(i+n)%5],5,navy)
 +line(symbols[(i+n)%4],navy,8))))
}
function sound(n:number){
 return glints()+tilt(n*5-9,
  box(70,29,200,137,navy,8)+box(65,23,200,137,inks[n],8,navy)
  +dot(139,93,53,navy)+repeat(3,i=>dot(139,93,22+i*10,'none',sky,2))+dot(139,93,14,ivory)
  +line('M215 51v83M238 51v83',navy,5)+box(205,64+n*10,19,14,ivory,3,navy)+box(228,106-n*11,19,14,ivory,3,navy)
  +music(54,76,ivory,.75)+music(268,134,ivory,.78))
}
function animal(n:number){
 const wool=repeat(12,i=>dot(168+62*Math.sin(i*.524),109+37*Math.cos(i*.524),23,ivory));
 const body=dot(165,107,53,ivory)+wool+line('M128 151v20M194 153v18',navy,11);
 const ear=dot(108,60,24,navy)+dot(222,60,24,navy);
 const face=dot(166,100,58,n===1?peach:navy,navy);
 return glints()+tilt(-6,(n===0?body:ear)+face+dot(144,88,13,ivory)+dot(188,88,13,ivory)
 +dot(148,88,5,navy)+dot(192,88,5,navy)+dot(166,122,14,n===1?red:peach)
 +(n===2?line('M120 114L47 98M120 127L45 135M211 114L278 98M211 127L276 135',navy):''))
}
function extras(id:string):[string,string]|null {
 switch(id){
  case 'comet-halley':return [navy,orbit(0)];
  case 'comet-quiz':return [indigo,orbit(1)];
  case 'starwatch':return [navy,orbit(2)];
  case 'lunatic':return [indigo,orbit(3)];
  case 'orrery':return [navy,orbit(4)];
  case 'cash-budget':return [indigo,chart(0)];
  case 'loan-reduction':return [mint,chart(1)];
  case 'bar-graph':return [gold,chart(2)];
  case 'car-cost':return [red,chart(3)];
  case 'digital-diamond':return [indigo,ball(0)];
  case 'softball-stats':return [pine,ball(1)];
  case 'tiny-typer':return [gold,typewriter(0)];
  case 'typing-trainer':return [rose,typewriter(1)];
  case 'typeright':return [indigo,typewriter(2)];
  case 'one-liners':return [mint,typewriter(3)];
  case 'organ-apple':return [pine,sound(0)];
  case 'beep-customizer':return [red,sound(1)];
  case 'happy-birthday':return [indigo,sound(2)];
  case 'telephone-suite':return [sky,phone(0)];
  case 'telephones':return [gold,phone(1)];
  case 'dino-math':return [pine,math(0)];
  case 'flash-math':return [red,math(1)];
  case 'speed-drills':return [indigo,math(2)];
  case 'add-in-out':return [mint,math(3)];
  case 'concentration':return [pine,glints()+repeat(3,i=>tilt((i-1)*27,box(123,46,104,115,navy,5)+box(119,41,104,115,ivory,5,navy)
   +box(129,51,84,95,inks[i],3)+star(171,98,navy,32)))];
  case 'scramble':return [peach,tiles(1)];
  case 'word-search':return [mint,tiles(2)];
  case 'jumble':return [indigo,tiles(3)];
  case 'codes-master':return [sky,glints()+tilt(-10,box(79,52,187,96,navy,8)+box(74,45,187,96,indigo,8,navy)
   +repeat(5,i=>box(91+32*i,61,25,62,ivory,4,navy,2)+dot(103+i*32,92,9,inks[i%4],navy,2))
   +line('M45 92h30m-12-12 12 12-12 12M289 92h-26m12-12-12 12 12 12',navy,5))];
  case 'stack-attack':return [red,glints()+repeat(4,i=>group('translate(0 '+(99-31*i)+')',path('M69 41L172 15 271 41 167 69Z',inks[i],navy)+repeat(3,j=>dot(122+j*41,41,8,j===i%3?navy:ivory,navy,2))))];
  case 'jumping-fallout':return [gold,tiles(6)];
  case 'sheep-station':return [mint,animal(0)];
  case 'bongo-bash':return [red,animal(1)];
  case 'mouse-busters':return [sky,animal(2)];
  case 'r-for-red':return [navy,glints()+tilt(-7,repeat(4,i=>box(87+i%2*87,11+Math.floor(i/2)*87,79,79,inks[i],14)))];
  case 'ladybug':return [mint,tilt(-27,dot(170,60,46,navy)+dot(170,108,64,red,navy)+line('M170 44v127',navy,6)+repeat(6,i=>dot(139+i%2*62,78+28*Math.floor(i/2),10,navy)))+glints()];
  case 'marble-mania':return [pine,repeat(5,i=>repeat(i+1,j=>dot(170-17*i+34*j,27+i*33,16,inks[(i+j)%5],navy)+dot(165-17*i+34*j,22+i*33,4,ivory)))+glints()];
  case 'fastermind':return [indigo,glints()+tilt(-9,box(80,77,180,78,gold,6,navy)+line('M121 78V63A49 44 0 0 1 219 63V78',navy,16)+repeat(4,i=>box(95+i*39,89,33,55,navy,4)+dot(112+i*39,117,10,inks[i])))];
  case 'i-ching':return [peach,dot(170,94,83,navy)+repeat(6,i=>box(118,34+i*22,104,12,ivory)+([0,2,5].includes(i)?box(163,34+i*22,14,12,navy):''))+glints(red)];
  case 'tower-puzzle':return [sky,line('M50 155h240M94 155V42M170 155V42M246 155V42',navy,8)+repeat(6,i=>box(18+12*i,135-i*22,152-i*24,18,inks[i%4],7,navy))+box(209,127,75,24,indigo,6,navy)+glints()];
  case 'temperature':return [sky,rays(120,77,gold)+dot(120,77,35,red)+tilt(16,box(188,18,39,125,ivory,20,navy)+dot(207,139,30,ivory,navy)+dot(207,139,21,red)+box(201,59,12,81,red,6)+repeat(5,i=>line(`M226 ${34+i*16}h16`,navy)))];
  case 'paint-brush':return [peach,tilt(-29,repeat(4,i=>box(-30,33+i*29,210,29,inks[i]))+box(139,30,82,119,navy,9)+box(139,30,53,112,ivory,4,navy)+box(221,74,73,32,red,13,navy)+dot(277,90,6,navy))+glints()];
 }
 return null
}

function finalPlates(id:string):[string,string]|null{
 switch(id){
  case 'ant-race':return [gold,
   repeat(2,i=>line(`M0 ${72+i*59}h90`,ivory,4))+repeat(10,i=>box(282+i%2*17,49+Math.floor(i/2)*25,17,25,(i+Math.floor(i/2))%2?navy:ivory))
   +line('M171 109L129 156 92 139M168 106L199 151 246 128 M176 107L210 135 231 156M217 63L200 29 181 24M225 58L234 20 259 23',navy,8)
   +dot(120,91,36,navy)+dot(171,102,22,navy)+dot(220,84,36,red,navy)+dot(231,78,16,ivory)+dot(239,78,8,navy)];
  case 'apple-badminton':return [pine,glints()+tilt(37,dot(175,65,49,ivory,navy)+line(repeat(7,i=>`M${143+i*11} 33v65M143 ${33+11*i}h65`),indigo,1.6)
   +line('M175 114v60',navy,8)+line('M175 138v36',red,14))
   +tilt(-20,path('M70 47H127L113 83H84Z',ivory,navy)+dot(98,85,14,gold,navy))];
  case 'castle-game':return [sky,dot(224,82,64,gold)+path('M78 155V65H120V103H145V51H195V103H220V65H262V155Z',ivory,navy)
   +[0,1,2].map(i=>group(`translate(${99+i*71} ${i===1?51:65})`,path('M-29 0L0-36 29 0Z',red,navy)+box(-6,14,12,24,navy,5))).join('')
   +path('M152 155V132a18 18 0 0 1 36 0v23Z',indigo,navy)+line('M30 156h280',pine,7)];
  case 'ecto-blaster':return [indigo,stars()+tilt(8,path('M98 159L102 84A65 65 0 0 1 232 84Q230 112 276 138L229 152 205 136 181 158 157 135 135 158 120 143Z',ivory,navy)
   +dot(152,75,12,navy)+dot(198,75,12,navy)+dot(174,103,9,red))];
  case 'hammurabi':return [peach,dot(170,91,63,red)+path('M35 130L248 97 340 116V189H0V130Z',pine)
   +repeat(3,i=>group(`translate(${105+i*65} ${[47,17,52][i]}) rotate(${i*12-12})`,line('M0 20v142',navy,4)+repeat(4,j=>path(`M0 ${40+j*22}l-23-12v-20l23 17 23-17v20Z`,gold,navy,2))))];
  case 'kentucky-derby':return [gold,glints()+tilt(-8,path('M88 160L124 100 156 47 205 21 186 48 217 82 242 114 207 135 165 102 171 160Z',red,navy,5)
   +path('M139 127L74 137 113 98 68 102 109 65 87 62 151 33 179 23 160 47Z',navy)+dot(179,69,6,navy)+dot(225,114,4,navy)+line('M196 118L226 99M208 109L140 62',ivory,6))];
  case 'm-battleship':return [sky,glints()+line('M179 99V28',navy,5)+path('M181 28h66l-17 15 17 15h-66Z',red)
   +box(103,67,63,60,ivory,1,navy)+box(91,60,82,12,navy)
   +path('M54 101H203L223 88H283L248 152H91Z',indigo,navy)+repeat(5,i=>dot(110+i*28,122,6,ivory))
   +repeat(7,i=>dot(17+51*i,178,37,pine,ivory))];
  case 'mailing-list':return [mint,glints()+tilt(-9,box(75,41,205,122,navy,8)+box(69,35,205,122,ivory,8,navy)
   +path('M69 35L173 111 274 35',gold,navy)+line('M69 155L144 93M274 155L199 93',navy)+dot(170,102,15,red,navy))];
  case 'menumaker':return [sky,tilt(-4,paper(repeat(4,i=>box(114,33+i*33,19,19,inks[i],2,navy)+line(`M142 ${42+i*33}h79`,navy,4))))+glints()];
  case 'scroll-demo':return [peach,tilt(5,paper(repeat(9,i=>box(115,32+i*14,60+i%3*24,7,i%2?sky:indigo))))
   +path('M215 113V69H201L233 27 265 69H248V113Z',red,navy)+glints()];
  case 'spinner-demo1':return [indigo,box(53,42,234,105,navy,17)
   +repeat(10,i=>dot(71+22*i,61,6,inks[i%4])+dot(71+22*i,129,6,inks[(11-i)%4]))
   +line('M100 94h141M219 76l22 18-22 18',ivory,8)+glints()];
  case 'tornado':return [sky,glints()+repeat(9,i=>box(Math.round(49+15*i+15*Math.sin(i)),18+17*i,238-26*i,16,i%2?indigo:navy,9))];
 }
 return null
}
