# Cletech LED Teklif Sistemi

Türkçe, tek kuruluş için çalışan teklif uygulaması. Yönetici ürünleri ekler, düzenler ve pasif yapabilir. Satış kullanıcısı aktif ürünlerin teknik bilgilerini görür. Her iki rol de müşteri ve proje bilgilerini, kullanım alanını, piksel aralığını ve hedef ölçüleri girerek kabinet yerleşimlerini karşılaştırabilir. Sonuç her zaman proje önizlemesidir.

## Ana sayfa ve proje arama

Girişten sonra **Proje merkezi** açılır. **Yeni proje oluştur** sihirbazı başlatır. En son güncellenen beş proje ana sayfada görünür. Bir projeyi seçince önizleme açılır. Buradan PDF indirebilir veya düzenlemeye geçebilirsiniz.

**Tüm projeleri gör** kayıtları yirmişer satır halinde gösterir. **Proje ara** arama kutusuna odaklanır ve hesabın erişebildiği tüm projeleri tarar. Proje, firma, yetkili, telefon, e-posta, konum, notlar, ürün, ölçü ve ekipman bilgileriyle arayabilirsiniz. Türkçe karakterler ve telefon numarası biçimleri eşleştirilir. Tutarları yalnızca yönetici arayabilir.

Başlık, giriş ve PDF için [Cletech logosunun](https://cletech.com.tr/images/cletech-logo.png) yerel kopyası kullanılır.

### CRM numaraları ve ek ekipman

**Projeler → Proje önizlemesi → Düzenle** yoluyla kayıtlı projede **CRM Teklif Numarası** ve **CRM Sipariş Numarası** bilgilerini girebilir veya güncelleyebilirsiniz. İki alan da isteğe bağlıdır. **Projeyi kaydet** ile kaydettikten sonra numaralardan biriyle arama yapabilirsiniz. Numaralar elle girilir. CRM ile otomatik veri alışverişi yapılmaz.

**Diğer giderler** adımında **Ekipman ekle** ile aynı ya da farklı modelleri ayrı satırlarda seçebilirsiniz. Proje başına en fazla 100 ekipman satırı, her satır için 1 ile 9.999 arasında adet girebilirsiniz. Dolu CRM alanları, tüm ekipman satırları ve adetleri önizlemede ve PDF’de görünür. Birim fiyatlar ve maliyetler yalnızca yöneticiye gösterilir.

## Kesintide proje kaydı

**Kaydedildi** durumu sunucu kaydı doğruladığında görünür. Geçici bağlantı sorunlarında uygulama, kayıt kimliğiyle güvenle tekrarlanabilen isteği bir kez daha gönderir. Yanıt alınamazsa sekmeyi açık tutun ve **Projeyi kaydet** düğmesini tekrar kullanın. Başka bir oturumda daha yeni bir sürüm kaydedildiyse uygulama onun üzerine yazmaz.

Oturum süresi dolduğunda aynı sekmede aynı hesapla tekrar giriş yaparak kaydedilmemiş projeye dönebilirsiniz. Kaydedilmemiş bilgiler yalnızca sekmenin belleğinde tutulur. Sekmeyi kapatmak, sayfayı yenilemek veya başka bir hesapla giriş yapmak bu bilgileri siler.

## Kullanıcı ve proje yönetimi

Sağ üstte hesap menüsündeki **Kullanıcı yönetimi** ile yönetici, Satış veya Yönetici yetkisi seçerek kullanıcı ekleyebilir. Kullanıcı adında 3–48 karakter, parolada 12–128 karakter kullanın. Her hesabın projeleri kendisine aittir. Kullanıcı silme işlemi oturumları kapatır. Projeleri veritabanında tutulur ve tekrar kullanılan aynı ada verilmez. Ana yönetici hesabı ve oturum açtığınız hesap silinemez.

Projeyi açıp **Projeyi sil** düğmesine basın. **Hayır** iptal eder, **Evet** projeyi kalıcı olarak siler. Sunucu proje sahibini ve güncelleme zamanını denetler.

## Kurulum ve çalıştırma

Canlıya geçiş, veri aktarımı ve yedekleme adımları için [kurulum rehberini](CANLI-KURULUM.md) kullanın.

Node.js 24 LTS ve npm gerekir. Proje klasöründe, yeni bir kurulum için çalıştırın.

```sh
npm ci
npm run setup
npm run build
npm start
```

Tarayıcıda [yerel uygulamayı](http://localhost:3000) açın. İlk kurulum `.env.local` dosyasına iki ayrı rastgele parolanın scrypt özetini yazar ve parolaları yalnız bir kez terminalde gösterir. Parolaları güvenli biçimde saklayın. Kullanıcı adı olarak ilk kurulumda **admin** veya **satis** girin. Kurulum komutu var olan dosyanın üzerine yazmaz. Geliştirme için `npm run dev` kullanılabilir. Üretim komutu 3000 portunda tüm ağ arayüzlerini dinler. Kurum içi erişimi güvenlik duvarı ve HTTPS ile sınırlayın.

### Hesaplar ve fiyatlar

Önizlemede de parola gerekir. **Yönetici (admin)** birim fiyatları, ürünleri ve gider tutarlarını yönetir. **Satış (satis)** teknik seçim yapabilir ve gider açıklaması ekleyebilir. Satış hesabı birim maliyetlere, yönetici projelerine veya fiyat düzenleme işlemine erişemez. Rol değişimi için çıkış yapıp diğer hesapla giriş yapın. Kaynak paketinde önizlemenin parolaları ve veritabanı bulunmaz. Kurulum komutu her yeni kurulumda farklı parolalar üretir.

Yönetici olarak **Fiyatlar** sekmesine girin. **LED ekran**, **Kontrolcüler**, **Şase ve işçilik** grupları arasında geçiş yapıp değerleri değiştirin ve **Fiyatları kaydet** düğmesine basın. Bir fiyatı silip boş kaydetmek o tutarı eksik olarak işaretler. Sıfır bilinçli olarak girilirse geçerli sayılır. Ondalık virgül veya nokta kabul edilir. Binlik ayırıcı girmeyin.

Başlangıç listesi `lib/initial-prices.server.ts` içinde bulunur. Kaynak paketi bu örnek tutarları içerir. İlk yönetici oturumunda 38 USD fiyatı ve 1 boş satır SQLite içindeki `unit_prices` tablosuna yazılır. Sonraki açılışlarda kayıtlı fiyatlar korunur. Aynı listeyi eşzamanlı değiştiren ikinci oturumun eski sürümü kaydetmesi engellenir. Değişiklikler kaydedilmiş projeler dahil tüm projelere uygulanır. Başka bir oturum aynı sırada açıksa güncel listeyi almak için yeniden yükleyin.

- İç mekânda LDI P1.86 ve P2.5 için verilen GOB fiyatları uygulanır. Teklifteki teknik veriler LDI referans ölçüleridir. GOB seçeneği ticari listeye dayanır.
- LDO ticari adları sırasıyla P2.97, P3.91, P4.81, P6.25, P7.8 ve P10.41 olarak girildi. Bu satırlar katalogdaki 2,97 / 3,906 / 4,807 / 6,25 / 7,8125 / 10,417 mm değerleriyle eşleşir. P7.8 fiyatı boş bırakıldı.
- **Ürünler → Katalog referansları** altında **Fiyat gir** düğmesi veya mevcut tutar üzerinden fiyat kaydedebilirsiniz. Katalogdan **Ekle** ile açılan ürün kartında da fiyat girebilirsiniz. Aynı referansa bağlı kartlar ve **Fiyatlar → LED ekran** bölümü ortak fiyatı kullanır. m² ve kabinet birimleri farklı hesaplanır. Seri, piksel aralığı veya kullanım alanı değiştirilirse ürün ayrı bir karta dönüşür.
- Bağımsız ürün kartında açık bir maliyet varsa o fiyat ve birim önceliklidir. Diğer durumlarda yalnızca seri, mekân ve piksel aralığı eşleşiyorsa liste kullanılır.
- Teklifler örnek hesaplamalardır. Ticari onay ve satış fiyatlandırması henüz yapılmaz.

### Hızlı deneme

1. **Yeni proje oluştur** düğmesine basın. **Sihirbaz** ekranında örnek müşteri ve proje adı girin.
2. **İç mekân** ve **Katalog referansları** üzerinden **1,25 mm** seçin.
3. Genişliğe 3000, yüksekliğe 2000 girip birimi mm olarak bırakın. **Yerleşimleri hesapla** düğmesine basın.
4. **LDI P1.25** için 5 × 4 seçin. Sonuç 20 kabinet, 3.200 × 1.920 mm, 6,144 m² ve 2.560 × 1.536 px olmalıdır.
5. **Projeyi kaydet** ile kaydedin. **Projeler** üzerinden tekrar açın. Kaydetmeden sayfayı yenilerseniz değişiklikler kaybolur.
6. **Ürünler → Katalog referansları → Ekle** bir kaynağın temel ölçülerini ürün formuna kopyalar. Resmî ürün kodunu kullanıcı girer. **Ürün ekle** ile boş kart da açabilirsiniz.

## Kaynak ve hesap kuralları

Ürün veritabanı boş başlar. [Cletech LED kataloğu](https://cletech.com.tr/product-category/led-displays) içindeki aşağıdaki altı teknik tablo, uygulamada ayrı bir başvuru listesi olarak yer alır. L1 ve XRL kapsam dışıdır. Üretici kataloğundaki değişiklikler otomatik eşitlenmez.

| Üretici sayfası | Kullanım | Kabinet (mm) | Seçenek |
| --- | --- | --- | ---: |
| [LDC](https://cletech.com.tr/product/ldc-series-cob-fine-pixel-pitch-indoor-led-display) | İç | 600 × 337,5 | 4 |
| [LDI](https://cletech.com.tr/product/ldi-series-modular-indoor-led-display) | İç | 640 × 480 | 4 |
| [LDH](https://cletech.com.tr/product/ldh-series-large-format-indoor-led-display) | İç | 1.000 × 500 | 6 |
| [LDU](https://cletech.com.tr/product/ldu-series-modular-indoor-led-display) | İç | 1.000 × 250 | 6 |
| [LDP](https://cletech.com.tr/product/ldp-series-modular-outdoor-led-display) | Dış | 960 × 960 | 6 |
| [LDO](https://cletech.com.tr/product/ldo-series-modular-outdoor-led-display) | Dış | 1.000 × 1.000 | 6 |

Referans gösteriminde seri ve teknik tablodaki piksel aralığı birleştirilir. Bunlar stok kodu veya satış onayı anlamına gelmez. Çözünürlük yalnızca tablonun açıkça belirttiği kabinet boyutuyla kullanılır. Kaynak listesine fiyat, diğer boyutlar veya tahmini değerler eklenmemiştir. Elle girilen teknik bilgilerin doğruluğundan yönetici sorumludur.

- `lib/cabinet-layout.ts` hedefi her eksende kabinet boyutuna böler. Aşağı ve yukarı yuvarlanmış pozitif sütun ve satır sayılarını eşleştirir. Yinelenen seçenekleri çıkarır. Bir kabinetten küçük hedefte en küçük seçenek bir kabinettir. Karışık boyutlu, döndürülmüş ve boşluklu dizilimler kapsam dışıdır.
- Adet sütun × satırdır. Gerçek genişlik ve yükseklik ilgili eksendeki adet × kabinet ölçüsüdür. Alan mm cinsinden iki gerçek ölçünün çarpımının 1.000.000’a bölümüdür. Toplam piksel çözünürlüğü her eksenin kabinet çözünürlüğü ve adedi ile hesaplanır. Piksel aralığından çözünürlük tahmini yapılmaz.
- Her üründe sıralama mutlak en ve boy farkları toplamına, eşitlikte daha düşük adede göre yapılır. Uygunluk önerisi veya mühendislik onayı verilmez. Kabinet boyutları eksikse seçenek üretilmez. Çözünürlük eksikse fiziksel hesap devam eder.
- Hedef ölçü sınırı eksen başına 1.000.000 mm, hassasiyet 0,0001 mm'dir. Ölçü alanlarında binlik ayırıcı kullanmayın. Ondalık virgül ve nokta kabul edilir.
- Projeler girdi ve seçimleri saklar. Tekrar açılırken sonuç güncel karttan hesaplanır. Boyut veya çözünürlük değişmişse dizilimi yeniden seçmek gerekir. Revizyon geçmişi, imzalı belge ve kesin teklif üretilmez.

### Ekranın teknik özellikleri ve görüntü oranı

- Altı ürün sayfasının 32 piksel aralığı için teknik tablolardaki sütunlar kontrol edildi. `lib/reference.ts` içinde ağırlık, parlaklık, yenileme hızı, ortalama ve azami güç ile mevcut IP değerleri bulunur. LDC ve LDI teknik tablolarında IP verilmemiştir. LDO, LDP ve LDU için IP sınıfı yalnızca modüle aittir. LDH için tabloda belirtilen IP43 kullanılır.
- Birden fazla seçenek varsa değerler eğik çizgiyle ayrılır. LDO P3.906 ve P4.807 için her güç değerinin toplamı ayrı hesaplanır. Parlaklık ve güç seçeneklerinin birbiriyle eşleştiği varsayılmaz.
- `lib/technical.ts` ortalama ve azami gücü W/m² değeri ile gerçek ekran alanını çarparak hesaplar. Ürün kartında W/kabinet seçilmişse doğrudan kabinet sayısıyla çarpar. Ortalama ve azami güç toplamları en yakın tam watt değerine yuvarlanır. Çarpımda kullanılan alan ve birim güç korunur. Süreye bağlı kWh hesabı yapılmaz. Ağırlık hesabına yalnızca kabinetler dahildir.
- Eksikleri tamamlamak için **Ürünler → Katalog referansları → Ekle** ile ürün kartı oluşturun. Birden fazla seçeneği olan alanları teyit edip doldurun, teknik kaynak URL’sini kontrol edin ve doğrulama kutusunu seçin. Sihirbazda **Kayıtlı ürünler** üzerinden bu kartı kullanın. Teknik alanlar değiştirildiğinde kutu temizlenir. Boş değerler PDF’de atlanır.
- Yatay veya kare ekranlarda 16:9, dikey ekranlarda 9:16 kullanılır. Kırmızı kesik çizgi fiziksel ekranın genişliğine, sarı çizgi yüksekliğine oturur. İki çerçeve de merkezlenir. Görüntünün dışarı taşan kısmı da görünür. Çizgiler fiyat ve kabinet hesabını değiştirmez.

## Kontrolcü ve aksesuar yönetimi

Yönetici hesabında **Fiyatlar → Kontrolcüler** altında **Yeni kontrolcü** ve **Yeni aksesuar** düğmeleri bulunur. Birim fiyat USD/adet olarak girilir. Listeye eklediğiniz cihazlarda kalem simgesini kullanarak teknik bilgileri değiştirebilirsiniz. Kayıtlı proje bağlantılarını korumak için cihazın adı ve türü sabit kalır.

Kontrolcü otomatik karşılaştırmasına katılmak için genişlik, yükseklik, toplam piksel kapasitesi, port sayısı, port başına piksel sınırı ve en az bir giriş bilgisi gerekir. Teknik bilgisi eksik bir modeli elle seçebilirsiniz. Uygunluğunu kurulumdan önce kontrol edin. Fiyatı boş olan modeller en ekonomik model önerisine girmez. Aksesuarları **Diğer giderler → Ekipman ekle** üzerinden adetle ekleyin.

## Kontrolcü, şase, montaj ve diğer giderler

Bir dizilim seçtikten sonra **Kontrolcü seç** ile devam edin. İlk açılışta **Esnek giriş** ve **Standart 8 bit / 60 Hz** seçilir. Bu seçenekle kaynak türü serbest kabul edilir. Bilinen bir giriş veya çalışma modu varsa seçin. Karşılaştırma ekranı güncellenir. Öneriyi teklife eklemek için modelin üzerine tıklayın. Giriş, profil veya yerleşim değişirse eski seçim temizlenir.

Önce toplam piksel, ekranın her iki ekseni, tam kabinetlerle gereken port sayısı ve giriş uyumu denetlenir. Sunucu birim fiyat listesine göre sıralama yapar. Satış hesabına cihazların tutarları gönderilmez. En düşük fiyatlı uygun model önerilir. Eşit fiyatta daha düşük kapasiteli, ardından daha az çıkışlı modele öncelik verilir. Boş fiyatlar öneri dışındadır. Bağlantı gereksinimi nedeniyle VX2000 Pro tek seçenekse ve ekran daha küçük bir VX ile sürülebiliyorsa giriş kontrolü istenir. Üst model ancak elle seçilebilir.

### NovaStar TB, MCTRL ve TU

[NovaStar teknik föyleri](https://www.novastar.tech/download/download.html?catid=7) üzerinden 24.12.2026 tarihinde kontrol edilen veriler ve ürün başına kaynak bağlantıları `lib/controller-matching.ts` dosyasındadır. Uygulamada **Teknik karşılaştırma ve kaynaklar** alanından ilgili föy açılabilir.

| Model | Hesaptaki piksel sınırı | Çıkış | Eksen sınırları (px) |
| --- | ---: | ---: | --- |
| TB10 Plus, TB20 Plus | 650.000 | 1 | 2.048 × 2.048 |
| TB40, TB50 | 1.300.000 | 2 | 4.096 × 4.096 |
| TB60 | 2.300.000 | 4 | 4.096 × 4.096 |
| MCTRL300 | 1.300.000 | 2 | 1.920 × 1.200 |
| MCTRL600 | 2.304.000 | 4 | 1.920 × 1.200 |
| MCTRL700 | 2.304.000 | 6 | 1.920 × 1.200 |
| TU15 Pro | 2.600.000 | 4 | 4.096 × 1.920 |
| TU20 Pro | 3.900.000 | 6 | 4.096 × 1.920 |
| TU4K Pro | 13.000.000 | 20 | 16.384 × 8.192 |

- **Taurus** asenkron yayın için TB ailesini karşılaştırır. TB10 Plus dahili oynatıcıdır. TB20 Plus için teknik föydeki 2.048 × 1.024 HDMI giriş sınırı nedeniyle standart 1080p ön elemesine dahil edilmez. Özel EDID ve ultra uzun ekranlar ayrıca değerlendirilmelidir.
- MCTRL için standart 60 Hz kaynak alanı ve 1:1 aktarım kullanılır. Tam ekran görüntüde ölçekleme gerekirse kaynak tarafında sağlanmalıdır. MCTRL300 DVI girişlidir. MCTRL700 için 128 px alt sınırı gözetilir.
- TU modelleri için ölçeklemeli HDMI çıkış hesabı kullanılır. Her iki eksen en az 64 px olmalıdır. Dahili Android ve piksel piksele oynatma sınırları farklıdır. TU20 Pro fiyatı verilen listede 115 USD’dir.
- TB40, TB50, TB60, TU15 Pro ve TU20 Pro için port planında toplam piksel kapasitesi çıkış sayısına bölünür. Bu hesap bir ön eleme varsayımıdır. Gerçek kurulumda port sınırlarını doğrulayın. Eksen sınırları ve toplam kapasite aynı anda geçerlidir.
- VC4 teknik föyü doğrulanamadığı için yalnızca ek ekipman olarak fiyatlandırılabilir. NS060-5A ışık sensörüdür.

### NovaStar VX Pro

[Üreticinin karşılaştırma tablosu](https://www.novastar.tech/product/detail.html?catid=3&id=34) ve bu sayfada yayımlanan v1.5.0 teknik föyleri 23.12.2026 tarihinde kontrol edildi. Kaynak bağlantıları ve kayıtlar `lib/controller-matching.ts` içindedir. Örnek model fiyatları ayrı birim fiyat listesinde tutulur. Stok bilgisi sağlanmadı.

| Model | Azami toplam piksel | Ethernet portu | Azami genişlik (px) | Azami yükseklik (px) |
| --- | ---: | ---: | ---: | ---: |
| VX400 Pro | 2.600.000 | 4 | 10.240 | 8.192 |
| VX600 Pro | 3.900.000 | 6 | 10.240 | 8.192 |
| VX1000 Pro | 6.500.000 | 10 | 10.240 | 8.192 |
| VX2000 Pro | 13.000.000 | 20 | 16.384 | 8.192 |

Her sınır ayrı uygulanır. Standart modda port başına 650.000 piksel desteklenir. Bir portun alabileceği tam kabinet adedi, 650.000'in tek kabinet piksel sayısına bölümünün aşağı yuvarlanmasıyla bulunur. Bir kabinetin tamamı bir porta sığmıyorsa seçenek elenir. En az gereken port sayısı toplam kabinet sayısının bu adede bölümünün yukarı yuvarlanmasıyla bulunur.

Örnek dağılım soldan sağa başlayıp satır yönünü değiştirerek manuel topoloji için ardışık kabinetler atar. [NovaStar kullanıcı kılavuzu](https://en-website001.oss-us-east-1.aliyuncs.com/Specification/VX%20Pro%20Series%20All-in-One%20Controller%20User%20Manual-V1.5.0.pdf) sayfa 133–135'teki manuel bağlantı yöntemi esas alınır. Hızlı otomatik kurulum ek satır ve sütun koşulları içerir. Alıcı kart, fiziksel bağlantı ve saha koşulları uzman tarafından kontrol edilmelidir. Düşük gecikme, 10 bit, HDR, yedekli port, birden fazla kontrolcü ve diğer özel profiller için kesin öneri üretilmez. Eksik çözünürlükte veya sinyal seçilmediğinde teknik seçim bekler.

### Şase yönetimi

Yönetici hesabıyla **Fiyatlar → Şase ve işçilik → Yeni şase** yolunu izleyin. Şase adını ve kullanım alanını seçin. Şase ve işçilik için USD/m² fiyatlarını ayrı girin. Bilinmeyen fiyatları boş bırakın. **İkon yükle** ile tek kare PNG, JPEG veya WebP seçebilirsiniz. Dosya sınırı 2 MB ve 16 megapikseldir. Uygulama doğruladığı görseli küçültür, WebP olarak veritabanına kaydeder ve oturum açmış kullanıcılara sunar.

Kalem simgesiyle mevcut şasenin adını, fiyatlarını ve ikonunu düzenleyebilirsiniz. **İkonu kaldır** seçeneği standart çizimi geri getirir. Önceki seçimlerle uyumluluğu korumak için kayıtlı şasenin kullanım alanı sabittir. Fiyat ve isim değişiklikleri bu şaseyi kullanan projelere de yansır.

### Uygulama ve maliyet

1. **Şase** adımında iç mekânda duvar, zeminden tavana askı veya yalnız zemin seçilir. Dış mekânda duvar, kedi yollu duvar, zemin veya totem kabini seçenekleri vardır. Mekân değiştiğinde şase seçimi temizlenir. Statik mühendis onayı gerekir. Şase bedeli gerçek ekran alanı ile tipe özel m² tutarının çarpımıdır.
2. **Montaj** adımında aynı şase tipinin işçilik fiyatı kullanılır. Tüm şase tiplerinde malzeme ve montaj işçiliği tutarları bağımsız düzenlenir. Şase tipi seçilmezse iki tutar da eksik kalır. Hesap gerçek alanı kullanır. Çarpım sonrasında yalnızca şase ve işçilik ayrı ayrı üst 100 USD katına yuvarlanır. Tam katlar değişmez. Örneğin 0,9216 m² alanda 200 USD/m² şase 184,32 USD’den 200 USD’ye, 100 USD/m² montaj ise 92,16 USD’den 100 USD’ye çıkar. KDV bu yeni tutarlara uygulanır.
3. **Diğer giderler** adımında mevcut ekipmanlar ve yöneticinin eklediği cihazlar adetle eklenebilir. Bunlar teknik uygunluk onayı içermez. Seçilen ana kontrolcü tek adet olarak ayrıca hesaba alınır. NS060-5A ışık sensörüdür. Ek giderlerde en çok 50 açıklama girilebilir.
4. **Maliyet dökümü** LED, kontrolcü, ek ekipman, şase, montaj ve diğer giderleri gösterir. Girilmemiş tutarlar eksik işaretlenir. Tüm fiyatlar USD ve KDV hariçtir. Sunucu satırların toplamına %20 KDV uygular. KDV en yakın sente yuvarlanır ve toplam fiyata eklenir. Eksik satır varsa yalnızca bilinen kalemlerin kısmi toplamı hesaplanır. Eski bir kayıtta farklı bir para birimi bulunursa tutar çevrilmez, USD değeri yeniden girilmelidir.

## Önizleme ve PDF

Şase seçilen projelerde ilgili şase ikonu PDF’de şase satırında yer alır. Yönetici kendi ikonunu yüklediğinde bu görsel kullanılır.

Seçilen ana kontrolcünün görüntü girişleri, oynatma ve işleme özellikleri, Ethernet çıkış sayısı ve piksel kapasitesi önizlemede ve PDF’de görünür. TB serisinde dahili medya oynatıcı, TU serisinde Android ve kablosuz ekran yansıtma, VX serisinde USB oynatma, MCTRL serisinde ölçeklemesiz aktarım bilgisi gösterilir. Modelin desteklediği girişler ile projede seçilen giriş sinyali ayrı satırlarda yer alır.

- **Projeler** altında bir proje seçin. Müşteri, iletişim bilgileri, notlar, ölçülü kabinet çizimi, ekipman, şase ve giderler önizlemede gösterilir. **Düzenle** ile sihirbaza geçin.
- **PDF indir** hem proje önizlemesinde hem de sihirbazda **Projeyi kaydet** sonrasında kullanılır. Bir değişiklik yaptığınızda PDF için projeyi tekrar kaydedin. Sunucu belgeyi rolün erişebildiği kayıttan üretir. Fiyat listesi veya proje başka bir oturumda güncellenmişse sayfayı yenileyin.
- Yönetici çıktısı kurum içi maliyetleri, KDV’siz fiyatı, KDV tutarını ve KDV’li toplamı içerir. Satış hesabı teknik proje indirir. Kesin teklif veya satış fiyatı oluşturulmaz. Katalog referanslarının teknik bilgileri doğrudan PDF’ye aktarılır. Kayıtlı ürünlerde yönetici kaynak URL’sini girip teknik bilgileri doğruladığında bu bilgiler de PDF’de görünür.
- Üst çubuk ve giriş ekranındaki ay ve güneş simgeleri temayı değiştirir. Tema tercihi tarayıcıda saklanır.
- PDFKit ve paket içindeki DejaVu Sans yazı tipleri kullanılır. Yazı tipi lisansı `lib/fonts/LICENSE` dosyasındadır.

## Teknik yapı ve güvenlik

Next.js App Router, TypeScript, Tailwind CSS ve Zod kullanıldı. Tek sunuculu ilk kurulum için PostgreSQL ve Prisma yerine Node.js 24 ile gelen SQLite sürücüsü seçildi. Ayrı veritabanı servisi gerekmez. `app/api/route.ts` ilk istekte tabloları oluşturur. `DB_PATH` varsayılan olarak `./data/cletech.sqlite` değerini kullanır. Kalıcı, yazılabilir yerel disk gereklidir. Yedekleme için sunucuyu durdurup veri dizininin tamamını koruyun. Birden fazla sunucuda çalıştırmadan önce merkezi veritabanına geçin.

- `ADMIN_HASH`, `SALES_HASH`, `DB_PATH` ve `EMBED_PREVIEW` sunucu ortamında yönetilir. Kurum içi kurulumda gömülü önizlemeyi kapalı tutun. HTTPS kurulumunda `SECURE_COOKIE=true` kullanın. Yeni kullanıcıların parola özetleri SQLite içinde saklanır.
- Parolalı oturum süresi sekiz saattir. Rastgele oturum anahtarının özeti sunucuda tutulur. HttpOnly ve SameSite çerezleri, istek başlığı denetimi, başarısız giriş sınırı ve sunucu tarafında rol kontrolü bulunur. Satış yanıtından alış maliyeti, para birimi ve maliyet birimi çıkarılır. Yetkisiz ürün değişikliği reddedilir.
- `audit` tablosunda giriş, çıkış, birim fiyat listesi ve kayıt değişikliği olayları yer alır. Yeni kayıtlar kullanıcı kimliğini içerir. Yedekleme, veri saklama ve erişim politikalarını canlı kullanımdan önce belirleyin.
- Yönetici maliyet tabloları satış rolüne gönderilmez. Eski projelere yeni alanlar boş olarak eklenir.

## Testler

```sh
npm run typecheck
npm test
npm run build
npm run test:e2e
```

Playwright testleri kuruluysa /usr/bin/chromium kullanır. Diğer ortamlarda önce `npx playwright install chromium` çalıştırın. Testler 3120 ve 3121 portlarında iki geçici uygulama ve bellekte SQLite kullanır. Test hesapları canlı yapılandırmaya yazılmaz. Teknik tablo değişikliklerinde `lib/reference.ts` satırlarını üreticinin **Pixel Pitch**, **Cabinet Sizes** ve **Cabinet Resolution** sütunlarıyla tekrar karşılaştırın.

## Bekleyen kararlar ve kullanıcıdan istenecek bilgiler

1. Satışa açılacak ürün kodları, onaylı teknik föyler, bulunabilir kabinet biçimleri ve tercih edilen pitch kuralları.
2. Eksik alış fiyatları, iskonto, brüt kâr marjı ve maliyet üstü ek oran kuralları.
3. Örnek fiyatların ticari onayı, eksik LDO P7.8 fiyatı, vinç, seyahat, nakliye, kablolama kuralları ve mühendis onay süreci.
4. NovaStar stokları ve örnek fiyatların onayı, alıcı kart modelleri, özel çalışma modları ve ek kontrolcü serileri.
5. Teklif numaralandırması, revizyon akışı, nihai müşteri PDF şablonu ve Excel/CSV alan eşleştirmesi.
