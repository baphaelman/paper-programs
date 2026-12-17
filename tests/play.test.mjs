import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {build} from 'esbuild';
const read=file=>JSON.parse(readFileSync(file,'utf8'));
const records=readdirSync('catalog/editions').map(file=>read('catalog/editions/'+file));
const program=await build({entryPoints:['src/museum/capabilities.ts','src/lessons/index.ts'],
 outdir:'ignored',platform:'node',format:'esm',bundle:true,write:false});
const load=code=>import('data:text/javascript;base64,'+Buffer.from(code.contents).toString('base64'));
const {readable,supports}=await load(program.outputFiles[0]);
const {recoverLesson}=await load(program.outputFiles[1]);
test('An optical grid cannot enable an untested browser player',()=>{
 assert(readable(records.find(r=>r.id==='grand-prix')));
 assert(readable(records.find(r=>r.id==='algebra')));
 assert(readable(records.find(r=>r.id==='kaleidoscope')));
 assert(!readable({id:'mugwump'}));
 assert(!readable({id:'constructor',player:'text'}));
 for(const r of records){
  if(!supports(r))continue;
  assert(r.hint&&r.trial&&r.programHashes.length);
  if(r.medium==='cassette'){
   assert(!readable(r));assert(read('catalog/tapes.json')[r.id]&&r.diskMatch);
   continue
  }
  const key=read('catalog/locations.json').records[r.id][0].key;
  if(!readable(r))assert(!key.startsWith('sampler-'),r.id);
  else assert.match(key,/^(sampler|magazine|basic)-\d+$/);
 }
});
test('Internet Archive image calibrations point to the correct edition and full source',()=>{
 const refs=read('catalog/locations.json').records;
 for(const [id,g] of Object.entries(read('src/sampler/basic.json'))){
  const record=records.find(r=>r.id===id);
  assert(readable(record));
  assert.equal(refs[id][0].key,'basic-'+g.page);
  assert.equal(g.file,record.programHashes[0]);
  assert.equal(new URL(g.url).origin,'https://iiif.archive.org');
  assert(g.url.includes('_'+String(g.page-1).padStart(4,'0')+'.jp2/'));
  assert.equal(g.points.length,Math.ceil((g.rows-1)/g.step)+1)
 }
 const oct=read('src/pascal/iiif.json'),saved=read('src/pascal/geometry.json');
 assert.equal(new URL(oct.url).origin,'https://iiif.archive.org');
 assert.equal(oct.fileHash,saved.fileHash);
 assert.notEqual(oct.sha256,saved.sha256);
 assert.deepEqual(oct.strips.map(g=>g.sha256),saved.strips.map(g=>g.sha256))
});
test('A lesson needs all strips and the fingerprints of both original files',async()=>{
 const locations=read('catalog/locations.json').records,pages=read('catalog/sampler-pages.json');
 for(const [id,g] of Object.entries(read('src/lessons/geometry.json'))){
  const entry=records.find(r=>r.id===id);
  assert.deepEqual([...entry.programHashes].sort(),Object.values(g.files).sort());
  assert.equal(locations[id][0].key,'sampler-'+g.page);
  assert.equal(g.packets.length,locations[id][0].boxes.length);
  assert.deepEqual([g.offset,g.size,g.jpeg],[pages[g.page].offset,pages[g.page].length,pages[g.page].sha256]);
  for(const grid of g.packets){
   assert.equal(grid.shift.length,grid.cells);
   assert.match(grid.sha,/^[a-f0-9]{64}$/);
   assert.equal(grid.points.length,Math.ceil((grid.rows-1)/grid.step)+1);
  }
  await assert.rejects(recoverLesson(new Blob(),id,entry.programHashes.slice(0,1)),/list differs/);
  await assert.rejects(recoverLesson(new Blob(),id,entry.programHashes),/original Apple Sampler/);
 }
});
