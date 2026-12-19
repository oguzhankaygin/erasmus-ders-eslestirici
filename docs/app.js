import {restorePlan,parseRules,defaults,course,parse,free,resolve,approve,total,balance,periods,suggest,changes} from './lib/model.js'
import {example} from './lib/example.js'
import {report,la,markdown,csv,summary,signed,describe} from './lib/output.js'
import {prompt as buildPrompt,link,validate} from './lib/claude.js'

const $=id=>document.getElementById(id)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const notify=s=>$('status').textContent=s
const sides=['home','away'], titles={home:'Ev kurumu',away:'Karşı kurum'}
const tabs=['Dersler','Eşleştirme','Sunum ve LA','Sürümler']
const key='erasmus-plan-v1'
const blank=()=>({home:[],away:[],groups:[],rules:{...defaults},title:''})
let state=blank(),versions=[],page=0,selected=[],choices=[]
const theme=$('theme'),keep=$('keep'),view=$('view'),editor=$('editor'),entry=$('entry')
try{
  const saved=JSON.parse(localStorage.getItem(key))
  if(saved){
    const snapshots=saved.versions.map(v=>({name:String(v.name),state:restorePlan(v.state)}))
    state=restorePlan(saved.state)
    versions=snapshots
    theme.value=['light','dark'].includes(saved.theme)?saved.theme:'auto'
    keep.checked=true
  }
}catch{notify('Yerel kayıt okunamadı. Bellekte çalışıyorsun.')}
function save(remove=false){
  try{
    if(keep.checked) localStorage.setItem(key,JSON.stringify({state,versions,theme:theme.value}))
    else if(remove) localStorage.removeItem(key)
  }catch{notify('Cihaz kaydı güncellenemedi. Tarayıcı depolama ayarlarını kontrol et.')}
}
function applyTheme(){
  document.documentElement.dataset.theme=theme.value==='auto'?(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'):theme.value
}
matchMedia('(prefers-color-scheme:dark)').onchange=applyTheme
theme.onchange=()=>{applyTheme();save()}
keep.onchange=()=>{notify(keep.checked?'Plan ve sürümler bu tarayıcıya kaydediliyor.':'Yalnız bellekte. Sekmeyi kapatınca veriler silinir.');save(!keep.checked)}
$('erase').onclick=()=>{
  if(!confirm('Planı, sürümleri ve cihaz kaydını silmek istiyor musun?')) return
  state=blank();versions=[];selected=[];choices=[];entry.replaceChildren();entry.onsubmit=null
  theme.value='auto';keep.checked=false;applyTheme();page=0
  notify('Veriler temizlendi.');save(true);render()
}
$('sample').onclick=()=>{
  if((state.home.length||state.away.length)&&!confirm('Mevcut çalışma kurgusal örnekle değiştirilsin mi? Kayıtlı sürümler korunur.'))return
  entry.replaceChildren();entry.onsubmit=null
  state=example();page=0;update('Örnek yüklendi. Eşleştirme bölümünde önerileri inceleyebilirsin.')
}
const btn=(action,text,primary=false,context='')=>`<button type="button"${context?' aria-label="'+esc(text+' · '+context)+'"':''} data-do="${action}" class="${primary?'primary':''}">${esc(text)}</button>`
const field=(name,label,value='',type='text',attrs='required')=>`<label class="field">${label}<input name="${name}" type="${type}" value="${esc(value)}" ${attrs}></label>`
const area=(id,label,value='',attrs='')=>`<label>${label}<textarea id="${id}" name="${id}" ${attrs}>${esc(value)}</textarea></label>`
const row=html=>`<div class="row">${html}</div>`
const listText=list=>esc(list.map(describe).join(' + '))
const groupName=g=>esc(g.home.join(' + ')+' ↔ '+g.away.join(' + '))
const check=(name,i,label)=>`<label><input type="checkbox" name="${name}" value="${i}"><span>${label}</span></label>`
const checked=name=>[...view.querySelectorAll('input[name="'+name+'"]:checked')].map(x=>+x.value)
function courses(){
  return '<div class="grid">'+sides.map(side=>{
    const list=state[side]
    return `<section><h2>${titles[side]} · Tablo ${side==='home'?'B':'A'}</h2>
    <p>${list.length} ders · ${total(list)} AKTS</p>
    <div class="actions">${btn('add '+side,'＋ Ders ekle',true)}${btn('paste '+side,'Tablo yapıştır')}</div>
    ${list.length?list.map((c,i)=>row(`<strong>${esc(describe(c))}</strong><p>${c.credits} AKTS · ${esc(c.term)} · ${esc(c.extra)}</p>
    <div class="actions">${btn('edit '+side+' '+i,'Düzenle')}${btn('remove '+side+' '+i,'Sil')}${c.url?`<a href="${esc(c.url)}" target="_blank" rel="noreferrer">Katalog ↗</a>`:''}</div>`)).join(''):
    `<p class="empty">${side==='home'?'Tanınmasını istediğin dersleri ekle.':'Yurt dışında almayı düşündüğün dersleri ekle.'}</p>`}</section>`
  }).join('')+'</div>'+rules()
}
function edit(side,index,paste){
  const c=state[side][index]||{}, home=side==='home'
  entry.className='stack'
  entry.innerHTML=`<h2>${titles[side]} · ${paste?'Tablo yapıştır':c.code?'Dersi düzenle':'Ders ekle'}</h2>`+
    (paste?`<p>Sekme veya noktalı virgülle ayır. Son ${home?'sütun':'iki sütun'} isteğe bağlı.</p>`+
      area('bulk','Kod · Ad · AKTS · Dönem · '+(home?'Zorunlu/Seçmeli · İçerik':'Dil · İçerik · Katalog bağlantısı'),'','required'):
      field('code','Ders kodu',c.code)+field('name','Ders adı',c.name)+
      '<div class="grid">'+field('credits','AKTS',c.credits,'text','required inputmode="decimal"')+field('term','Dönem',c.term||'Bahar')+'</div>'+
      (home?`<label class="field">Ders türü<select name="extra"><option>Zorunlu</option><option ${c.extra?.toLocaleLowerCase('tr')==='seçmeli'?'selected':''}>Seçmeli</option></select></label>`:field('extra','Öğretim dili',c.extra))+
      area('content','İçerik / öğrenme çıktıları (isteğe bağlı)',c.content)+(home?'':field('url','Katalog bağlantısı (isteğe bağlı)',c.url,'url','')))+
    '<p role="alert" class="warn"></p><div class="actions"><button class="primary">Kaydet</button>'+btn('close','Vazgeç')+'</div>'
  entry.querySelector('[data-do=close]').onclick=()=>editor.close()
  entry.onsubmit=e=>{
    e.preventDefault()
    try{
      const values=[...new FormData(entry).values()]
      const list=state[side]
      if(paste) list.push(...parse(values[0],side,list))
      else{
        const next=course(values,side)
        if(list.some(item=>item!==c&&item.code.toLocaleLowerCase('tr')===next.code.toLocaleLowerCase('tr'))) throw Error('Bu kod zaten kayıtlı.')
        if(c.code){
          list[index]=next
          for(const g of state.groups) g[side]=g[side].map(code=>code===c.code?next.code:code)
        }else list.push(next)
      }
      editor.close();update('Ders listesi güncellendi.')
    }catch(error){entry.querySelector('[role=alert]').textContent=error.message}
  }
  editor.onclose=()=>{entry.replaceChildren();entry.onsubmit=null}
  editor.showModal()
}
function rules(){
  const r=state.rules
  return `<details><summary>AKTS ayarları · ±${r.tolerance} grup toleransı, ${r.target} dönem hedefi, ${r.min} alt sınır</summary>
  <p>Değerler temsilî. Bölüm kuralına göre ayarla ve Erasmus koordinatörüne doğrulat.</p>
  <form class="stack" id="rules">${[['tolerance','Grup toleransı'],['target','Dönem hedefi'],['min','Alt sınır']].map(([k,label])=>field(k,label,r[k],'text','required inputmode="decimal"')).join('')}<button>Ayarları uygula</button></form></details>`
}
const approved=()=>state.groups.map(g=>resolve(state,g))
function totals(){
  return '<section><h2>Onaylanan dönem toplamları</h2>'+sides.map(side=>{
    const unused=free(state,side)
    return row('<strong>'+titles[side]+'</strong>'+
      (periods(approved().flatMap(g=>g[side]),state.rules).map(p=>`<p class="${p.below?'warn':''}">${esc(p.term)} · ${p.credits} AKTS · Hedeften fark ${signed(p.gap)}${p.below?' · Alt sınırın altında':''}</p>`).join('')||'<p>0 AKTS</p>')+
      (unused.length?`<p class="warn">${side==='home'?'Tanıma planı eksik':'Tanınmayan aday dersler'} · ${esc(unused.map(c=>c.code).join(', '))}</p>`:''))
  }).join('')+'</section>'
}
function selection(){
  return sides.map(side=>checked(side).map(i=>state[side][i]))
}
function preview(){
  const [a,b]=selection(), result=balance(a,b,state.rules.tolerance)
  if(!a.length||!b.length){
    $('balance').textContent='Farkı görmek için iki taraftan da ders seç.'
    return
  }
  $('balance').textContent='Ev '+total(a)+' / Karşı '+total(b)+' AKTS · Fark '+signed(result.diff)+(result.ok?' · Tolerans içinde':' · Tolerans dışı')
}
function suggestions(c,available){
  const [best,...others]=suggest(c,available,state.rules.tolerance).map((s,i)=>{
    const id=choices.push([[c],s.away])-1
    const context=c.code+' ↔ '+s.away.map(a=>a.code).join(' + ')
    const common=i?s.common:s.common.slice(0,3)
    return row(`<strong>${listText(s.away)}</strong><p>${total(s.away)} AKTS · Fark ${signed(s.diff)} · ${summary(s)}</p>
      <p>Ortak kavramlar · ${esc(common.join(', ')||'Yok')}</p>
      <div class="actions">${i?'':btn('quick '+id,'Bu eşleştirmeyi onayla',true,context)}${btn('pick '+id,'Seçime taşı',false,context)}</div>`)
  })
  return `<article><h3>${esc(describe(c))} · ${c.credits} AKTS</h3>${best}${others.length?'<details><summary>Diğer öneriler ('+others.length+')</summary>'+others.join('')+'</details>':''}</article>`
}
function matching(){
  const available=free(state,'away')
  return rules()+`<section><h2>Yeni eşleştirme</h2><p>Her iki taraftan bir veya daha fazla ders seç. Yalnız onayladığın gruplar tablolara girer.</p>
    <div class="grid">${sides.map(side=>'<div><h3>'+titles[side]+'</h3>'+ (free(state,side).map(c=>check(side,state[side].indexOf(c),esc(describe(c))+' · '+c.credits+' AKTS · '+esc(c.term))).join('')||'Bekleyen ders yok.')+'</div>').join('')}</div>
    <p id="balance" aria-live="polite"></p>${area('note','Koordinatöre not (isteğe bağlı)')}${btn('approve','Seçimi onayla',true)}</section>
    <section><h2>Otomatik öneriler</h2><p>Ad, içerik ve AKTS farkına göre en fazla üç seçenek. İkili seçenekler aynı dönemde ve tolerans içinde olmalı.</p>
    ${available.length&&free(state,'home').length?free(state,'home').map(c=>suggestions(c,available)).join(''):'Her iki listede de eşleşmemiş ders gerekli.'}</section>`+
    totals()+`<section><h2>Onaylanan gruplar</h2>${state.groups.map((g,i)=>{
      const r=resolve(state,g),b=balance(r.home,r.away,state.rules.tolerance)
      return row(check('ai',i,groupName(g))+`<p>${total(r.home)} / ${total(r.away)} AKTS · Fark ${signed(b.diff)} · ${b.ok?'Tolerans içinde':'Tolerans dışı'}</p><p>${esc(g.note)}</p>`+btn('unmatch '+i,'Eşleştirmeyi kaldır'))
    }).join('')||'Henüz onaylanan grup yok.'}</section>`+(state.groups.length?`<section><h2>Claude ile karşılaştır (isteğe bağlı)</h2><p>Yukarıdan grupları işaretle. Kişisel bilgi içeren ders metinlerini önce düzenle. Yalnız içerik veya eksikse ders adı kullanılır.</p>${btn('prompt','İstemi önizle')}<div id="assistant"></div></section>`:'')
}
const rows=()=>report(approved(),state.rules.tolerance)
const noGroups='<p class="empty">Önce Eşleştirme’de en az bir grubu onayla.</p>'
function presentation(){
  if(!state.groups.length)return '<section><h2>Sunum ve LA</h2>'+noGroups+'</section>'
  const [head,...body]=rows()
  return `<section><h2>Koordinatör için eşleştirmeler</h2>
    <p class="actions no-print">${btn('print','Yazdır · A4',true)}${btn('csv','CSV indir')}${btn('md','Markdown indir')}</p>
    <table><thead><tr>${head.map(h=>'<th scope="col">'+h+'</th>').join('')}</tr></thead>
    <tbody>${body.map(r=>'<tr>'+r.map((v,i)=>`<td data-label="${head[i]}">${esc(v)}</td>`).join('')+'</tr>').join('')}</tbody></table>
    </section>`+totals()+
    '<div class="grid no-print">'+['away','home'].map(side=>`<section><h2>LA Tablo ${side==='away'?'A':'B'} · ${titles[side]}</h2>${area(side,'Kod · Ad · Dönem · AKTS',la(approved().flatMap(g=>g[side])),'readonly')}${btn('copy '+side,'Satırları kopyala')}</section>`).join('')+'</div>'
}
function historyPage(){
  const options=index=>versions.map((v,i)=>`<option value="${i}" ${i===index?'selected':''}>${i+1}. ${esc(v.name)}</option>`).join('')
  return `<section><h2>Değişiklik kaydı · During the Mobility</h2><p>İlk planı ve her değişiklikten sonraki planı ayrı kaydet. Cihazda saklamazsan kayıtlar sekmeyle birlikte kapanır.</p>
    ${state.groups.length?`<form class="stack" id="snapshot">${field('version','Sürüm adı','Plan '+(versions.length+1))}<button class="primary">Yeni sürüm kaydet</button></form>`:noGroups}</section>`+
    (versions.length<2?(state.groups.length?'Karşılaştırma için iki sürüm kaydet.':''):`<section><div class="grid"><label>Önce<select id="before">${options(versions.length-2)}</select></label><label>Sonra<select id="after">${options(versions.length-1)}</select></label></div><div id="diff" aria-live="polite"></div></section>`)
}
function diff(){
  const d=changes(versions[$('before').value].state,versions[$('after').value].state)
  $('diff').innerHTML=['added','removed'].map(k=>row('<h3>'+(k==='added'?'Eklenenler':'Çıkarılanlar')+'</h3>'+(d[k].map(x=>'<p>'+esc(x)+'</p>').join('')||'Yok'))).join('')
}
function render(){
  choices=[];selected=[]
  $('subtitle').textContent=state.title||'Dersleri ekle, eşleştirmeleri onayla ve koordinatörünle paylaş.'
  $('nav').innerHTML=tabs.map((t,i)=>`<button data-do="page ${i}" ${page===i?'aria-current="page"':''}>${t}</button>`).join('')
  view.innerHTML=[courses,matching,presentation,historyPage][page]()
  if($('balance')) preview()
  if($('diff')) diff()
}
function update(message){
  notify(message);save();render()
}
view.onsubmit=e=>{
  e.preventDefault()
  const data=new FormData(e.target)
  if(e.target.id==='rules'){
    try{state.rules=parseRules(Object.fromEntries(data))}
    catch(error){return notify(error.message)}
    update('Temsilî ayarlar güncellendi.')
  }else{
    const name=data.get('version').trim()
    if(!name)return notify('Sürüm adı gir.')
    versions.push({name,state:structuredClone(state)})
    update('Sürüm kaydedildi.')
  }
}
view.oninput=e=>{
  if(e.target.id==='response') $('result').replaceChildren()
}
view.onchange=e=>{
  if(page===1){
    if(e.target.name==='ai') $('assistant').replaceChildren()
    else preview()
  }
  if(page===3&&$('diff')) diff()
}
function showPrompt(){
  selected=checked('ai').map(i=>resolve(state,state.groups[i]))
  if(!selected.length)throw Error('Önce onaylanan grupları işaretle.')
  const text=buildPrompt(selected),url=link(text)
  $('assistant').innerHTML=area('prompt','İstem önizlemesi',text,'readonly')+
    '<p>Bağlantıyı açarsan istem Claude’a gönderilir ve tarayıcı geçmişinde görünebilir. Kendi Claude hesabını kullan.</p>'+
    (url?`<a href="${esc(url)}" target="_blank" rel="noreferrer">Claude’da aç ↗</a>`:btn('copy prompt','Kopyala ve yeni sohbete yapıştır'))+
    area('response','Claude JSON yanıtı')+btn('validate','Alıntıları doğrula')+'<div id="result" role="status"></div>'
}
function verify(){
  $('result').replaceChildren()
  try{
    $('result').innerHTML=validate($('response').value,selected).map(r=>row('<h3>Grup '+r.grup+'</h3>'+
      r.konular.map(k=>`<p class="${k.missing.length?'warn':''}">Ev · ${esc(k.ev||'—')} / Karşı · ${esc(k.karsi||'—')} — ${k.missing.length?'Kaynakta bulunamadı ('+k.missing.join(', ')+')':'Alıntılar kaynakta var'}</p>`).join('')+
      '<h3>Koordinatöre sorular</h3>'+r.sorular.map(q=>'<p>'+esc(q)+'</p>').join(''))).join('')
  }catch(error){$('result').textContent=error.message}
}
function download(type){
  const data=type==='csv'?'\uFEFF'+csv(rows()):markdown(rows())
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([data],{type:'text/'+(type==='csv'?'csv':'markdown')+';charset=utf-8'}))
  a.download='eslestirmeler.'+type
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
document.addEventListener('click',async e=>{
  const action=e.target.closest('[data-do]')?.dataset.do
  if(!action)return
  const [op,arg,index]=action.split(' ')
  try{
    switch(op){
      case 'page':
        page=+arg;notify('');render();$('nav').children[page].focus();break
      case 'edit': case 'add': case 'paste':edit(arg,index,op==='paste');break
      case 'remove':{
        const c=state[arg][index]
        if(!confirm(c.code+' ve varsa bağlı eşleştirmesi silinsin mi?'))return
        state.groups=state.groups.filter(g=>!g[arg].includes(c.code))
        state[arg].splice(index,1);update('Ders silindi.');break
      }
      case 'pick':
        sides.forEach((side,i)=>view.querySelectorAll('input[name="'+side+'"]').forEach(el=>el.checked=choices[arg][i].includes(state[side][el.value])))
        $('note').value=''
        preview();$('note').focus();break
      case 'quick': case 'approve':{
        const [home,away]=(op==='quick'?choices[arg]:selection()).map(list=>list.map(c=>c.code))
        state.groups=approve(state,home,away,op==='quick'?'':$('note').value)
        update('Eşleştirme onaylandı.');break
      }
      case 'unmatch':state.groups.splice(+arg,1);update('Eşleştirme kaldırıldı.');break
      case 'prompt':showPrompt();break
      case 'validate':verify();break
      case 'csv':case 'md':download(op);break
      case 'print':window.print();break
      case 'copy':
        $(arg).select()
        try{await navigator.clipboard.writeText($(arg).value);notify('Panoya kopyalandı.')}
        catch{notify('Metin seçildi. Kopyala komutunu kullan.')}
    }
  }catch(error){notify(error.message);$('status').scrollIntoView({block:'center'})}
})
applyTheme()
render()
if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>notify('Çevrimdışı önbellek kurulamadı.'))
