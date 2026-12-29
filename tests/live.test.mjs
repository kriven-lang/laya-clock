import test from 'node:test'
import assert from 'node:assert/strict'
import {beatClock,holdToRepeat} from '../tempo.mjs'
import {kattai,pitchLabel,pitchRate} from '../tuning.mjs'
import {createClock} from './clock-fixture.mjs'
import {parse,wave,recover} from '../rhythm.mjs'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b)
test('13 pitch stops, including E to F and an octave from B to B',()=>{
 assert.deepEqual(kattai,['½','1','1½','2','2½','3','4','4½','5','5½','6','6½','7'])
 for(let i=1;i<13;i++)near(pitchRate(i)/pitchRate(i-1),2**(1/12))
 near(pitchRate(12),2*pitchRate(0))
 near(pitchRate(10)*382.75,440)
 near(pitchRate(10,false)*475,440)
 for(const p of [null,undefined,13,-1,2.5,'1'])assert.equal(pitchRate(p),1)
 assert.equal(pitchLabel(7),'4½ kattai · F♯')
})

test('WAV stores tuning without changing the beat grid',()=>{
 for(const pitch of [0,7,12,null]){
  const w=wave(parse('Nam . Nam .'),120,{pitch})
  assert.equal(recover(w).pitch,pitch)
  assert.equal(new DataView(w).getUint32(40,true),24000*3)
 }
})

test('tempo changes keep the cursor continuous across the scheduling window',()=>{
 const c=beatClock(.06,60)
 c.change(.25,.38,120)
 near(c.position(.26),.2)
 near(c.position(.38),.32)
 near(c.timeFor(1),.72)
 c.change(.28,.41,90)
 c.change(.29,.41,150)
 near(c.position(.39),.34)
 near(c.position(.41),.38)
 near(c.position(.81),1.38)
 for(let i=1;i<=1000;i++){
  const now=.41+i*.085,at=now+.13,beat=c.position(at)
  const old=c.position(now)
  c.change(now,at,20+i%221)
  near(c.position(now),old)
  near(c.position(at),beat)
  near(c.timeFor(beat),at)
  near(c.timeFor(beat+1),at+60/(20+i%221))
 }
})

test('standalone clock changes tempo mid-beat without restarting or replaying pulses',async()=>{
 const c=createClock()
 c.set('bpm',60)
 await c.click('start')
 c.advanceTo(.40)
 c.set('bpm',120)
 c.advanceTo(.99)
 assert.equal(c.intervals.size,1)
 assert.equal(c.frames.size,1)
 assert.deepEqual(c.notes.slice(0,5).map(x=>x.hz),[950,420,420,420,650])
 near(c.notes[2].at,.465)
 near(c.notes[3].at,.59)
 near(c.notes[4].at,.715)
 for(let i=0;i<100;i++){
  c.set('bpm',120-i)
  c.advanceTo(1+i*.085)
 }
 assert.equal(c.intervals.size,1)
 assert.equal(c.frames.size,1)
 for(let i=1;i<c.notes.length;i++)assert.ok(c.notes[i].at>c.notes[i-1].at)
})

test('one tap, held press, release, move off, cancellation, keyboard and limits',t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 const events={}
 globalThis.window=globalThis.document={addEventListener(k,f){events[k]=f}}
 t.after(()=>{delete globalThis.window;delete globalThis.document})
 const b={setPointerCapture(){},getBoundingClientRect(){return {left:0,right:44,top:0,bottom:44}}}
 const press={pointerId:1,isPrimary:true,button:0}
 let bpm=65
 holdToRepeat(b,()=>{b.disabled=++bpm===100})
 b.onpointerdown(press);b.onpointerup(press);b.onclick({detail:1})
 t.mock.timers.tick(500)
 assert.equal(bpm,66)
 b.onpointerdown(press)
 t.mock.timers.tick(399)
 assert.equal(bpm,67)
 t.mock.timers.tick(1)
 t.mock.timers.tick(85)
 assert.equal(bpm,69)
 b.onpointerup(press)
 t.mock.timers.tick(500)
 assert.equal(bpm,69)
 for(const end of [b.onpointercancel,b.onlostpointercapture,events.blur,events.visibilitychange,events.pagehide,()=>b.onpointermove({...press,clientX:47,clientY:1})]){
  const before=bpm
  b.onpointerdown(press);end(press);t.mock.timers.tick(500)
  assert.equal(bpm,before+1)
 }
 bpm=97
 b.onkeydown({key:' ',preventDefault(){}})
 t.mock.timers.tick(400);t.mock.timers.tick(85);t.mock.timers.tick(500)
 assert.equal(bpm,100)
})
