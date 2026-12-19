# Erasmus Ders Eşleştirici

Erasmus+ Öğrenim Anlaşması için dersleri karşılaştıran, AKTS farklarını gösteren ve koordinatör sunumu hazırlayan çevrimdışı bir öğrenci aracıdır.

[Tarayıcıda kullan](https://oguzhankaygin.github.io/erasmus-ders-eslestirici/) — kurulum, hesap veya ücret gerekmez; veriler tarayıcınızdan çıkmaz.

## Kullanım

1. **Dersler** bölümünden elle ders ekleyin veya tablo yapıştırın. Denemek için **Kurgusal örneği yükle** ile iki kurgusal üniversite arasında bir bilgisayar mühendisliği öğrencisinin bahar planını açın.
2. **AKTS ayarları** altında bölümünüzle doğruladığınız değerleri girin. Aynı dönemi iki listede tutarlı adlandırın.
3. **Eşleştirme** bölümünde iki taraftan ders seçin veya öneriyi seçime taşıyın. Farkı kontrol edip isterseniz not yazın ve **Seçimi onayla** düğmesine basın. Bir ders tek grupta kullanılabilir. Değiştirmek için grubu kaldırıp yeniden kurun.
4. İsterseniz onaylanan grupları işaretleyip Claude istemini önizleyin. JSON dizisini kod bloğu olmadan geri yapıştırın. Kaynakta bulunamayan alıntıları ayrıca inceleyin.
5. **Sunum ve LA** bölümünde CSV veya Markdown indirin, A4 yatay yazdırın ya da Tablo A (karşı) ve B (ev) satırlarını kopyalayın. Satırlar sırasıyla kod, ad, dönem ve AKTS içerir.
6. **Sürümler** bölümünde ilk planı kaydedin. Hareketlilik sırasında dersleri değiştirdikten sonra yeni sürüm kaydedip öncekiyle karşılaştırın. Düzenlemeler eski satırın çıkarılması ve yeni satırın eklenmesi olarak görünür.

### Tablo biçimi

Sekme veya noktalı virgül kullanın. İlk sütunu “Kod” olan başlık satırı isteğe bağlıdır. Ayraç veya satır sonu içeren hücreleri çift tırnakla çevreleyin. Hücre içindeki çift tırnağı iki kez yazın. AKTS için virgül veya noktayla iki ondalık basamağa kadar değer girilebilir.

Ev kurumu örneği (son sütun isteğe bağlı)

```text
Kod;Ad;AKTS;Dönem;Tür;İçerik
BLM202;Veri Yapıları;6;Bahar;Zorunlu;Ağaçlar ve bağlı listeler
```

Karşı kurum örneği (son iki sütun isteğe bağlı)

```text
Kod;Ad;AKTS;Dönem;Dil;İçerik;Katalog
CS211;Data Structures;6;Bahar;English;Trees and linked lists;https://example.org/CS211
```

## Veri ve gizlilik

Varsayılan çalışma alanı bellektedir. **Bu cihazda sakla** seçilirse plan, tema ve sürümler tarayıcının localStorage alanına yazılır. Ortak cihazlarda bu seçeneği kullanmayın. İşareti kaldırmak kalıcı kaydı siler. **Verilerimi sil** çalışma alanını da temizler. İndirilen dosyalar, pano ve tarayıcı geçmişi ayrıca yönetilir.

İlk başarılı çevrimiçi yükleme ve önbellek kurulumu sonrasında temel işlemler çevrimdışı çalışır. Uygulama sunucuya plan göndermez. Dış kataloglar ve isteğe bağlı Claude bağlantısı internet gerektirir. Claude bağlantısını açarsanız istem URL üzerinden üçüncü tarafa gider ve geçmişte kalabilir. Kendi ücretsiz Claude hesabınızı kullanabilirsiniz. Yaklaşık 6000 karakteri aşan URL yerine istemi elle kopyalayın. İstem yalnız ders içeriklerini veya eksikse adlarını kullanır. E-posta ve uzun numara maskelemesi tüm kişisel bilgileri tespit edemez. Önizlemeyi kontrol edin ve gerekirse önce ders metnini düzeltin.

## Sınırlamalar

- Basit ek kırpma, durak sözcükler ve yaklaşık 150 kavramlık sözlük kullanılır. Skor, ortak kavram sayısının birleşimdeki farklı kavram sayısına oranıdır. Bir grupta eksik içerik varsa yalnız adlar karşılaştırılır. Çeviri, bağlam ve kapsam hataları olabilir.
- En fazla üç öneri tek dersler ve aynı dönemden toleransa uyan ikililer arasından seçilir. Sıralamada her mutlak AKTS farkı için 5, ikililer için ayrıca 2 puan düşülür. Bunlar temsilî sıralama ağırlıklarıdır. Büyük kataloglarda ikili arama yavaşlayabilir.
- Yalnız onaylanan gruplar dönem hesabına ve LA satırlarına girer. AKTS farkı karşı kurum toplamından ev toplamı çıkarılarak hesaplanır. Aday derslerin eşleşmemiş olması ayrıca gösterilir.
- Claude kontrolü şemayı ve alıntıların ilgili metinde birebir bulunmasını sınar. Çıkarımların doğruluğunu veya ders denkliğini garanti etmez. Araç hukuki ya da resmî karar vermez.

## Gerekli bilgiler

Varsayılan grup toleransı ±2 AKTS, dönem hedefi 30 AKTS ve alt sınır 20 AKTS **temsilîdir**. Erasmus+ Programme Guide veya Türkiye Ulusal Ajansı için doğrulanmış kural olarak sunulmaz. Kurumunuzun Erasmus koordinatöründen ilgili başvuru yılı için aşağıdakileri doğrulatın.

- Dönem yükü, alt ve üst sınırlar, grup farkı, yuvarlama ve kredi dönüşümü
- Çoklu eşleştirme, zorunlu ve seçmeli ders tanıma şartları, içerik ve dil ölçütleri
- Güncel katalog, dersin açılacağı dönem, öğrenme çıktıları ve ön koşullar
- Tablo A ve B biçimi, gerekli belgeler, onaylar ve hareketlilik sırasındaki değişiklik tarihleri

## Testler

Node.js 22 ile `npm test` çalıştırın. Bağımlılık kurulumu gerekmez. GitHub Pages yayın kökü `docs/` dizinidir. Statik dosyalar değiştiğinde `sw.js` önbellek sürümünü artırın.

## Lisans

[MIT](LICENSE) © 2026 Oğuzhan Kaygın
