import test from 'node:test'
import assert from 'node:assert/strict'
import samples from '../strokes.mjs'
import {parse,wave,recover} from '../rhythm.mjs'
import {readFileSync} from 'node:fs'
test('all embedded recordings have MP3 headers and distinct data',()=>{
 assert.equal(new Set(Object.values(samples)).size,13)
 for(const s of Object.values(samples)){
  const b=Buffer.from(s,'base64')
  assert.equal(b.subarray(0,3).toString(),'ID3')
  assert.ok(b.length>6000)
 }
})
test('export renders the chosen buffer and retains assignments',()=>{
 const assignment=['thom'],pcm=Float32Array.of(0,.35,.08)
 const w=wave(parse('Tha'),60,{assignment},id=>{assert.equal(id,0);return pcm})
 assert.deepEqual(recover(w).assignment,assignment)
 assert.ok(new Uint8Array(w,47,6).some(Boolean))
 assert.ok(new Uint8Array(w,53,500).every(x=>!x))
})
test('shared controls and glossary appear only once',()=>{
 const doc=readFileSync(new URL('../index.html',import.meta.url),'utf8')
 for(let id of ['wheel','nadai','tala','bpm','terms','pads'])assert.equal(doc.match(new RegExp(' id="?'+id+'(?=[" >])','g')).length,1)
})
