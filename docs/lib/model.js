import {compare} from './concepts.js'
export const defaults={tolerance:2,target:30,min:20}
export function course(fields,side) {
  const [code,name,value,term,extra,content='',url='',...rest]=fields.map(s=>s.trim())
  const credits=Number(value?.replace(',','.'))
  if(!code||!name||!term||!extra||!/^\d+([.,]\d{1,2})?$/.test(value)||!(credits>0 && credits<=1000)||rest.length)
    throw Error('Sütunları ve pozitif AKTS değerini kontrol edin.')
  if(side==='home' && !['zorunlu','seçmeli'].includes(extra.toLocaleLowerCase('tr')))
    throw Error('Zorunlu veya Seçmeli yazın.')
  if(url && (side==='home'||!/^https?:\/\/[^/\\?#\s]+(?:[/?#][^\\\s]*)?$/i.test(url)||!URL.canParse(url))) throw Error('Katalog için geçerli bir HTTP(S) adresi girin.')
  return {code,name,credits,term,extra,content,url}
}
const identity=s=>s.toLocaleLowerCase('tr')
export function parse(text,side,existing=[]) {
  const rows=[], seen=new Set(existing.map(c=>identity(c.code)))
  const firstRow=text.split(/\r?\n/).find(row=>row.trim())||''
  const sep=firstRow.replace(/"[^"]*"/g,'').includes('\t')?'\t':';'
  let cells=[],field='',quoted=false,line=1
  function finish(){
    cells.push(field)
    const header=!rows.length && /^(ders )?kod(u)?$/i.test(cells[0].trim()) && /^(akts|ects|kredi)/i.test(cells[2]?.trim())
    if(cells.some(s=>s.trim()) && !header) {
      try {
        const c=course(cells,side)
        if(seen.has(identity(c.code))) throw Error('Ders kodu tekrarlı.')
        seen.add(identity(c.code))
        rows.push(c)
      } catch(e){throw Error(line+'. satır — '+e.message)}
    }
    cells=[]; field=''; line++
  }
  const source=text.replace(/\r\n?/g,'\n')
  for(let i=0;i<source.length;i++){
    const ch=source[i]
    if(ch==='"' && (quoted||!field)){
      if(quoted && source[i+1]==='"'){field+='"';i++}
      else quoted=!quoted
    } else if(!quoted && ch===sep){cells.push(field);field=''}
    else if(!quoted && ch==='\n') finish()
    else field+=ch
  }
  if(quoted) throw Error('Kapanmamış tırnak.')
  finish()
  if(!rows.length) throw Error('Ders satırı bulunamadı.')
  return rows
}
const round=n=>Math.round(n*100)/100
export const total=list=>round(list.reduce((sum,c)=>sum+c.credits,0))
export function periods(list,{min,target}=defaults){
  return [...new Set(list.map(c=>identity(c.term)))].map(key=>{
    const courses=list.filter(c=>identity(c.term)===key)
    const credits=total(courses)
    return {term:courses[0].term,credits,below:credits<min,gap:round(credits-target)}
  })
}
export function balance(home,away,tolerance=2){
  const diff=round(total(away)-total(home))
  return {diff,ok:Math.abs(diff)<=tolerance}
}
export function approve(state,home,away,note=''){
  for(const [side,codes] of Object.entries({home,away})){
    if(!codes.length || new Set(codes).size!==codes.length ||
      codes.some(code=>!state[side].some(c=>c.code===code)||state.groups.some(g=>g[side].includes(code))))
      throw Error('Her iki listeden henüz eşleşmemiş ders seçin.')
  }
  return [...state.groups,{home,away,note}]
}
export const free=(state,side)=>state[side].filter(c=>!state.groups.some(g=>g[side].includes(c.code)))
export function resolve(state,g){
  const get=side=>state[side].filter(c=>g[side].includes(c.code))
  return {home:get('home'),away:get('away'),note:g.note}
}
export function suggest(home,available,tolerance=2){
  const choices=[]
  function add(list){
    const {diff,ok}=balance([home],list,tolerance)
    if(list.length>1 && (!ok||identity(list[0].term)!==identity(list[1].term))) return
    const similarity=compare([home],list)
    choices.push({...similarity,away:list,diff,rank:similarity.score-5*Math.abs(diff)-2*(list.length-1)})
  }
  available.forEach((a,i)=>{
    add([a])
    for(let j=i+1;j<available.length;j++) add([a,available[j]])
  })
  return choices.sort((a,b)=>b.rank-a.rank).slice(0,3)
}
export function changes(before,after){
  const describe=s=>[
    ...['home','away'].flatMap(side=>s[side].map(c=>(side==='home'?'B':'A')+' · '+Object.values(c).join(' | '))),
    ...s.groups.map(g=>g.home.join(' + ')+' ↔ '+g.away.join(' + ')+' · '+g.note),
    ...Object.entries(s.rules).map(([key,v])=>({min:'Alt sınır',target:'Hedef',tolerance:'Tolerans'})[key]+' '+v)
  ]
  const a=describe(before),b=describe(after)
  return {added:b.filter(x=>!a.includes(x)),removed:a.filter(x=>!b.includes(x))}
}

export function parseRules({tolerance,target,min}){
  const values=[tolerance,target,min].map(v=>{
    const text=String(v).trim()
    const n=Number(text.replace(',','.'))
    if(!/^\d+([.,]\d{1,2})?$/.test(text)||n>Number.MAX_SAFE_INTEGER/100)
      throw Error('AKTS ayarlarına en fazla iki ondalık basamaklı, negatif olmayan sayılar gir.')
    return n
  })
  if(!values[1]||values[2]>values[1]) throw Error('Hedef pozitif ve alt sınırdan büyük veya eşit olmalı.')
  return {tolerance:values[0],target:values[1],min:values[2]}
}

// Yerel kayıt da form ve tablo ile aynı doğrulamadan geçmeli.
export function restorePlan(plan){
  const state={title:String(plan.title??''),rules:parseRules(plan.rules),groups:[]}
  for(const side of ['home','away']){
    const seen=new Set()
    state[side]=plan[side].map(c=>{
      if(!Number.isFinite(c.credits)) throw Error('Geçersiz AKTS')
      const item=course([c.code,c.name,String(c.credits),c.term,c.extra,c.content,c.url],side)
      const key=identity(item.code)
      if(seen.has(key)) throw Error('Ders kodu tekrarlı.')
      seen.add(key)
      return item
    })
  }
  for(const g of plan.groups){
    if(!Array.isArray(g.home)||!Array.isArray(g.away)) throw Error('Geçersiz grup')
    state.groups=approve(state,g.home,g.away,String(g.note??''))
  }
  return state
}
