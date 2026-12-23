'use strict';

/**
 * FiyatLens Backend Sunucusu
 * - Harici npm paketi gerektirmez (Node.js 18+ yerleşik http, fs, path ve fetch kullanır).
 * - GEMINI_API_KEY varsa Gemini Vision + Google Search grounding ile canlı ürün tanıma ve fiyat araması yapar.
 * - SERPAPI_KEY varsa Google Alışveriş Türkiye (gl=tr, hl=tr) tekliflerini de birleştirir.
 */

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

// Basit .env yükleyici (bağımlılıksız)
loadEnvFile(path.join(__dirname, '.env'));

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, 'public');
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const MAX_BODY_BYTES = 12 * 1024 * 1024; // 12 MB

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function sendJSON(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJSONBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('İstek boyutu çok büyük'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text ? JSON.parse(text) : {});
      } catch {
        reject(new Error('Geçersiz JSON gövdesi'));
      }
    });
    req.on('error', reject);
  });
}

function parseDataUrl(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], base64: match[2] };
}

function extractJSON(text) {
  if (!text) return null;
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    // Markdown kod bloğu içindeki JSON'u ayıkla
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced) {
      try {
        return JSON.parse(fenced[1].trim());
      } catch { /* devam */ }
    }
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
      } catch { /* devam */ }
    }
  }
  return null;
}

function parseTRYPrice(raw) {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return Math.round(raw);
  if (typeof raw !== 'string') return 0;
  // "18.490,00 TL" veya "₺18,490" gibi biçimleri temizle
  let cleaned = raw.replace(/[^\d.,]/g, '');
  if (!cleaned) return 0;
  if (cleaned.includes('.') && cleaned.includes(',')) {
    // Türkiye formatı: 18.490,50 -> 18490.50
    if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) {
      cleaned = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      cleaned = cleaned.replace(/,/g, '');
    }
  } else if (cleaned.includes('.')) {
    const parts = cleaned.split('.');
    if (parts[parts.length - 1].length === 3) cleaned = cleaned.replace(/\./g, '');
  } else if (cleaned.includes(',')) {
    const parts = cleaned.split(',');
    if (parts[parts.length - 1].length === 3) cleaned = cleaned.replace(/,/g, '');
    else cleaned = cleaned.replace(',', '.');
  }
  const num = Number(cleaned);
  return Number.isFinite(num) && num > 0 ? Math.round(num) : 0;
}

async function callGeminiWithSearch({ apiKey, imagePart, query, barcode }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const promptParts = [];
  if (imagePart) {
    promptParts.push({
      inline_data: {
        mime_type: imagePart.mimeType,
        data: imagePart.base64,
      },
    });
  }

  const userContext = [
    barcode ? `Barkod/EAN: ${barcode}` : '',
    query ? `Kullanıcı araması/ipucu: ${query}` : '',
  ].filter(Boolean).join('\n');

  const prompt = `Sen bir Türkiye alışveriş ve fiyat araştırma asistanısın (FiyatLens).
${imagePart ? 'Bu fotoğraftaki ana ürünü (marka, tam model, renk, kategori, ayırt edici özellikler) tespit et.' : 'Verilen arama/barkod bilgisinden ürünü tespit et.'}
${userContext ? `\nEk bilgi:\n${userContext}\n` : ''}
Ardından Google Arama aracını kullanarak Türkiye'deki güncel online satış fiyatlarını (TRY / TL) araştır. (Trendyol, Hepsiburada, Amazon.com.tr, N11, Akakçe, Cimri, Teknosa, MediaMarkt, Vatan Bilgisayar, Saat&Saat vb.)

Yanıtını YALNIZCA geçerli bir JSON nesnesi olarak ver (markdown açıklama ekleme):
{
  "brand": "Marka",
  "title": "Tam ürün adı ve modeli",
  "query": "Mağazada aramak için en iyi kısa Türkçe sorgu",
  "category": "Saat | Elektronik | Ayakkabı | Mutfak | Kozmetik | Giyim | Genel",
  "barcode": "${barcode || ''}",
  "confidence": 92,
  "specs": ["kısa özellik 1", "kısa özellik 2", "kısa özellik 3"],
  "offers": [
    {
      "store": "Amazon.com.tr",
      "seller": "Amazon Türkiye",
      "price": 18490,
      "shippingDays": 2,
      "freeShipping": true,
      "official": true,
      "rating": 4.8,
      "url": "https://..."
    }
  ]
}
Kurallar:
- En fazla 8 teklif döndür, fiyata göre küçükten büyüğe sırala.
- "price" alanı sayı (tam TL) olmalı.
- Sadece gerçekten bulduğun doğrulanabilir mağaza ve fiyatları yaz; fiyat bulamadığın teklifi uydurma.`;

  promptParts.push({ text: prompt });

  const body = {
    contents: [{ role: 'user', parts: promptParts }],
    tools: [{ google_search: {} }],
    generationConfig: {
      temperature: 0.2,
    },
  };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Gemini API hatası (${response.status}): ${errText.slice(0, 240)}`);
  }

  const data = await response.json();
  const candidate = data.candidates && data.candidates[0];
  const textParts = candidate && candidate.content && candidate.content.parts
    ? candidate.content.parts.map((p) => p.text || '').join('\n')
    : '';

  const parsed = extractJSON(textParts);
  if (!parsed || !parsed.title) {
    throw new Error('Gemini yanıtından yapılandırılmış ürün verisi çıkarılamadı');
  }

  // Teklif fiyatlarını temizle
  const offers = Array.isArray(parsed.offers)
    ? parsed.offers
        .map((o) => ({
          store: String(o.store || 'Online Mağaza'),
          seller: String(o.seller || o.store || 'Satıcı'),
          price: parseTRYPrice(o.price),
          shippingDays: Number(o.shippingDays) || 2,
          freeShipping: Boolean(o.freeShipping),
          official: Boolean(o.official),
          rating: Number(o.rating) || 4.6,
          url: typeof o.url === 'string' && o.url.startsWith('http') ? o.url : '',
        }))
        .filter((o) => o.price > 0)
        .sort((a, b) => a.price - b.price)
    : [];

  return {
    brand: parsed.brand || '',
    title: parsed.title,
    query: parsed.query || parsed.title,
    category: parsed.category || 'Genel',
    barcode: parsed.barcode || barcode || '',
    confidence: Math.min(99, Math.max(50, Number(parsed.confidence) || 90)),
    specs: Array.isArray(parsed.specs) ? parsed.specs.slice(0, 5) : [],
    offers,
  };
}

async function fetchSerpApiOffers(query, apiKey) {
  const url = `https://serpapi.com/search.json?engine=google_shopping&q=${encodeURIComponent(query)}&gl=tr&hl=tr&api_key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = await res.json();
  const items = Array.isArray(data.shopping_results) ? data.shopping_results : [];
  return items
    .map((item) => ({
      store: item.source || 'Google Alışveriş',
      seller: item.source || 'Satıcı',
      price: parseTRYPrice(item.extracted_price || item.price),
      shippingDays: 2,
      freeShipping: /ücretsiz|free/i.test(item.delivery || ''),
      official: false,
      rating: Number(item.rating) || 4.6,
      url: item.product_link || item.link || '',
    }))
    .filter((o) => o.price > 0)
    .slice(0, 6);
}

function mergeOffers(geminiOffers, serpOffers) {
  const combined = [...geminiOffers, ...serpOffers];
  const seen = new Set();
  const deduped = [];
  for (const offer of combined) {
    const key = `${offer.store.toLowerCase()}-${offer.price}`;
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(offer);
  }
  return deduped.sort((a, b) => a.price - b.price).slice(0, 10);
}

function serveStatic(req, res, pathname) {
  const safePath = pathname === '/' ? '/index.html' : pathname;
  const resolved = path.normalize(path.join(PUBLIC_DIR, safePath));
  if (!resolved.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end('Yasak');
    return;
  }

  fs.readFile(resolved, (err, data) => {
    if (err) {
      // SPA fallback
      if (!path.extname(safePath)) {
        fs.readFile(path.join(PUBLIC_DIR, 'index.html'), (err2, html) => {
          if (err2) {
            res.writeHead(404);
            res.end('Bulunamadı');
            return;
          }
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(html);
        });
        return;
      }
      res.writeHead(404);
      res.end('Bulunamadı');
      return;
    }
    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const { pathname } = url;

  if (req.method === 'GET' && pathname === '/api/health') {
    return sendJSON(res, 200, {
      ok: true,
      hasGemini: Boolean(process.env.GEMINI_API_KEY),
      hasSerpApi: Boolean(process.env.SERPAPI_KEY),
      model: GEMINI_MODEL,
    });
  }

  if (req.method === 'POST' && (pathname === '/api/analyze' || pathname === '/api/search')) {
    try {
      const body = await readJSONBody(req);
      const headerKey = String(req.headers['x-gemini-key'] || '').trim();
      const geminiKey = headerKey || process.env.GEMINI_API_KEY || '';
      const serpKey = process.env.SERPAPI_KEY || '';

      if (!geminiKey) {
        return sendJSON(res, 200, {
          sourceMode: 'demo',
          message: 'GEMINI_API_KEY tanımlı değil; istemci demo moduna geçebilir.',
        });
      }

      const imagePart = pathname === '/api/analyze' ? parseDataUrl(body.image) : null;
      const query = String(body.query || '').trim();
      const barcode = String(body.barcode || '').trim();

      if (!imagePart && !query && !barcode) {
        return sendJSON(res, 400, { error: 'Fotoğraf, arama metni veya barkod gerekli.' });
      }

      const geminiResult = await callGeminiWithSearch({
        apiKey: geminiKey,
        imagePart,
        query,
        barcode,
      });

      let sourceMode = 'live';
      let offers = geminiResult.offers;

      if (serpKey) {
        try {
          const serpOffers = await fetchSerpApiOffers(geminiResult.query, serpKey);
          if (serpOffers.length > 0) {
            offers = mergeOffers(offers, serpOffers);
            sourceMode = 'live+serpapi';
          }
        } catch (serpErr) {
          console.warn('SerpApi uyarısı:', serpErr.message);
        }
      }

      return sendJSON(res, 200, {
        id: `live-${Date.now()}`,
        ...geminiResult,
        offers,
        history30: [],
        sourceMode,
      });
    } catch (err) {
      console.error('Analiz hatası:', err);
      return sendJSON(res, 502, { error: err.message || 'Analiz başarısız oldu.' });
    }
  }

  if (req.method === 'GET' || req.method === 'HEAD') {
    return serveStatic(req, res, pathname);
  }

  res.writeHead(405);
  res.end('Method Not Allowed');
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`FiyatLens çalışıyor: http://localhost:${PORT}`);
  console.log(`Gemini Vision: ${process.env.GEMINI_API_KEY ? 'AKTİF' : 'Demo Modu (.env içine GEMINI_API_KEY ekleyin)'}`);
  console.log(`SerpApi TR:    ${process.env.SERPAPI_KEY ? 'AKTİF' : 'Kapalı (isteğe bağlı)'}`);
});
