
export const talas=[]
for(const [name,pattern] of Object.entries({Triputa:'L22',Rupaka:'2L',Dhruva:'L2LL',Matya:'L2L',Jhampa:'L12',Ata:'LL22',Eka:'L'})){
 for(const [jati,n] of Object.entries({Chatusra:4,Tisra:3,Khanda:5,Misra:7,Sankeerna:9})){
  const parts=[...pattern].map(x=>x==='L'?n:+x),beats=parts.reduce((a,b)=>a+b)
  let key=name==='Triputa'&&n===4?'8':name==='Rupaka'&&n===4?'6':beats+'-'+name+n
  talas.push({key,parts,beats,label:(key==='8'?'Adi · ':'')+jati+' '+name+' · '+parts.join('+')})
 }
}
talas.push({key:'7',parts:[3,2,2],beats:7,label:'Misra Chapu · 3+2+2 grid'},{key:'5-chapu',beats:5,parts:[2,3],label:'Khanda Chapu · 2+3 grid'})
export function accent(key,pulse,n){
 if(pulse%n)return 'sub'
 const t=talas.find(x=>x.key===key),beat=(pulse/n)%t.beats
 if(!beat)return 'samam'
 let i=0
 return t.parts.some(x=>(i+=x)===beat)?'anga':'beat'
}
export function presets(field){
 const el=id=>document.getElementById(id),sel=el('tala')
 sel.replaceChildren(...talas.map(t=>new Option(t.label,t.key)))
 let fields={tala:sel,n:el(field),bpm:el('bpm')},store='layaPresetV1'
 function apply(){
  try{
   let d=JSON.parse(localStorage.getItem(store)||'{}')
   for(let [k,e] of Object.entries(fields)){
    if(k==='bpm'?+d[k]>=20&&+d[k]<=240:Array.from(e.options).some(o=>o.value===d[k]))e.value=d[k]
   }
  }catch{}
 }
 function save(){
  try{localStorage.setItem(store,JSON.stringify(Object.fromEntries(Object.entries(fields).map(([k,e])=>[k,e.value]))))}catch{}
 }
 apply()
 Object.values(fields).forEach(e=>e.addEventListener('change',save))
 return {apply,save}
}

