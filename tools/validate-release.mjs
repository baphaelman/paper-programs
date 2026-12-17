import { readFileSync, existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { auditCatalog } from './check-catalog.mjs'
const hash = b => createHash('sha256').update(b).digest('hex')
const source=readFileSync('docs/index.html','utf8')
const out=auditCatalog()
assert.deepEqual(out.errors,[])
const embedded=JSON.parse(source.split('id="data">')[1].split('</script>')[0])
assert(!('local' in embedded))
const outputs=JSON.parse(readFileSync('assets/output/manifest.json','utf8'));
assert.deepEqual(Object.keys(embedded.outputs),Object.keys(outputs));
for(const [id,card] of Object.entries(embedded.outputs)){
  const info=outputs[id];
  assert.equal(card.kind,info.kind);
  assert.equal(card.uri,'data:image/png;base64,'+readFileSync('assets/output/'+id+'.png').toString('base64'));
  assert.equal(hash(Buffer.from(card.uri.split(',')[1],'base64')),info.image);
  assert(embedded.entries.find(r=>r.id===id).programHashes.includes(info.edition))
}

assert.deepEqual(embedded.picks,JSON.parse(readFileSync('catalog/picks.json','utf8')))
assert(!source.includes('paperprograms-curator-'))
assert.equal(embedded.entries.length,out.count)
assert.deepEqual(embedded.entries,JSON.parse(readFileSync('docs/catalog.json','utf8')))
assert.equal(Object.keys(embedded.files).length,out.archived)
for(const record of embedded.entries)assert(existsSync('catalog/editions/'+record.id+'.json'))
for(const [k,v] of Object.entries(embedded.files)){
  assert.equal(embedded.entries.find(r=>r.id===k)?.status,'archive')
  assert.equal(hash(Buffer.from(v.data,'base64')),v.sha256)
}
assert.equal(hash(Buffer.from(embedded.audio,'base64')),hash(readFileSync('music/track.mp3')))
assert.equal(hash(readFileSync('archive/Switch.ras')),'3bcda6182cdf5cd8acda3e0372e25ca8f25840faadaaa7fb53d45a7afb09cef4')
// The cassette reader refers to exactly one external disk by URL. No
// disk image or cassette recording may enter the public bundle.
const disk='https://mirrors.apple2.org.za/ftp.apple.asimov.net/images/masters/Apple%20DOS%203.3%20August%201980.dsk'
assert(!/data:image\/(?:jpeg|webp)|\.dsk["']|\/Users\/|\.codex\/|session-0[1-9]|@@[A-Z]+@@/.test(source.replaceAll(disk,'')))
assert(!('tapes' in embedded))
const js=source.split('<script>')[1].split('</script>')[0]
const cspHash=createHash('sha256').update(js).digest('base64')
assert(source.includes("script-src 'sha256-"+cspHash+"'"))
assert(!source.includes("script-src 'unsafe-inline'"))
console.log('Public assets, source hashes, catalog and script policy verified.')
