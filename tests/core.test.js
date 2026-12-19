import test from 'node:test'
import assert from 'node:assert/strict'
import {example} from '../docs/lib/example.js'
import {parseRules,restorePlan,parse,total,periods,approve,free,resolve,balance,suggest,changes} from '../docs/lib/model.js'
import {stemTR,stemEN,compare,concepts} from '../docs/lib/concepts.js'
import {report,csv,markdown,la} from '../docs/lib/output.js'
import {validate,prompt,link} from '../docs/lib/claude.js'

const state=example(),{home,away}=state
const record='C1;Algoritma;4,5;Güz;Seçmeli'
test('başlık ve virgüllü kredi',()=>assert.equal(parse('Ders kodu;Ad;AKTS;Dönem;Tür\r\n'+record,'home')[0].credits,4.5))
test('sekmeler ve boş içerik',()=>assert.equal(parse('X\tLab\t2\tBahar\tEN\t\thttps://example.org','away')[0].url,'https://example.org'))
test('tırnaklı hücre ve satır sonu',()=>assert.equal(parse(record+';"A; ""B""\nC"','home')[0].content,'A; "B"\nC'))
test('bozuk tablo reddedilir',()=>{
  for(const value of ['','a;d',record+';"',record.replace('4,5','-1'),record.replace('4,5','2a'),record.replace('Seçmeli','?')])assert.throws(()=>parse(value,'home'))
})
test('tekrar kontrolü',()=>{
  assert.throws(()=>parse(record+'\n'+record,'home'),/2. satır/)
  assert.throws(()=>parse(record,'home',parse(record,'home')))
})
test('çalıştırılabilir bağlantı reddedilir',()=>assert.throws(()=>parse(record+';;javascript:alert(1)','away')))
test('örnek ders sayıları ve toplam',()=>assert.deepEqual([home.length,away.length,total(home),total([])],[6,9,30,0]))
test('küsurat yuvarlama',()=>assert.equal(total([{credits:.1},{credits:.2}]),.3))
test('negatif tolerans sınırı dahil',()=>assert.deepEqual(balance([home[2]],[away[2]]),{diff:-2,ok:true}))
test('pozitif fark sınır dışı',()=>assert.deepEqual(balance([away[2]],[home[2]],1),{diff:2,ok:false}))
test('dönemler ayrı değerlendirilir',()=>assert.deepEqual(periods([...home,{term:'Güz',credits:15}]),[
  {term:'Bahar',credits:30,gap:0,below:false},{term:'Güz',credits:15,gap:-15,below:true}
]))
test('ayarlanabilir alt sınır',()=>assert.equal(periods(home,{target:35,min:30})[0].below,false))
test('bir ev dersine iki karşı ders',()=>{
  const groups=approve(state,['BLM206'],['DB201','DB202'])
  const g=resolve(state,groups[0])
  assert.equal(total(g.home),total(g.away))
  assert.equal(free({...state,groups},'away').length,7)
  assert.equal(state.groups.length,0)
})
test('iki ev dersine tek karşı ders',()=>assert.equal(approve(state,['BLM202','BLM204'],['CS211'])[0].home.length,2))
test('boş, tekrarlı, bilinmeyen ve kullanılmış dersler',()=>{
  for(const codes of [[],['?'],['BLM202','BLM202']])assert.throws(()=>approve(state,codes,['CS211']))
  const groups=approve(state,['BLM202'],['CS211'])
  assert.throws(()=>approve({...state,groups},['BLM204'],['CS211']))
})
test('Türkçe çoğul ve iyelik',()=>assert.deepEqual(['Algoritmaların','ağaçlardan','ağlar'].map(stemTR),['algoritma','agac','ag']))
test('İngilizce çoğul ve fiil',()=>assert.deepEqual(['studies','classes','running','tested'].map(stemEN),['study','class','run','test']))
test('iki dilli kavramlar ve durak sözcükler',()=>{
  const s=compare([{name:'Veri yapıları ve türev',content:'Olasılık'}],[{name:'Data structures and derivatives',content:'Probability'}])
  assert.equal(s.score,100)
  assert.deepEqual(s.common,['veri yapıları / data structures','türev / derivative','olasılık / probability'])
})
test('yalnız ad ve boş metin',()=>{
  const s=compare([{name:'Türev'}],[{name:'Probability',content:'derivative'}])
  assert.equal(s.namesOnly,true)
  assert.equal(s.score,0)
  assert.equal(concepts('the ve').size,0)
})
test('ilk üç öneri ve ikili seçim',()=>{
  const result=suggest(home[2],away)
  assert.equal(result.length,3)
  assert.deepEqual(result[0].away.map(c=>c.code),['DB201','DB202'])
  assert.equal(state.groups.length,0)
})
test('farklı dönemler otomatik birleşmez',()=>assert.ok(suggest(home[2],[away[2],{...away[3],term:'Güz'}]).every(s=>s.away.length===1)))
test('sürüm farkı iki yönlü',()=>{
  const next=structuredClone(state)
  next.home[0].credits++
  next.groups=approve(next,['BLM202'],['CS211'])
  const diff=changes(state,next)
  assert.equal(diff.added.length,2)
  assert.equal(diff.removed.length,1)
  assert.deepEqual(changes(state,state),{added:[],removed:[]})
})
const groups=[{home:[home[0]],away:[away[0]],note:'gizli'}]
const response={grup:1,konular:[{ev:'linked lists',karsi:'quantum gravity'}],sorular:['Uygun mu?']}
test('uydurma alıntı yalnız kendi tarafında işaretlenir',()=>assert.deepEqual(validate(JSON.stringify([response]),groups)[0].konular[0].missing,['karsi']))
test('Claude şema denetimi',()=>{
  for(const r of [{...response,puan:100},{...response,grup:2},{...response,konular:[{ev:'a',karsi:'b',extra:1}]},{...response,sorular:5},null]) assert.throws(()=>validate(JSON.stringify([r]),groups))
  assert.throws(()=>validate('yanlış',groups))
})
test('istem not ve kimlik alanlarını dışarıda tutar',()=>{
  assert.doesNotMatch(prompt(groups),/gizli|BLM202/)
  assert.doesNotMatch(prompt([{home:[{content:'a@b.com 5551234567'}],away}]),/@|555123/)
})
test('URL kodlama ve uzun istem',()=>{
  assert.equal(link('a &'),'https://claude.ai/new?q=a%20%26')
  assert.equal(link('ü'.repeat(1000)),null)
})
test('CSV tırnak ve formül koruması',()=>assert.equal(csv([['a,"b"','=1','a\nb']]),'"a,""b""","\'=1","a\nb"'))
test('Markdown tablo kaçışları',()=>assert.equal(markdown([['A'],['a|b\n<x>']]),'| A |\n| --- |\n| a\\|b<br>&lt;x&gt; |'))
test('LA ve rapor sütunları',()=>{
  assert.equal(la([away[0]]),'CS211\tData Structures\tBahar\t6')
  assert.equal(report(groups,2)[1].length,6)
})
test('örnek planın altı ilk önerisi iki tabloyu da 30 AKTS yapar',()=>{
  const plan=example()
  for(const c of plan.home){
    const [choice]=suggest(c,free(plan,'away'))
    plan.groups=approve(plan,[c.code],choice.away.map(a=>a.code))
  }
  const matched=plan.groups.map(g=>resolve(plan,g))
  for(const side of ['home','away']){
    const list=matched.flatMap(g=>g[side])
    assert.equal(total(list),30)
    assert.equal(la(list).split('\n').length,side==='home'?6:7)
  }
  assert.deepEqual(free(plan,'away').map(c=>c.code),['SE220','BUS204'])
})
test('örneğin her ilk önerisi sözlükten ortak kavram üretir',()=>{
  for(const c of home) assert.ok(suggest(c,away)[0].common.some(x=>x.includes(' / ')),c.code)
})
test('Türkçe içerikte süreç ve işleme ayrı kavramlardır',()=>{
  const result=compare([{name:'Ders',content:'Süreçler, bellek ve zamanlama'}],[{name:'Course',content:'Process scheduling and memory'}])
  assert.equal(result.score,100)
  assert.ok(result.common.includes('süreç / process'))
  assert.deepEqual([...concepts('process processing')],['process','processing'])
  assert.deepEqual([...concepts('bağlı listeler, yığınlar ve kuyruklar')],['linked list','stack','queue'])
})
test('ad ve içerik sınırında yapay kavram oluşmaz',()=>{
  assert.equal(compare([{name:'Veri',content:'Yapıları'}],[{name:'Data structures',content:'the'}]).score,0)
})
test('AKTS ayarları virgülü kabul eder, geçersiz değerleri reddeder',()=>{
  assert.deepEqual(parseRules({min:'0',target:'30,50',tolerance:'0,01'}),{min:0,target:30.5,tolerance:.01})
  for(const value of [NaN,Infinity,-1,'','1e308','0.001',null])
    assert.throws(()=>parseRules({...state.rules,tolerance:value}))
  assert.throws(()=>parseRules({...state.rules,min:31}))
  assert.throws(()=>parseRules({min:0,target:0,tolerance:0}))
})
test('yerel kayıttan geçersiz değer, URL veya kopuk grup yüklenmez',()=>{
  assert.deepEqual(restorePlan(state),state)
  for(const patch of [{credits:'<img>'},{credits:Infinity},{url:'javascript:alert(1)'},{url:'https:///example.org'}])
    assert.throws(()=>restorePlan({...state,away:[{...away[0],...patch}]}))
  assert.throws(()=>restorePlan({...state,groups:[{home:['?'],away:['CS211']}]}))
})
test('başlıktan önce boş satır, gerçek KOD dersi ve tırnakta sekme',()=>{
  const data='\nKod;Ad;AKTS;Dönem;Tür\nKOD;"A\tB";2;Güz;Seçmeli'
  assert.equal(parse(data,'home')[0].name,'A\tB')
  assert.equal(parse(data.split('\n').at(-1),'home')[0].code,'KOD')
})
