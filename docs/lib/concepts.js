const terms = `türev:derivative
integral:integral
olasılık:probability
istatistik:statistics
dağılım:distribution
örneklem:sample
ortalama:mean
varyans:variance
regresyon:regression
korelasyon:correlation
hipotez:hypothesis
matris:matrix
vektör:vector
denklem:equation
fonksiyon:function
doğrusal cebir:linear algebra
limit:limit
mantık:logic
küme:set
graf:graph
ağaç:tree
yığın:stack
kuyruk:queue
bağlı liste:linked list
dizi:array
arama:search
sıralama:sorting
karmaşıklık:complexity
özyineleme:recursion
veri yapıları:data structures
algoritma:algorithm
programlama:programming
nesne:object
sınıf:class
kalıtım:inheritance
çok biçimlilik:polymorphism
yazılım:software
donanım:hardware
mühendislik:engineering
gereksinim:requirement
test:test
tasarım:design
mimari:architecture
veritabanı:database
veri tabanı:database
sorgu:query
ilişki:relation
ilişkisel:relational
normalizasyon:normalization
işlem:transaction
indeks:index
işletim sistemi:operating system
süreç:process
bellek:memory
zamanlama:scheduling
eşzamanlılık:concurrency
kilitlenme:deadlock
dosya:file
bilgisayar:computer
ağ:network
protokol:protocol
yönlendirme:routing
güvenlik:security
şifreleme:encryption
iletişim:communication
yapay zeka:artificial intelligence
makine öğrenmesi:machine learning
derin öğrenme:deep learning
sınıflandırma:classification
kümeleme:clustering
sinir ağı:neural network
veri:data
yapı:structure
model:model
görüntü:image
işleme:processing
sinyal:signal
devre:circuit
akım:current
gerilim:voltage
direnç:resistance
elektrik:electricity
elektronik:electronics
güç:power
enerji:energy
kuvvet:force
hareket:motion
ivme:acceleration
hız:velocity
kütle:mass
dalga:wave
ışık:light
optik:optics
mekanik:mechanics
ısı:heat
sıcaklık:temperature
basınç:pressure
akışkan:fluid
termodinamik:thermodynamics
malzeme:material
üretim:production
kontrol:control
ölçüm:measurement
deney:experiment
kimya:chemistry
fizik:physics
biyoloji:biology
hücre:cell
genetik:genetics
molekül:molecule
tepkime:reaction
çevre:environment
ekoloji:ecology
sürdürülebilirlik:sustainability
ekonomi:economics
iktisat:economics
işletme:business
yönetim:management
finans:finance
muhasebe:accounting
pazarlama:marketing
satış:sales
piyasa:market
talep:demand
arz:supply
fiyat:price
maliyet:cost
gelir:income
kar:profit
bütçe:budget
yatırım:investment
risk:risk
strateji:strategy
proje:project
liderlik:leadership
örgüt:organization
davranış:behavior
psikoloji:psychology
sosyoloji:sociology
toplum:society
kültür:culture
etik:ethics
hukuk:law
siyaset:politics
tarih:history
eğitim:education
dil:language
araştırma:research
yöntem:method
analiz:analysis
nitel:qualitative
nicel:quantitative
anket:survey
göç:migration
medya:media
eşitsizlik:inequality
politika:policy
karar:decision
optimizasyon:optimization
çizge:graph`.split('\n').map(row => row.split(':'))

const normalize = s => s.toLowerCase().replaceAll('ı','i').normalize('NFD').replace(/\p{M}/gu,'')
export function stemTR(word) {
  const root=normalize(word)
  const plural=root.match(/^(.{2,}?)(?:lar|ler)(?:i|in|ini|inin|indan|den|dan|de|da|imiz|imizdan)?$/)
  if(plural) return plural[1]
  return root
    .replace(/^(.{3,}?)(?:inin|ini|den|dan|nin|si|i)$/, '$1')
}
export function stemEN(word) {
  return normalize(word).replace(/ies$/, 'y').replace(/sses$/, 'ss')
    .replace(/^(.{3,}?)(?:ing|ed|(?<!s)s)$/, '$1').replace(/([mn])\1$/, '$1')
}
const vocabulary = new Map(), stems = new Map(), labels = new Map()
for (const [tr,en] of terms) {
  if (!labels.has(en)) labels.set(en, tr+' / '+en)
  for (const [phrase,stem] of [[tr,stemTR],[en,stemEN]]) {
    vocabulary.set(normalize(phrase),en)
    stems.set(phrase.split(' ').map(stem).join(' '),en)
  }
}
for(const [key,en] of stems) if(!vocabulary.has(key)) vocabulary.set(key,en)
const stop = new Set('ve ile veya bir icin bu ders dersin temel giris konular olarak uzerine the a an of and or is in on for with to this course introduction basic students will be are by from'.split(' '))
export function concepts(text) {
  const words = normalize(text).match(/[a-z0-9]+/g) || []
  const result = new Set()
  for (let i=0;i<words.length;i++) {
    if(stop.has(words[i]) || words[i].length<2) continue
    for(let n=Math.min(2,words.length-i);n;n--) {
      const part=words.slice(i,i+n)
      const key=[part.join(' '),part.map(stemTR).join(' '),part.map(stemEN).join(' ')].map(k=>vocabulary.get(k)).find(Boolean)
      if(key || n===1) {
        result.add(key || stemEN(words[i]))
        i+=n-1
        break
      }
    }
  }
  return result
}
export function compare(home,away) {
  const namesOnly=[...home,...away].some(c=>!c.content?.trim())
  const extract=list=>new Set(list.flatMap(c=>[...concepts(c.name),...(namesOnly?[]:concepts(c.content))]))
  const a=extract(home), b=extract(away)
  const common=[...a].filter(k=>b.has(k)).map(k=>labels.get(k)||k)
  return {namesOnly,common,score:Math.round(100*common.length/(new Set([...a,...b]).size||1))}
}
