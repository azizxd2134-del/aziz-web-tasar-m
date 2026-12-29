# DEL HAFRİYAT — Kurumsal Web Sitesi ve Yönetici Paneli

DEL HAFRİYAT (`delharifyat.com`) için siyah, sarı ve beyaz renk paletiyle tasarlanmış; bilgisayar ve mobil cihazlara özel ayrı arayüzlere sahip kurumsal web sitesi ve `/admin` yönetici paneli.

## Özellikler

- **Masaüstü & Mobil Özel Arayüzler**: Masaüstü (`1440px+`) için kurumsal mimari düzen; mobil (`<768px`) için başparmak erişimli alt sekme çubuğu, yatay kaydırılabilir kartlar ve hızlı arama çekmecesi.
- **Güvenli `/admin` Yönetici Paneli**: Google ile oturum açma ve sunucu taraflı Firebase ID Token doğrulamasıyla yalnızca yetkili site sahibine açıktır.
- **Gerçek Veritabanı (Firestore) Yönetimi**:
  - Ana sayfa yazıları ve istatistikler
  - Hizmetler (ekle, düzenle, sil)
  - Makine parkuru ve filo durumları
  - Fotoğraf galerisi (kategori filtreli, lightbox destekli)
  - İletişim bilgileri ve yetkili telefon rehberi
  - Müşteri mesajları gelen kutusu (okundu/yanıtlandı durumları)
  - Ziyaretçi istatistikleri ve cihaz dağılım grafikleri
  - IP adresi engelleme sistemi (sunucu middleware ile anlık HTTP 403 engelleme)
- **Sunucu Taraflı Güvenlik (`server.ts`)**: IP doğrulama, kayan pencereli hız sınırlama (rate limiting), güvenlik başlıkları, spam honeypot kontrolü, Zod girdi doğrulama ve kimlik doğrulamalı yönetim API uçları.

## Kurulum ve Çalıştırma

```bash
npm install
npm run dev
```

Ortam değişkenleri için `.env.example` dosyasını `.env` olarak kopyalayıp değerleri doldurun.

## Test ve Derleme

```bash
npm run test
npm run lint
npm run build
```

## GitHub Senkronizasyonu

Proje standart Git / GitHub yapısına uygundur. `.env` ve gizli anahtar dosyaları `.gitignore` ile hariç tutulmuştur.
