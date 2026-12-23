'use strict';

const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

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
  let cleaned = raw.replace(/[^\d.,]/g, '');
  if (!cleaned) return 0;
  if (cleaned.includes('.') && cleaned.includes(',')) {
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

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: promptParts }],
      tools: [{ google_search: {} }],
      generationConfig: { temperature: 0.2 },
    }),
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

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text ? JSON.parse(text) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

async function handlePriceRequest(req, res, { allowImage }) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const body = await readBody(req);
    const headerKey = String((req.headers && req.headers['x-gemini-key']) || '').trim();
    const geminiKey = headerKey || process.env.GEMINI_API_KEY || '';
    const serpKey = process.env.SERPAPI_KEY || '';

    if (!geminiKey) {
      return res.status(200).json({
        sourceMode: 'demo',
        message: 'GEMINI_API_KEY tanımlı değil; istemci demo moduna geçebilir.',
      });
    }

    const imagePart = allowImage ? parseDataUrl(body.image) : null;
    const query = String(body.query || '').trim();
    const barcode = String(body.barcode || '').trim();

    if (!imagePart && !query && !barcode) {
      return res.status(400).json({ error: 'Fotoğraf, arama metni veya barkod gerekli.' });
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
      } catch (err) {
        console.warn('SerpApi uyarısı:', err.message);
      }
    }

    return res.status(200).json({
      id: `live-${Date.now()}`,
      ...geminiResult,
      offers,
      history30: [],
      sourceMode,
    });
  } catch (err) {
    console.error('Analiz hatası:', err);
    return res.status(502).json({ error: err.message || 'Analiz başarısız oldu.' });
  }
}

module.exports = {
  GEMINI_MODEL,
  handlePriceRequest,
};
