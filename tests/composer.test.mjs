import test from 'node:test'
import assert from 'node:assert/strict'
import {convert,encode} from '../convert.mjs'
import {pads,parse} from '../rhythm.mjs'
import {talas,accent} from '../presets.mjs'
test('caps, joined words, pauses and speeds',()=>{
 for(const [text,standard] of [['thakADHIMI','Tha Ka Dhi Mi'],['2 × ( thaKA ) r 1 / 2','2x(Tha Ka) R1/2'],['½x(Tha .) KA','1/2x(Tha .) Ka'],['தகதிமி','Tha Ka Dhi Mi'],['TaRiKiTa','Ta Ri Ki Ta']]){
  let result=convert(text,4)
  assert.ok(result.ok);assert.equal(result.clean,standard)
  assert.equal(encode(parse(result.clean).events),standard)
 }
 for(let pad of pads)assert.equal(convert(pad,4).clean,pad)
})
for(let text of ['','?','tha who','tha (ka)','Tha 2x(ka','Tha 2x()','Tha 4x(2x(Tha))','Tha R1/0','Tha R0','Tha 3x(Ka)','Tha +','Tha )','Tha 2x( | )'])test('blocks '+text,()=>assert.equal(convert(text,4).ok,false))
test('all 35 Suladi talas and two separate grids',()=>{
 assert.equal(new Set(talas.map(t=>t.key)).size,37)
 assert.deepEqual(talas.slice(0,35).map(t=>t.beats),[8,7,9,11,13,6,5,7,9,11,14,11,17,23,29,10,8,12,16,20,7,6,8,10,12,12,10,14,18,22,4,3,5,7,9])
})
for(let t of talas)for(let n of [3,4,5,7,9])test(t.label+' '+n,()=>{
 const pulses=Array.from({length:t.beats*n},(_,i)=>accent(t.key,i,n))
 assert.equal(pulses.filter(x=>x==='anga').length,t.parts.length-1)
 assert.equal(pulses.filter(x=>x==='sub').length,t.beats*(n-1))
 assert.equal(accent(t.key,t.beats*n,n),'samam')
 assert.equal(parse('Tha '.repeat(t.beats*n),n).beats,t.beats)
})

