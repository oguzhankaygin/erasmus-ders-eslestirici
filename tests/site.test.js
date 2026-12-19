import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync,readdirSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const read=file=>readFileSync('docs/'+file,'utf8')
const html=read('index.html'), app=read('app.js')
test('HTML kimlikleri tekil ve uygulamada kullanılıyor',()=>{
  const ids=[...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1])
  assert.equal(ids.length,new Set(ids).size)
  for(const id of ids)assert.ok(app.includes("$('"+id+"')"),id)
})
test('manifest ve ikon boyutları',()=>{
  const manifest=JSON.parse(read('manifest.webmanifest'))
  assert.equal(manifest.lang,'tr')
  assert.equal(manifest.start_url,'./')
  assert.match(manifest.theme_color,/^#[a-f0-9]{6}$/i)
  for(const n of [192,512]){
    const icon=manifest.icons.find(i=>i.sizes===n+'x'+n)
    const bytes=readFileSync('docs/'+icon.src)
    assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[n,n])
  }
})
function worker(){
  const events={},deleted=[]
  let assets
  const cache={addAll:list=>{assets=Array.from(list)},match:async()=> 'offline'}
  const caches={open:async()=>cache,keys:async()=>['erasmus-ders-eslestirici-old','other'],delete:k=>deleted.push(k)}
  const self={registration:{scope:'https://example.org/app/'},clients:{claim(){}},addEventListener:(k,fn)=>events[k]=fn}
  runInNewContext(read('sw.js'),{self,caches})
  return {events,deleted,assets:()=>assets}
}
test('kurulumda tüm statik dosyalar ve modüller önbellekte',async()=>{
  const w=worker()
  let ready
  w.events.install({waitUntil:p=>ready=p})
  await ready
  for(const path of w.assets())assert.ok(statSync('docs/'+path).isFile()||path==='./')
  for(const file of readdirSync('docs',{recursive:true})){
    if(file!=='sw.js'&&statSync('docs/'+file).isFile())assert.ok(w.assets().includes('./'+file),file)
  }
})
test('yalnız uygulamanın eski önbelleği silinir',async()=>{
  const w=worker()
  let ready
  w.events.activate({waitUntil:p=>ready=p})
  await ready
  assert.deepEqual(w.deleted,['erasmus-ders-eslestirici-old'])
})
test('çevrimdışı istek ağ olmadan önbellekten döner',async()=>{
  const w=worker()
  let result
  w.events.fetch({request:{method:'GET',url:'https://example.org/app/'},respondWith:p=>result=p})
  assert.equal(await result,'offline')
})
test('bellekte çalışma, isteğe bağlı kayıt ve silme',async t=>{
  const storage=new Map(), elements=new Map()
  const element=id=>{
    if(!elements.has(id))elements.set(id,{dataset:{},querySelectorAll(){return []},replaceChildren(){},children:Array.from({length:4},()=>({focus(){}}))})
    return elements.get(id)
  }
  let click
  const mocks={
    document:{documentElement:element('html'),getElementById:id=>html.includes('id="'+id+'"')||element('view').innerHTML?.includes('id="'+id+'"')?element(id):null,addEventListener:(_,fn)=>click=fn},
    localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
    matchMedia:()=>({matches:false}),confirm:()=>true
  }
  for(const [key,value] of Object.entries(mocks)){
    const prior=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{value,configurable:true})
    t.after(()=>prior?Object.defineProperty(globalThis,key,prior):delete globalThis[key])
  }
  storage.set('erasmus-plan-v1',JSON.stringify({versions:[],state:{home:null}}))
  await import('../docs/app.js')
  assert.match(element('status').textContent,/okunamadı/)
  assert.match(element('view').innerHTML,/0 ders/)
  assert.ok(!element('keep').checked)
  storage.set('erasmus-plan-v1','başka sekmenin kaydı')
  element('sample').onclick()
  assert.equal(storage.get('erasmus-plan-v1'),'başka sekmenin kaydı')
  storage.clear()
  assert.match(element('view').innerHTML,/BLM202/)
  assert.equal(storage.size,0)
  element('keep').checked=true
  element('keep').onchange()
  assert.equal(JSON.parse([...storage.values()][0]).state.away.length,9)
  const action=op=>click({target:{closest:()=>({dataset:{do:op}})}})
  const markup=()=>element('view').innerHTML
  for(const page of [2,3]){
    await action('page '+page)
    assert.match(markup(),/Önce Eşleştirme’de en az bir grubu onayla/)
    assert.doesNotMatch(markup(),/Yeni sürüm kaydet|CSV indir/)
  }
  await action('page 1')
  assert.match(element('balance').textContent,/iki taraftan/)
  assert.equal(markup().match(/>Bu eşleştirmeyi onayla</g).length,6)
  const first=markup().split('<article>')[1].split('<details>')[0]
  assert.match(first,/aria-label="Bu eşleştirmeyi onayla · BLM202 ↔ CS211"/)
  assert.match(first,/CS211.*%[0-9]+/)
  assert.equal(first.split('Ortak kavramlar · ')[1].split('</p>')[0].split(', ').length,3)
  element('view').innerHTML+='<div id="result"></div>'
  element('result').replaceChildren=()=>{element('result').textContent=''}
  element('result').textContent='eski sonuç'
  element('view').oninput({target:{id:'response'}})
  assert.equal(element('result').textContent,'')
  element('note').value='başka seçim'
  await action('quick 6')
  const saved=()=>JSON.parse([...storage.values()][0]).state
  assert.deepEqual(saved().groups,[{home:['BLM206'],away:['DB201','DB202'],note:''}])
  assert.equal(markup().match(/>Bu eşleştirmeyi onayla</g).length,5)
  for(const [i,expected] of [[1,/Otomatik öneriler/],[2,/LA Tablo A/],[3,/Yeni sürüm kaydet/]]){
    await click({target:{closest:()=>({dataset:{do:'page '+i}})}})
    assert.match(element('view').innerHTML,expected)
  }
  await action('page 0')
  await action('remove away 2')
  assert.deepEqual(saved().groups,[])
  await action('page 2')
  assert.doesNotMatch(markup(),/DB201/)
  element('sample').onclick()
  assert.equal(saved().away.length,9)
  element('keep').checked=false
  element('keep').onchange()
  assert.equal(storage.size,0)
  element('keep').checked=true
  element('keep').onchange()
  assert.equal(storage.size,1)
  element('erase').onclick()
  assert.equal(storage.size,0)
  assert.doesNotMatch(element('view').innerHTML,/BLM202/)
})
