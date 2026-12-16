import test from 'node:test';
import assert from 'node:assert/strict';
import {routeOutput} from './index.js';

function testScreen(options={}){
 let display='',paper='',next='';
 const tty=routeOutput({
  write:c=>display+=c,newline:()=>display+='\n',column:()=>0,width:()=>40
 },{printer:true,onPrint:value=>paper=value,onRun:value=>next=value,...options});
 return {tty,read(){tty.flush();return {display,paper,next}}}
}
test('Only output in a printer slot goes to paper, preserving spacing',()=>{
 for(let slot=1;slot<=7;slot++){
  const {tty,read}=testScreen();
  tty.write('BEFORE\r\x04PR#');tty.write(' '+slot);tty.newline();
  tty.write('\t80N  PAGE  ONE');tty.newline();
  assert.equal(tty.width(),80);
  tty.write('NEXT');assert.equal(tty.column(),4);
  tty.write('\r\x04PR#0\rAFTER');assert.equal(tty.width(),40);
  assert.deepEqual(read(),{display:'BEFORE\nAFTER',paper:'  PAGE  ONE\nNEXT\n',next:''});
 }
});
test('A RUN request yields its companion name and never touches the host',()=>{
 const {tty,read}=testScreen();
 tty.write('\x04RUN TEST.ONE\r');
 assert(tty.returning());assert.equal(read().next,'TEST.ONE');assert(!tty.returning());
});
test('Reject unsupported devices, paths, arbitrary commands and unbounded output',()=>{
 for(const word of ['RUN ../FILE','CATALOG','PR#8','DELETE','OPEN FILE','X'.repeat(60)]){
  assert.throws(()=>testScreen().tty.write('\x04'+word+'\r'),/device|screen/);
 }
 assert.throws(()=>testScreen({printer:false}).tty.write('\x04PR#1\r'),/screen/);
 assert.throws(()=>testScreen({onRun:undefined}).tty.write('\x04RUN A\r'),/screen/);
 assert.throws(()=>testScreen().tty.write('\x04PR#1\r'+'X'.repeat(131073)),/full/);
});
