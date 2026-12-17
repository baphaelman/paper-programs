// A magazine page may carry multiple files across several strips. Verify
// the complete printed set before releasing even the first program.
import geometry from './geometry.json';
import { readPacket } from '../sampler/index';
import { detokenize } from '../interpreter/index.js';

type Sheet = typeof geometry['magazine-28'] & {turn?:number};
type Packet = {bytes:number, sha256:string};
type Directory = {titles:string[], strips:Packet[],textFile?:{name:string,sha256:string}};
type Rendered = {image:Uint8Array | Uint8ClampedArray, width:number, height:number};
type Catalog = ReadonlyArray<{id:string, programHashes?:readonly string[]}>;
const pages:Record<string,Sheet> = geometry;
const titles = new Set(Object.values(pages).flatMap(s => s.titles));
export function availableMagazine(id:string,key?:string) {
  return key===undefined?titles.has(id):supportsPage(key)&&pages[key].titles.includes(id)
}
export function supportsPage(key:string) { return Object.prototype.hasOwnProperty.call(pages,key) }

function check(ok:unknown, reason:string):asserts ok {
  if (!ok) throw Error(reason);
}
const word = (b:Uint8Array,i:number) => b[i] + 256*b[i+1];
async function hash(data:Uint8Array) {
  const sha = await crypto.subtle.digest('SHA-256',new Uint8Array(data));
  return Array.from(new Uint8Array(sha),x=>x.toString(16).padStart(2,'0')).join('');
}

// The final physical row may have unused cells. They are outside the packet.
async function verifyStrip(raw:Uint8Array, expected:Packet, sequence:number) {
  const n = 5+word(raw,3);
  check(n===expected.bytes && n<=raw.length && n>16,'Incomplete strip.');
  const bytes = raw.subarray(0,n);
  check(bytes[0]===0 && !bytes[1] && !bytes[2] &&
        bytes[12]===sequence && !bytes[13] && !bytes[14] && !bytes[15],
        'Unexpected header or sequence.');
  let sum=0;
  for (const b of bytes.subarray(6)) sum=(sum&255)+(sum>>8)+b;
  check(!(((sum&255)+(sum>>8)+bytes[5])&255),'Strip checksum failed.');
  // Distinct optical readings can pass the same one-byte check.
  check(await hash(bytes)===expected.sha256,'Strip fingerprint mismatch.');
  return bytes;
}

export async function assembleMagazine(raw:Uint8Array[], sheet:Directory, catalog:Catalog) {
  check(raw.length===sheet.strips.length && raw.length>0 && raw.length<=127,
        'Missing or additional strip.');
  const strips = await Promise.all(raw.map((b,i) =>
    verifyStrip(b,sheet.strips[i],i+1+(i+1<raw.length?128:0))
  ));
  const first = strips[0];
  const tag = first.subarray(6,12);
  check(strips.every(b=>tag.every((ch,i)=>b[6+i]===ch)),'Inconsistent strip identifiers.');
  const names=[...sheet.titles,...(sheet.textFile?[sheet.textFile.name]:[])];
  check(first[16]===16 && first[17]===names.length && first[17]>0,
        'Unexpected platform or file count.');

  // All directory entries must fit inside strip one. The 24-bit file sizes
  // count the complete DOS files, including their two-byte length prefixes.
  let cursor=18;
  const directory=names.map((id,j)=>{
    const note=j===sheet.titles.length;
    check(cursor+7<=first.length && first[cursor]===(note?1:4) && first[cursor+1]===(note?0:2),
      note?'Expected a text companion.':'Expected an Applesoft file.');
    const size=word(first,cursor+2)+65536*first[cursor+4];
    const start=cursor+5;
    let end=start;
    while(end<first.length && first[end]!==0 && first[end]!==255) end++;
    check(end>start && end-start<=30 && end+1<first.length,'Malformed filename.');
    const name=String.fromCharCode(...first.subarray(start,end));
    check(name===id.toUpperCase().replace(/-/g,'.'),'Unexpected directory entry.');
    cursor=end+2+first[end+1];
    check(cursor<=first.length,'Truncated directory.');
    if(note)return {id,size,digest:sheet.textFile!.sha256,note:true};
    const hashes=catalog.find(item=>item.id===id)?.programHashes;
    check(hashes?.length===1,'Missing single-file edition fingerprint.');
    return {id,size,digest:hashes[0],note:false};
  });
  const fragments=strips.map((b,i)=>b.subarray(i===0?cursor:16));
  const total=fragments.reduce((sum,b)=>sum+b.length,0);
  check(total===directory.reduce((sum,f)=>sum+f.size,0),'Directory length mismatch.');
  const stream=new Uint8Array(total);
  cursor=0;
  for(const piece of fragments){stream.set(piece,cursor);cursor+=piece.length}

  cursor=0;
  const result:Record<string,Uint8Array>=Object.create(null);
  for(const {id,size,digest,note} of directory){
    const file=stream.slice(cursor,cursor+size);
    cursor+=size;
    if(note){
      check(await hash(file)===digest,'The accompanying text did not match.');
      continue; // Verify the entire set but never run or expose a text file as BASIC.
    }
    check(!Object.prototype.hasOwnProperty.call(result,id) && size>=9 && word(file,0)===size-2,
          'Duplicate or truncated program.');
    check(await hash(file)===digest,'Recovered file differs from the catalog.');
    detokenize(file); // Validate the original line links and tokens. Never execute here.
    result[id]=file;
  }
  return result;
}

/** Pass the untouched grayscale render, before any canvas resizing or recompression. */
export async function recoverMagazine(key:string,page:Rendered,catalog:Catalog) {
  check(supportsPage(key),'No reader for this magazine page.');
  const sheet=pages[key];
  const turn=sheet.turn===90;
  check(page.width===(turn?sheet.height:sheet.width) && page.height===(turn?sheet.width:sheet.height) &&
        page.image.length===page.width*page.height,'Unexpected page dimensions.');
  const packets=sheet.strips.map(g=>{
    const [left,top,right,bottom]=g.box,w=right-left;
    const plane=new Uint8Array(w*(bottom-top));
    for(let j=top;j<bottom;j++){
      if(turn){
        // This clipping was scanned sideways. Turn only the sampled region.
        for(let x=left;x<right;x++)plane[(j-top)*w+x-left]=page.image[(x+1)*page.width-1-j];
        continue;
      }
      const k=j*page.width+left;
      plane.set(page.image.subarray(k,k+w),(j-top)*w);
    }
    return readPacket(plane,g,g.aperture);
  });
  return assembleMagazine(packets,sheet,catalog);
}
