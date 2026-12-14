
import {pads,aliases,parse} from './rhythm.mjs'
const spellings=Object.keys(aliases).sort((a,b)=>b.length-a.length)
// Accept a joined word only if its entire spelling has one interpretation.
function split(w){
 const ways=new Uint8Array(w.length+1),next=[]
 ways[w.length]=1
 for(let i=w.length-1;i>=0;i--)for(let a of spellings){
  if(!w.startsWith(a,i)||!ways[i+a.length])continue
  next[i]=a;ways[i]=Math.min(2,ways[i]+ways[i+a.length])
 }
 if(ways[0]!==1)return null
 let out=[]
 for(let i=0;i<w.length;i+=next[i].length)out.push(pads[aliases[next[i]]])
 return out.join(' ')
}
export function convert(raw,n){
 let pieces=[],group=null,count=0
 if(raw.length>60000)return {pieces:[{text:'Split this draft into smaller takes',bad:true}],ok:false}
 let source=raw.toLowerCase().replaceAll('×','x').replaceAll('½','1/2').replaceAll('¼','1/4').replaceAll('⅛','1/8')
 for(let [token] of source.matchAll(/(?:1\s*\/\s*[24]|[124])\s*x\s*\(|r\s*\d+(?:\s*\/\s*\d+)?|[\p{L}\p{M}]+|[^\s]/gu)){
  let text=token.replace(/\s/g,''),item={text,bad:false}
  if(/^(1\/[24]|[124])x\($/.test(text)){
   if(group)item.bad=true
   else {group=item;group.start=count}
  }else if(text===')'){
   if(!group||group.start===count)item.bad=true
   group=null
  }else if(text==='|'||text===','){item.text='|'}
  else if(text==='.'||/^r\d/.test(text)){
   item.text=text.toUpperCase()
   try{parse(item.text,n);count++}catch{item.bad=true}
  }else{
   const words=split(text)
   if(words){item.text=words;count+=words.split(' ').length}
   else item.bad=true
  }
  pieces.push(item)
 }
 if(group)group.bad=true
 if(count>3000)pieces.push({text:'Limit 3,000 events',bad:true})
 const clean=pieces.map(x=>x.text).join(' ').replace(/\( /g,'(').replace(/ \)/g,')')
 return {pieces,clean,ok:count>0&&!pieces.some(x=>x.bad)}
}
export function encode(events){
 let out=[],speed=1
 for(let e of events){
  if(e.speed!==speed){
   if(speed!==1)out.push(')')
   speed=e.speed
   if(speed!==1)out.push(({'.25':'1/4','0.25':'1/4','0.5':'1/2'}[speed]||speed)+'x(')
  }
  out.push(e.word)
 }
 if(speed!==1)out.push(')')
 return out.join(' ').replace(/\( /g,'(').replace(/ \)/g,')')
}

