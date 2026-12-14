import test from 'node:test'
import assert from 'node:assert/strict'
import {parse,wave,recover,draft} from '../rhythm.mjs'
for(let n of [3,4,5,7,9])for(let [tag,f] of [['1/4',.25],['1/2',.5],['1',1],['2',2],['4',4]]){
 test(n+' subdivisions at '+tag+'x',()=>{
 const p=parse(tag+'x(Tha . R1 R1/2 R1/4 R1/8) Ka',n)
 assert.deepEqual(p.events.map(e=>e.length),[1/n/f,1/n/f,1,.5,.25,.125,1/n])
 assert.ok(Math.abs(p.beats-(2/n/f+1.875+1/n))<1e-10)
 })
}
test('mixed speed returns to base',()=>assert.equal(parse('Tha Ka 2x(Dhi Mi) R1/4').beats,1))
test('bad input',()=>{for(let x of ['2x(Tha','R1/0','3x(Tha)','2x(2x(Tha))','R0'])assert.throws(()=>parse(x))})
test('24 bit wave with half-beat lead-in',()=>{
 let d={score:'R1/2 2x(Tha Ka . .)'},w=wave(parse(d.score),60,d)
 assert.deepEqual(recover(w),d)
 assert.equal(new DataView(w).getUint32(40,true),144000)
 assert.ok(new Uint8Array(w,44,72000).every(x=>!x))
 assert.ok(new Uint8Array(w,72044,100).some(Boolean))
})
test('two impulse attacks',()=>{let a=new Float32Array(1000);a[0]=a[500]=1;assert.equal(draft(a,1000,60,4),'? . ? .')})
