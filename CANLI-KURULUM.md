# Cletech LED Teklif Sistemi için kurulum

Tek sunucuda Node.js 24 LTS, npm ve yazılabilir kalıcı yerel disk kullanın. ZIP dosyasını web üzerinden erişilemeyen bir uygulama klasörüne çıkarın. Kaynak kodunda başlangıç birim fiyatları vardır. Projeler, sonradan düzenlenen fiyatlar, eklenen cihazlar, yüklenen ikonlar, kullanıcı hesapları ve giriş bilgileri ayrıca taşınır.

## İlk kurulum

Uygulama klasöründe çalıştırın.

```sh
npm ci
npm run setup
```

Kurulum, `.env.local` dosyasını oluşturur. Terminalde bir kez gösterilen `admin` ve `satis` parolalarını güvenli bir yerde saklayın. İki hesaba da kullanıcı adı ve parolayla girilir. Mevcut kurulumun `.env.local` dosyasını koruyorsanız tekrar setup çalıştırmayın.

HTTPS üzerinden yayın için `.env.local` dosyasındaki `EMBED_PREVIEW=false` ayarını koruyun. `SECURE_COOKIE=true` ekleyin. `DB_PATH` için kalıcı ve yalnızca uygulama hesabının eriştiği bir dizin seçin. Varsayılan yol `./data/cletech.sqlite` olarak ayarlanır. Sürümler değiştiğinde bu dizini ve `.env.local` dosyasını koruyun.

## Önceki kayıtları taşıma

Boş kurulum için bu adımı atlayın. Kaynak sunucuda yazma işlemlerini durdurun. Yeni sürümün betiğini Node.js 24 ile çalıştırın. Aşağıdaki örnekte önizleme veritabanının yolu kullanılır. Kaynak ve hedef yollarını kendi sisteminize göre değiştirin.

```sh
node scripts/backup.ts ./data/preview.sqlite ./cletech-transfer.sqlite
```

Betik SQLite yedekleme işleviyle tutarlı kopya alır, kopyadaki oturum ve geçici giriş denemelerini kaldırır, bütünlüğü kontrol eder ve proje sayısını verir. Mevcut hedef dosyanın üzerine yazmaz. Kaynağa dokunmaz. Çalışan bir sistemde yalnızca ana SQLite dosyasını kopyalamak son değişiklikleri kaybettirebilir.

Yedek müşteri bilgilerini, maliyetleri ve oluşturulmuş kullanıcıların parola özetlerini içerebilir. Dosyayı korumalı bir bağlantı üzerinden taşıyın ve web kökünün dışında tutun. Hedef sunucu kapalıyken yedeği boş bir dizine yerleştirin. `DB_PATH` ile bu dosyayı gösterin. Dolu iki veritabanını bu işlemle birleştiremezsiniz. Önceki sisteme dönmeniz gerekirse kullanmak üzere orijinal veritabanını saklayın.

## Çalıştırma

```sh
npm run build
npm start
```

Uygulama 3000 portunu dinler. HTTPS için ters vekil sunucu kullanın, trafiği yerel 3000 portuna yönlendirin ve bu portu dışarıdan erişime kapatın. Uygulama servisini düşük yetkili bir hesapla otomatik başlatın. Düzenli yedekleme ve geri yükleme testi planlayın.

## İlk kontroller

1. Yöneticiyle girin. Proje sayısını, birim fiyatları ve bir PDF çıktısını kontrol edin.
2. Sağ üstten **Kullanıcı yönetimi** bölümünü açın. Her çalışan için ayrı kullanıcı tanımlayın. Yetki varsayılan olarak Satış gelir. Yönetici maliyetleri görebilir ve kullanıcıları yönetebilir.
3. Her kullanıcı yalnızca kendi projelerini görür. Önceki ortak hesapların projeleri aynı hesapta kalır. Ortak hesapların parolalarını paylaşmayın. Kullanıcı silinirse oturumları sonlanır. Projeleri veritabanında kalır ancak arayüzden erişilemez. Aynı adı yeniden oluşturmak eski projeleri geri getirmez.
4. Sadece geçici bir projede **Projeyi sil** işlemini sınayın. **Hayır** kaydı korur. **Evet** kalıcı olarak siler. Geri dönüşüm kutusu yoktur.
