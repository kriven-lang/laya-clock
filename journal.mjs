import {convert,encode} from './convert.mjs'
import {presets,talas,accent} from './presets.mjs'
import {beatClock,holdToRepeat} from './tempo.mjs'
import {pitchLabel,pitchRate,validPitch,naturalStep,tuneBuffer} from './tuning.mjs'
const shared=presets('nadai')
window.angaAccent=accent
if(matchMedia('(max-width:880px)').matches)document.querySelector('.draft').open=false
let pointer=-1,speed=1

import {parse,pads,drum,wave,recover,draft} from './rhythm.mjs'
const $=x=>document.getElementById(x==='n'?'nadai':x==='speed'?'rates':x),s=$('score'),msg=x=>$('msg').textContent=x,keys=['score','n','tala','bpm'],all=[...keys,'name','notes'],data=(ks=all)=>Object.fromEntries(ks.map(k=>[k,$(k).value]))
let ac,score,timer,bus,history=[],prior='',takes=[],dirty=false,bank={}
function button(parent,label,fn){
 let b=document.createElement('button');b.textContent=label;b.onclick=fn;$(parent).append(b);return b
}
let retime
function stop(){
 retime=null
 queued.clear()
 if(bus)window.moveTo(0)
 clearInterval(timer);if(bus)bus.disconnect();bus=null
 $('play').textContent='▶ Play korvai';$('timeline').querySelector('.active')?.classList.remove('active')
}
function fraction(v){
 for(let d=1;d<=432;d++)if(Math.abs(v*d-Math.round(v*d))<1e-6)return d===1?String(v):(v>=1?Math.floor(v)+' ':'')+Math.round((v%1)*d)+'/'+d
}
function render(){
 pointer=-1;preview();$('notation').textContent=s.value||'Convert a draft or tap a stroke below';stop();msg('');score=null;$('timeline').replaceChildren();$('total').textContent=''
 try{
  if(!$('bpm').value||!$('bpm').checkValidity())throw Error('Enter 20–240 beats per minute.')
  let p=parse(s.value,+$('n').value)
  if(p.events.length>3000)throw Error('Split this entry into takes of up to 3,000 strokes.')
  score=p
  for(let [i,e] of p.events.entries()){
   let b=button('timeline',e.rest?'Rest':e.word,()=>{select(i)})
   let t=document.createElement('small');t.textContent=fraction(e.length)+' beat'+(e.length>1?'s':'');b.append(t)
  }
  updateDuration()
  if(p.events.some(e=>e.word==='?'))msg('Tap each ? tile and choose a pad. Unassigned strokes are silent.')
 }catch(e){msg(e.message)}
 mode()
 $('save').disabled=$('export').disabled=$('play').disabled=!score?.beats
}
function changed(){
 if(prior!==s.value){history.push(prior);if(history.length>100)history.shift();prior=s.value}
 dirty=true;render()
}
// Tempo has its own live path. Rebuilding the score would stop playback.
for(let k of all)if(k!=='bpm')$(k).oninput=changed
const tempoButtons=document.querySelectorAll('[data-tempo]')
const bpmField=$('bpm')
function updateDuration(){
 if(score)$('total').textContent=fraction(score.beats)+(score.beats===1?' beat · ':' beats · ')+(score.beats*60/+bpmField.value).toFixed(2)+' s'
}
function showTempo(){
 const bpm=+bpmField.value
 $('liveBpm').textContent=bpm+' BPM'
 for(const b of tempoButtons)b.disabled=+b.dataset.tempo<0?bpm<=20:bpm>=240
}
for(const b of tempoButtons)holdToRepeat(b,()=>{
 const next=(+bpmField.value||65)+Number(b.dataset.tempo)
 bpmField.value=Math.min(240,Math.max(20,+next.toFixed(6)))
 bpmField.dispatchEvent(new Event('change',{bubbles:true}))
})
bpmField.addEventListener('change',()=>{
 showTempo()
 retime?.(+bpmField.value)
 updateDuration()
 if(s.value)dirty=true
})
showTempo()
$('undo').onclick=()=>{if(history.length){prior=s.value=history.pop();dirty=true;render()}}
function preview(){
 const draft=convert($('raw').value,+$('n').value),box=$('preview')
 box.replaceChildren()
 if(draft.ok)box.textContent=draft.clean
 else for(let item of draft.pieces){
  const span=document.createElement(item.bad?'mark':'span')
  span.textContent=item.text
  box.append(span,' ')
 }
 if(!draft.pieces.length)box.textContent='Recognized strokes appear here'
 $('convert').disabled=!draft.ok
 $('check').textContent=draft.ok?'Ready to convert':draft.pieces.some(x=>x.bad)?'Correct the highlighted text above':'Enter strokes or use the pads below'
 return draft
}
$('raw').oninput=preview
$('convert').onclick=()=>{
 let d=preview()
 if(!d.ok)return
 pointer=-1;speed=1;s.value=d.clean;changed()
}
function mode(){
 for(let [i,b] of [...$('timeline').children].entries())b.classList.toggle('selected',i===pointer)
 for(let b of $('speed').children)b.setAttribute('aria-pressed',+b.dataset.speed===speed)
 $('mode').textContent=pointer<0?'Adding at end':'Editing tile '+(pointer+1)
 $('del').disabled=$('clear').disabled=!score?.events.length
 $('undo').disabled=!history.length
}
function select(i){
 pointer=i;speed=score?.events[i]?.speed??1;mode()
}
function commit(events){
 if(events.length>3000)return msg('Save this take and start a new one.')
 pointer=-1;s.value=encode(events);changed()
}
function put(word){
 if(!score)return
 let events=score.events.slice()
 events.splice(pointer<0?events.length:pointer,1,{word,speed})
 commit(events)
}
$('del').onclick=()=>{
 let events=score.events.slice()
 events.splice(pointer,1);commit(events)
}
$('clear').onclick=()=>{speed=1;commit([])}
$('end').onclick=()=>select(-1)
for(let [i,x] of [.25,.5,1,2,4].entries()){
 let b=button('speed',['¼','½','1','2','4'][i]+'×',()=>{
  speed=x
  if(pointer>=0){
   let at=pointer,events=score.events.slice()
   events[at]={...events[at],speed};commit(events);select(at)
  }else mode()
 })
 b.dataset.speed=x
}
for(let [k,v] of Object.entries({'1 unit':'.','1 beat':'R1','½':'R1/2','¼':'R1/4','⅛':'R1/8'}))button('rest',k,()=>put(v))

function audio(){ac??=new AudioContext();ac.resume()}
const defaults='tha ka dhi na ta ki ki dhum thom nam dhin chaapu dhin gumki'.split(' ')
let assignment=defaults.slice(),recordings={}
const credit='Harishankar V Menon, mridangam. Recordings (c) Arthur Carabott 2022. CC BY-SA. https://github.com/yaxu/mrid . Mono conversion, compression, trimming, pitch adjustment and sequencing.'
const take=ks=>({...data(ks),assignment:assignment.slice(),pitch,credit})
let pitch=null
const queued=new Map()
const rate=()=>pitchRate(pitch,!!recordings.nam)
function setPitch(value,edited=false){
 pitch=validPitch(value)?value:null
 const slider=$('pitch'),index=pitch??naturalStep
 slider.value=index
 slider.setAttribute('aria-valuetext',pitchLabel(pitch))
 $('pitchLabel').textContent=pitchLabel(pitch)
 $('lowerPitch').disabled=index===0
 $('raisePitch').disabled=index===+slider.max
 $('original').disabled=pitch===null
 // Retune only notes waiting to start in the lookahead window.
 for(const [source,t] of queued)if(t>ac.currentTime)source.playbackRate.value=rate()
 if(edited&&s.value)dirty=true
}
$('pitch').oninput=e=>setPitch(+e.target.value,true)
$('lowerPitch').onclick=()=>setPitch(+$('pitch').value-1,true)
$('raisePitch').onclick=()=>setPitch(+$('pitch').value+1,true)
$('original').onclick=()=>setPitch(null,true)
$('hear').onclick=()=>{
 audio()
 const source=ac.createBufferSource()
 source.buffer=makeBuffer(ac,recordings.nam||drum(pads.indexOf('Nam')))
 source.playbackRate.value=rate()
 source.connect(ac.destination)
 source.start()
}
setPitch(naturalStep)
function pcm(id){
 return recordings[assignment[id]]||drum(id)
}
function makeBuffer(context,a){
 const buffer=context.createBuffer(1,a.length,48000)
 buffer.copyToChannel(a,0)
 return buffer
}
function hit(id,t,out){
 const source=ac.createBufferSource()
 source.buffer=bank[id]??=makeBuffer(ac,pcm(id))
 source.playbackRate.value=rate()
 if(t>ac.currentTime){
  queued.set(source,t)
  source.onended=()=>queued.delete(source)
 }
 source.connect(out);source.start(t)
}
function restoreMap(values){
 assignment=defaults.map((x,i)=>Object.hasOwn(recordings,values?.[i])?values[i]:x)
 bank={}
 for(let [i,sel] of Array.from($('assign').querySelectorAll('select')).entries())sel.value=assignment[i]
}
async function loadKit(){
 const {default:encoded}=await import('./strokes.mjs')
 const decoder=new OfflineAudioContext(1,1,48000)
 const decoded=await Promise.all(Object.entries(encoded).map(async ([key,data])=>{
  const buffer=await decoder.decodeAudioData(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer)
  let raw=buffer.getChannelData(0),start=Math.max(0,raw.findIndex(x=>Math.abs(x)>.03)-48)
  return [key,raw.slice(start).map(x=>x*.72)]
 }))
 recordings=Object.fromEntries(decoded)
 bank={}
 for(const [i,word] of pads.entries()){
  const label=document.createElement('label'),sel=document.createElement('select')
  label.textContent=word;label.append(sel);$('assign').append(label)
  for(let name of Object.keys(recordings).sort())sel.add(new Option(name,name))
  sel.value=assignment[i]
  sel.onchange=()=>{
   stop();assignment[i]=sel.value;delete bank[i];dirty=true;audio();hit(i,ac.currentTime,ac.destination)
  }
 }
 $('tone').textContent='Mridangam · recorded strokes'
}
window.endJournal=stop
loadKit().catch(()=>{$('tone').textContent='Recordings unavailable · synthetic fallback'})
pads.forEach((p,i)=>button('pads',p,()=>{put(p);audio();hit(i,ac.currentTime,ac.destination)}))
$('stop').onclick=stop
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
$('play').onclick=()=>{
 if(bus)return stop()
 if(!score?.beats){if(score)msg('Enter a stroke first.');return}
 window.stopPractice();audio();bus=ac.createGain();bus.connect(ac.destination);$('play').textContent='Playing'
 const start=ac.currentTime+.06,clock=beatClock(start,+bpmField.value),{events,beats}=score
 let scheduledUntil=start
 retime=bpm=>clock.change(ac.currentTime,scheduledUntil,bpm)
 let cycle=0,index=0,beat=0,last,n=+$('n').value
 function tick(){
  const time=ac.currentTime,now=clock.position(time)
  scheduledUntil=time+.13
  const horizon=clock.position(scheduledUntil)
  for(const [source,t] of queued)if(t<=time)queued.delete(source)
  if(!$('loop').checked&&now>=beats){clearInterval(timer);const tail=bus;stopAfterTail(tail);return}
  while((!cycle||$('loop').checked)&&cycle*beats+events[index].start<horizon){
   let e=events[index],t=clock.timeFor(cycle*beats+e.start)
   if(e.id!=null&&t>=ac.currentTime-.02)hit(e.id,t,bus)
   if(++index===events.length){index=0;cycle++}
  }
  while(beat/n<horizon&&($('loop').checked||beat/n<beats-1e-10)){
   if($('click').checked){
    let kind=accent($('tala').value,beat,n),o=ac.createOscillator(),g=ac.createGain(),t=clock.timeFor(beat/n);o.frequency.value={sub:580,beat:1000,anga:1230,samam:1550}[kind]
    g.gain.setValueAtTime(kind==='sub'?.045:.15,t);g.gain.exponentialRampToValueAtTime(.001,t+.035);o.connect(g).connect(bus);o.start(t);o.stop(t+.04)
   }
   beat++
  }
  let i=events.findLastIndex(e=>e.start<=now%beats),tile=$('timeline').children[i]
  if(tile&&tile!==last){last?.classList.remove('active');tile.classList.add('active');last=tile
   let box=$('timeline');box.scrollTop=tile.offsetTop-box.offsetTop-box.clientHeight/2
  }
  if(i>=0&&now>=0)window.followScore(now,events,i)
  if(now>=0)$('play').textContent='Beat '+(1+Math.floor(now)%parseInt($('tala').value,10))
 }
 timer=setInterval(tick,20);tick()
}
function stopAfterTail(tail){
 bus=null;stop();window.moveTo(0)
 setTimeout(()=>tail.disconnect(),1200)
}
function list(){
 $('saved').length=1;takes.forEach((d,i)=>$('saved').add(new Option((d.name||'Untitled')+' · '+d.date,i)))
}
try{takes=JSON.parse(localStorage.layaTakes||'[]');list()}catch{takes=[]}
$('save').onclick=()=>{
 if(!s.value.trim())return msg('Enter notation first.')
 takes.unshift({...take(),date:new Date().toLocaleString()})
 try{localStorage.layaTakes=JSON.stringify(takes);list();dirty=false;$('state').textContent='Take saved in this browser · '+takes[0].date}
 catch{takes.shift();msg('Browser storage unavailable. Export a WAV backup.')}
}
function open(d){
 if(d.score){
  let normalized=convert(d.score,+d.n)
  if(!normalized.ok){
   $('raw').value=d.score;preview();$('raw').focus()
   $('voiceStatus').textContent='Review this take before converting. Replace each ? with a stroke.'
   return
  }
  d.score=normalized.clean
 }
 if(dirty&&!confirm('Replace unsaved changes?'))return
 for(let k of all)$(k).value=d[k]??''
 restoreMap(d.assignment);setPitch(d.pitch);showTempo();shared.save();window.moveTo(0);speed=1;history=[];prior=s.value;dirty=!d.date;render();$('state').textContent=d.date?'Saved take · '+d.date:'New take · saved in this browser when you tap Save take'
}
$('new').onclick=()=>open({...data(keys),pitch,score:''})
$('saved').onchange=e=>{if(e.target.value!=='')open(takes[e.target.value]);e.target.value=''}
$('export').onclick=async()=>{
 if(!score?.beats)return msg('Check notation before exporting.')
 if(score.events.some(e=>e.word==='?'))return msg('Replace each ? before exporting.')
 // Freeze the take while rendering, even if playback controls change.
 const pattern=score,meta=take(keys),ratio=rate(),name=$('name').value||'Laya'
 try{
  if(pattern.beats*60/+meta.bpm>180)throw Error('Export up to three minutes at once.')
  $('export').disabled=true
  const ids=new Set(pattern.events.map(e=>e.id).filter(id=>id!=null))
  const buffers={},context=new OfflineAudioContext(1,1,48000)
  for(const id of ids)buffers[id]=makeBuffer(context,pcm(id))
  for(const id of ids)buffers[id]=await tuneBuffer(buffers[id],ratio)
  const wav=wave(pattern,+meta.bpm,meta,id=>buffers[id])
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([wav],{type:'audio/wav'}))
  a.download=name+'.wav';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }catch(e){msg(e.message)}
 finally{$('export').disabled=!score?.beats}
}
$('import').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 let f=e.target.files[0];e.target.value='';if(!f)return
 try{
  if(f.size>64000000)throw Error('Use a smaller clip.')
  let b=await f.arrayBuffer(),d=recover(b)
  if(d){
   if(typeof d.score!=='string'||d.score.length>60000||!['3','4','5','7','9'].includes(d.n)||!talas.some(t=>t.key===d.tala)||!(+d.bpm>=20&&+d.bpm<=240))throw Error('Invalid score.')
   return open({assignment:d.assignment,pitch:d.pitch,...Object.fromEntries(keys.map(k=>[k,d[k]])),name:f.name})
  }
  audio();let buf=await ac.decodeAudioData(b)
  if(buf.duration>90)throw Error('Use a clip up to 90 seconds.')
  if(!$('bpm').checkValidity()||!+$('bpm').value)throw Error('Set tempo first.')
  $('raw').value=draft(buf.getChannelData(0),buf.sampleRate,+$('bpm').value,+$('n').value)
  preview();$('raw').focus();$('voiceStatus').textContent='Replace each detected attack (?) with a stroke.'
 }catch(e){msg(e.message)}
}
$('dictate').onclick=()=>{
 stop();let R=window.SpeechRecognition||window.webkitSpeechRecognition
 const say=x=>$('voiceStatus').textContent=x
 if(!R){say('Use your keyboard microphone, then review the words.');$('raw').focus();return}
 let r=new R();r.lang=$('lang').value;r.onresult=e=>{
  $('raw').value+=(' '+e.results[0][0].transcript.replace(/[.,!?]/g,''))
  preview();say('Review the words before converting.')
 }
 r.onerror=()=>say('Dictation unavailable. Use the keyboard microphone.')
 r.start();say('Listening…')
}
window.addEventListener('pageshow',()=>{shared.apply();showTempo();setPitch(pitch);window.moveTo(0);render()})
render()
