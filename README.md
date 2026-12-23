# FiyatLens — Fotoğraftan Anında Fiyat Araştırma (PWA)

Mağazada gördüğünüz bir ürünün fotoğrafını çekin veya barkodunu okutun; **FiyatLens** ürünü tanımlayıp Türkiye'deki en uygun online fiyatları (Trendyol, Hepsiburada, Amazon.com.tr, N11, Akakçe, Cimri, Teknosa, MediaMarkt, Saat&Saat vb.) anında karşılaştırsın.

## Özellikler

- **Canlı Kamera & Fotoğraf Yükleme**: Arka kamera desteği, flaş, ön/arka kamera değiştirme, galeriden fotoğraf seçme ve sürükle-bırak.
- **Barkod / QR Kod Okuma**: Destekleyen tarayıcılarda `BarcodeDetector` ile canlı EAN/QR okuma + manuel barkod girişi.
- **Yapay Zeka Ürün Tanıma & Web Fiyat Arama**: `GEMINI_API_KEY` tanımlandığında **Gemini 2.5 Flash Vision + Google Search Grounding** (isteğe bağlı `SERPAPI_KEY` ile Google Alışveriş Türkiye) üzerinden gerçek zamanlı fiyat çeker.
- **Mağaza Fiyatı vs Online Tasarruf Hesaplayıcı**: Raftaki etiket fiyatını yazın; online alırsanız kaç ₺ ve yüzde kaç tasarruf edeceğinizi anında görün.
- **Favoriler, Fiyat Alarmı & Tarama Geçmişi**: Tüm kayıtlar cihazınızda (`localStorage`) saklanır; hedef fiyat belirleyebilirsiniz.
- **PWA Desteği**: Telefon tarayıcısından "Ana Ekrana Ekle" diyerek uygulama gibi kullanabilirsiniz.

## Kurulum ve Çalıştırma

Ekstra `npm install` gerektirmez (Node.js 18+ yeterlidir):

```bash
cd /home/antigravity/fiyatlens
cp .env.example .env
# İsteğe bağlı: .env dosyasına GEMINI_API_KEY (ve varsa SERPAPI_KEY) ekleyin
npm start
```

Ardından tarayıcıda açın: `http://localhost:3000`

> **Not:** Telefonda kamera izni için HTTPS gerekir (veya `localhost`). Canlı kullanım için Cloudflare Tunnel, ngrok, Vercel veya Render üzerinden HTTPS ile yayınlayabilirsiniz.

## Klasör Yapısı

- `server.js` — Node.js sunucusu (`/api/health`, `/api/analyze`, `/api/search` ve statik dosya servisi)
- `public/index.html` — PWA arayüzü
- `public/styles.css` — Açık/koyu tema destekli duyarlı tasarım sistemi
- `public/app.js` — Kamera, barkod, analiz, karşılaştırma, geçmiş ve alarm mantığı
- `public/manifest.json` & `public/sw.js` — PWA kurulum ve çevrimdışı önbellek
- `public/images/` — Örnek mağaza çekimleri (saat, kulaklık, sneaker, espresso makinesi)
