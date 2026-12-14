
export const pads='Tha Ka Dhi Mi Ta Ri Ki Tham Thom Nam Din Chapu Dheem Gum'.split(' ')
export const aliases={tha:0,ta:4,ka:1,dhi:2,di:2,mi:3,ri:5,ki:6,tham:7,tam:7,thom:8,tom:8,nam:9,din:10,dhin:10,chapu:11,cha:11,dheem:12,gum:13,'த':0,'க':1,'தி':2,'மி':3,'தோம்':8,'நம்':9,'கி':6,'தம்':7}
export function parse(text,n=4){
 let events=[],speed=1,inside=false,t=0
 // 12 x subdivisions gives integer ticks for fourth speeds and thirds.
 const unit=48*n
 for(let m of text.matchAll(/(?:1\/[24]|[124])x\s*\(|[().|,]|[^\s().|,]+/gi)){
  let word=m[0],w=word.toLowerCase()
  if(w.endsWith('(')){
   if(inside||w==='(')throw Error('Use one speed per group, for example 2x(Tha Ka).')
   inside=true;speed={'1/4':.25,'1/2':.5,1:1,2:2,4:4}[w.split('x')[0]];continue
  }
  if(w===')'){if(!inside)throw Error('Extra closing bracket.');speed=1;inside=false;continue}
  if(w==='|'||w===',')continue
  let ticks=48/speed,rest=w==='.',r=w.match(/^r(\d+)(?:\/(\d+))?$/)
  if(r){
   let d=Number(r[2]||1)
   if(!d||unit%d||+r[1]<1||+r[1]>64)throw Error('Use a pause like R1, R1/2 or R1/4.')
   rest=true;ticks=unit/d*Number(r[1])
  }
  let id=aliases[w]
  if(!rest&&!Number.isInteger(id)&&w!=='?')throw Error('Unknown stroke “'+word+'”. Choose a pad or correct the spelling.')
  events.push({word,id,rest,speed,start:t/unit,length:ticks/unit,pos:m.index})
  t+=ticks
 }
 if(inside)throw Error('Close the speed group with ).')
 return {events,beats:t/unit}
}
export function drum(id,rate=48000){
 const f=[360,144,525,435,295,640,215,165,115,475,385,750,275,95][id],a=new Float32Array(Math.round(rate*.46))
 let seed=123
 for(let i=0;i<a.length;i++){
  let t=i/rate,x=2*Math.PI*f*(t+.002*(1-Math.exp(-150*t)))
  seed=(seed*16807)%2147483647
  a[i]=(.54*Math.sin(x)+.21*Math.sin(2.03*x)+.12*Math.sin(3.3*x))*Math.exp(-(f<180?10:21)*t)+.18*(seed/1073741824-1)*Math.exp(-160*t)
 }
 return a
}
export function wave(score,bpm,data,sample=id=>drum(id)){
 const rate=48000,k=rate*60/bpm,count=Math.round(score.beats*k)
 if(count>rate*180)throw Error('Export up to three minutes at once.')
 let mix=new Float32Array(count),bank={}
 for(let e of score.events)if(e.id!=null){
  let a=bank[e.id]??=sample(e.id),off=Math.round(k*e.start)
  for(let i=0;i<a.length&&i+off<count;i++)mix[off+i]+=a[i]
 }
 let meta=new TextEncoder().encode(JSON.stringify(data)),end=44+3*count+count%2,b=new ArrayBuffer(end+8+meta.length+meta.length%2),v=new DataView(b),bytes=new Uint8Array(b)
 const str=(i,s)=>bytes.set(new TextEncoder().encode(s),i),u=(i,x)=>v.setUint32(i,x,true)
 str(0,'RIFF');u(4,b.byteLength-8);str(8,'WAVEfmt ');u(16,16);u(20,65537);u(24,rate);u(28,rate*3);u(32,24*65536+3);str(36,'data');u(40,count*3)
 for(let i=0;i<count;i++){
  let x=Math.round(8388607*Math.tanh(mix[i])*Math.min(1,(count-i)/120)),j=44+3*i
  bytes[j]=x;bytes[j+1]=x>>8;bytes[j+2]=x>>16
 }
 str(end,'lyaj');u(end+4,meta.length);bytes.set(meta,end+8);return b
}
export function recover(b){
 if(b.byteLength<52)return
 let v=new DataView(b),n=v.getUint32(40,true),i=44+n+n%2
 if(i+8<=b.byteLength&&v.getUint32(i)===0x6c79616a)return JSON.parse(new TextDecoder().decode(new Uint8Array(b,i+8,v.getUint32(i+4,true))))
}
export function draft(a,rate,bpm,n){
 let step=Math.round(rate*.01),last=0,peak=0,attacks=[],gap=60/bpm/n
 for(let i=0;i<a.length;i+=step){
  let x=0
  for(let j=i;j<Math.min(i+step,a.length);j++)x+=a[j]**2
  peak=Math.max(peak,x)
  if(x>Math.max(.0001,last*3,peak*.04)&&i/rate-(attacks.at(-1)??-1)>.045)attacks.push(i/rate)
  last=x
 }
 if(!attacks.length)throw Error('No clear attacks detected.')
 let cells=Array(Math.ceil(a.length/rate/gap)).fill('.')
 for(let t of attacks)cells[Math.round((t-attacks[0])/gap)]='?'
 return cells.join(' ')
}
