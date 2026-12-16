import test from 'node:test';
import assert from 'node:assert/strict';
import {runBasic,detokenize} from './index.js';
import {pennantExample} from './example.js';

function read(bytes, keys = '') {
  return new Promise((resolve, reject) => {
    const wait = setTimeout(() => {
      task.stop();
      reject(new Error('Input timeout'));
    }, 5000);
    const task = runBasic(bytes, {
      delayScale: 0,
      onScreen(text,mode){
        if(mode === 'running') return;
        clearTimeout(wait);
        task.stop();
        resolve({text, mode});
      },
      onError(message){clearTimeout(wait);reject(new Error(message));}
    });
    if(keys) task.send(keys);
  });
}

test('The original sample accepts a corrected word and waits for one key', async()=>{
  const bytes = pennantExample();
  assert.match(detokenize(bytes), /^10 HOME /);
  const {text, mode} = await read(bytes, 'ZIO\bP\r');
  assert.equal(mode, 'key');
  for (const c of 'ZIP') assert.ok(text.includes('> '+c+' <'));
  const lines = text.split('\n');
  assert.equal(lines.length,24);
  assert.ok(lines.every(l => l.length === 40));
});

test('A new run returns to editable input without modifying the source', async()=>{
  const bytes = pennantExample(), copy = bytes.slice();
  const {text,mode} = await read(bytes, 'LETTERS\r ');
  assert.equal(mode,'line');
  assert.ok(text.includes('ONE WORD'));
  assert.deepEqual(bytes,copy);
});

test('Files with bad lengths, broken pointers or unknown tokens are rejected', async()=>{
  const b = pennantExample();
  await assert.rejects(read(b.slice(0,-1)),/length mismatch/);
  b[2] ^= 4;
  await assert.rejects(read(b),/line link/);
  b[2] ^= 4;
  b[6] = 255;
  await assert.rejects(read(b),/Unknown Applesoft token/);
});

function oneLine(body) {
  const next = 2049 + 5 + body.length;
  return Uint8Array.from([7+body.length,0,next&255,next>>8,10,0,...body,0,0,0]);
}
test('A screen can occupy the last column and bottom row', async()=>{
  // VTAB 24 : HTAB 40 : INPUT "";A$
  const {text} = await read(oneLine([0xa2,50,52,58,0x96,52,48,58,0x84,34,34,59,65,36]));
  assert.equal(text.at(-1),'█');
});
test('Direct machine instructions have no host interface', async()=>{
  // CALL 0
  await assert.rejects(read(oneLine([0x8c,48])),/Unsupported BASIC syntax/);
});
test('A loop without input eventually yields an error', async()=>{
  // GOTO 10
  await assert.rejects(read(oneLine([0xab,49,48])),/too long/);
});
