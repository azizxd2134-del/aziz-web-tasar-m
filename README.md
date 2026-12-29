# DEL HAFRİYAT — Kurumsal Web Sitesi ve Yönetici Paneli

DEL HAFRİYAT (`delharifyat.com`) için hazırlanmış kurumsal web sitesi ve güvenli `/admin` yönetici paneli.

## Yerel Geliştirme

```bash
npm install
npm run dev
```

Ortam değişkenleri için `.env.example` dosyasını `.env` olarak kopyalayıp değerleri doldurun.

## Doğrulama ve Derleme

```bash
npm run lint
npm run lint:rules
npm run test
npm run build
```

Üretim sunucusunu başlatmak için:

```bash
npm start
```

## GitHub'dan Yayınlama

- **GitHub Actions CI**: `.github/workflows/ci.yml` her `push` ve `pull_request` işleminde istemci/sunucu tip kontrolü, Firestore güvenlik kuralları denetimi, birim testleri ve üretim derlemesini otomatik çalıştırır.
- **Full-Stack Yayın (Cloud Run / Render / Railway / VPS)**: Depodaki `Dockerfile` veya doğrudan `npm install && npm run build` ardından `npm start` komutlarıyla yayınlanabilir. Sunucu `dist/` ve `dist-server/server.mjs` çıktılarıyla `devDependencies` olmadan çalışır.
- **Ortam Değişkenleri**: Yayın platformunuzda `.env.example` dosyasındaki `ADMIN_EMAIL`, `APP_URL`, `PORT` ve isteğe bağlı `FIREBASE_PROJECT_ID` / `GEMINI_API_KEY` değerlerini tanımlayın.
- **Firestore Kuralları**: `firebase.json` ve `.firebaserc` yapılandırması hazırdır; `firebase deploy --only firestore:rules` komutuyla kurallar güncellenebilir.
