import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { diskURL } from '../src/tape/read.js';
process.chdir(resolve(dirname(fileURLToPath(import.meta.url)),'..'));
const file=p=>readFileSync(p,'utf8'),object=p=>JSON.parse(file(p)),b64=p=>readFileSync(p).toString('base64');
const safeJSON=d=>JSON.stringify(d).replace(/</g,'\\u003c');
const fonts=[
 ['Fraunces','@fontsource-variable/fraunces','fraunces-latin-wght-normal','100 900','normal'],
 ['Fraunces','@fontsource-variable/fraunces','fraunces-latin-wght-italic','100 900','italic'],
 ['DM Sans','@fontsource-variable/dm-sans','dm-sans-latin-wght-normal','100 1000','normal'],
 ['Barlow Condensed','@fontsource/barlow-condensed','barlow-condensed-latin-900-italic','900','italic'],
 ['Plex Mono','@fontsource/ibm-plex-mono','ibm-plex-mono-latin-500-normal','500','normal']
];
const fontCSS=fonts.map(([name,pack,face,w,style])=>'@font-face{font-family:"'+name+'";font-style:'+style+';font-weight:'+w+';font-display:swap;src:url("data:font/woff2;base64,'+b64('node_modules/'+pack+'/files/'+face+'.woff2')+'") format("woff2")}').join('\n');
const licenses=[...new Set(fonts.map(f=>f[1]))].map(p=>[p,file('node_modules/'+p+'/LICENSE')]);
const facsimiles=object('assets/strips/manifest.json');
for(const item of Object.values(facsimiles))for(const strip of item.strips){
 const path='assets/strips/'+strip.file;
 if (!/^[a-z0-9-]+[.]png$/.test(strip.file)||createHash('sha256').update(readFileSync(path)).digest('hex')!==strip.sha256)throw Error('Invalid diagram '+path);
 strip.uri='data:image/png;base64,'+b64(path)
}
facsimiles.pennants={label:'Paper Programs · 2026',caption:'Our own BASIC example, drawn as one working Softstrip.',strips:[{uri:'data:image/png;base64,'+b64('assets/pennants.png'),width:408,height:1890}]};
const siteData={
 picks:object('catalog/picks.json'),
 facsimiles,
 entries:readdirSync('catalog/editions').filter(n=>n.endsWith('.json')).sort().map(n=>object('catalog/editions/'+n)),
 track:object('music/track.json'), audio:b64('music/track.mp3'),
 files:Object.fromEntries(['switch','masterguess','red2blue'].map(id=>[id,object('archive/'+id+'.json')])),
 notices:licenses.concat([['cpu6502 and Apple2js',file('vendor/cpu6502/LICENSE')],['Mozilla PDF.js · JBIG2',file('vendor/jbig2/LICENSE')],['JPEG 2000',file('vendor/JPEG2000-LICENSE')]])
};
// Only checked program output belongs in these cards. Owner-only pages
// and full terminal captures arrive via the separate local bundle.
siteData.outputs={};
for(const [id,sample] of Object.entries(object('assets/output/manifest.json'))){
 const record=siteData.entries.find(r=>r.id===id);
 if(!record?.programHashes.includes(sample.edition)||!['screen','paper'].includes(sample.kind))throw Error('Output edition mismatch: '+id);
 const png=readFileSync('assets/output/'+id+'.png');
 if(createHash('sha256').update(png).digest('hex')!==sample.image)throw Error('Output image mismatch: '+id);
 siteData.outputs[id]={kind:sample.kind,uri:'data:image/png;base64,'+png.toString('base64')}
}
// Local builds are a separate output. The Pages build never reads a private collection.
const custom=process.argv[2]==='--local';
let target='docs/index.html';
if(custom){
 if(!process.argv[3]||!process.argv[4])throw Error('Provide a local manifest and an output path outside the repository.');
 target=resolve(process.argv[4]);if(target.startsWith(process.cwd()+'/'))throw Error('Choose an output path outside the repository.');
 // The offline Apple collection has no recordings or viewer for this public release.
 siteData.entries=siteData.entries.filter(r=>r.medium!=='flexi');
 siteData.picks=siteData.picks.filter(id=>siteData.entries.some(r=>r.id===id));
 siteData.local=object(process.argv[3]);
}
const js=(await build({entryPoints:['src/app.ts'],write:false,minify:true,format:'iife',bundle:true,platform:'browser',target:'es2020',legalComments:'none'})).outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const hash=createHash('sha256').update(js).digest('base64');
const grain='<svg xmlns="http://www.w3.org/2000/svg" width="140" height="140"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".79" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter><rect width="100%" height="100%" filter="url(#n)" opacity=".96"/></svg>';
const policy="default-src 'none'; img-src data: blob: https://archive.org https://*.archive.org https://www.brutaldeluxe.fr/projects/cassettes/apple/; font-src data:; media-src data: blob:; connect-src https://mirrors.apple2.org.za/ftp.apple.asimov.net/emulators/rom_images/apple.rom https://mirrors.apple2.org.za/ftp.apple.asimov.net/emulators/rom_images/Apple%20Disk%20II%2016%20Sector%20Interface%20Card%20ROM%20P5%20-%20341-0027.bin-with-D4-D7%20data%20bits%20swapped.bin https://mirrors.apple2.org.za/ftp.apple.asimov.net/images/masters/Apple%20DOS%203.3%20August%201980.dsk https://iiif.archive.org/image/iiif/3/ https://mirrors.apple2.org.za/ftp.apple.asimov.net/documentation/hardware/io/cauzin_softstrip/; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; object-src 'none'; "+(custom?"script-src 'unsafe-inline'; frame-src 'self' data: blob:":"script-src 'sha256-"+hash+"'; frame-src 'none'");
let html=file('src/shell.html');
const subs={CSS:file('src/style.css')+'\n'+file('src/print/exhibit.css')+'\n'+file('src/museum/gallery.css')+'\n'+file('src/museum/entrance.css')+'\n'+file('src/pascal/style.css')+'\n'+file('src/tape/style.css')+'\n'+file('src/machine/style.css')+'\n'+file('src/mac/accessory.css')+'\n'+file('src/mac/style.css')+'\n'+file('src/records/dress.css')+'\n'+file('src/records/style.css'),FONTS:fontCSS,GRAIN:'data:image/svg+xml;base64,'+Buffer.from(grain).toString('base64'),STRIP:'data:image/png;base64,'+b64('assets/star-catch.png'),MARK:'data:image/svg+xml;base64,'+b64('assets/mark.svg'),ART:file('assets/rocket.svg').replace('<svg ','<svg preserveAspectRatio="xMidYMid slice" '),POLICY:'<meta http-equiv="Content-Security-Policy" content="'+policy+'">',APP:js,DATA:safeJSON(siteData)};
for(const [key,value] of Object.entries(subs))html=html.replaceAll('@@'+key+'@@',()=>value);
if(/@@[A-Z]+@@/.test(html))throw Error('Unexpected placeholder');
if(!custom&&(/\/Users\/|\.dsk"|localhost:|file:\/\//.test(html.replaceAll(diskURL,''))||siteData.local))throw Error('Private path in page');
mkdirSync(dirname(target),{recursive:true});
writeFileSync(target,html);
if(!custom){writeFileSync('docs/.nojekyll','');writeFileSync('docs/catalog.json',JSON.stringify(siteData.entries,null,2)+'\n')}
console.log(custom?'Private edition':'Pages edition',siteData.entries.length,'records,',Math.round(html.length/1e3),'KB');
