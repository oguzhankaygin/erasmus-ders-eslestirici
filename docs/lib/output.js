import {compare} from './concepts.js'
import {total,balance} from './model.js'
export const signed=n=>(n>0?'+':'')+n
export const describe=c=>c.code+' '+c.name
export const summary=s=>'%'+s.score+(s.namesOnly?' · Yalnız ad, içerik ekleyin':' · Ad ve içerik')
export function report(groups,tolerance){
  const names=list=>list.map(describe).join(' + ')
  return [['Ev dersleri','Karşı kurum dersleri','AKTS (ev / karşı / fark)','Benzerlik','Ortak kavramlar','Not'],...groups.map(({home,away,note})=>{
    const s=compare(home,away), b=balance(home,away,tolerance)
    return [names(home),names(away),total(home)+' / '+total(away)+' / '+signed(b.diff)+(b.ok?'':' (tolerans dışı)'),summary(s),s.common.join(', ')||'—',note]
  })]
}
const safe=v=>/^\s*[=+@-]/.test(v)?"'"+v:v
export const csv=rows=>rows.map(row=>row.map(v=>'"'+safe(String(v)).replaceAll('"','""')+'"').join(',')).join('\r\n')
export const la=list=>list.map(c=>[c.code,c.name,c.term,c.credits].map(v=>safe(String(v).replace(/[\t\r\n]/g,' '))).join('\t')).join('\n')
export function markdown([head,...rows]){
  const line=r=>'| '+r.map(v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replace(/[\\|`*_\[\]]/g,'\\$&').replace(/\r?\n/g,'<br>')).join(' | ')+' |'
  return [head,head.map(()=>'---'),...rows].map(line).join('\n')
}
