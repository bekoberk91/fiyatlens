/* =============================================================
   FiyatLens PWA — İstemci Uygulama Mantığı
   ============================================================= */

(() => {
  'use strict';

  const STORAGE_KEYS = {
    history: 'fiyatlens_history_v1',
    favorites: 'fiyatlens_favorites_v1',
    theme: 'fiyatlens_theme_v1',
    apiKey: 'fiyatlens_gemini_key_v1',
    quality: 'fiyatlens_quality_v1',
  };

  // Mağaza marka renkleri ve kısaltmaları
  const STORE_META = {
    'Trendyol': { short: 'TY', color: '#F27A1A', url: (q) => `https://www.trendyol.com/sr?q=${enc(q)}` },
    'Hepsiburada': { short: 'HB', color: '#FF6000', url: (q) => `https://www.hepsiburada.com/ara?q=${enc(q)}` },
    'Amazon.com.tr': { short: 'AM', color: '#232F3E', url: (q) => `https://www.amazon.com.tr/s?k=${enc(q)}` },
    'N11': { short: 'N11', color: '#6E2B8B', url: (q) => `https://www.n11.com/arama?q=${enc(q)}` },
    'Akakçe': { short: 'AK', color: '#0A66C2', url: (q) => `https://www.akakce.com/arama/?q=${enc(q)}` },
    'Cimri': { short: 'CM', color: '#00A896', url: (q) => `https://www.cimri.com/arama?q=${enc(q)}` },
    'Google Alışveriş': { short: 'GA', color: '#1A73E8', url: (q) => `https://www.google.com/search?tbm=shop&q=${enc(q)}` },
    'Saat&Saat': { short: 'S&S', color: '#1C1C1E', url: (q) => `https://www.saatvesaat.com.tr/catalogsearch/result/?q=${enc(q)}` },
    'Teknosa': { short: 'TK', color: '#E25E0E', url: (q) => `https://www.teknosa.com/arama/?s=${enc(q)}` },
    'MediaMarkt': { short: 'MM', color: '#DF0000', url: (q) => `https://www.mediamarkt.com.tr/tr/search.html?query=${enc(q)}` },
    'Vatan Bilgisayar': { short: 'VT', color: '#004A99', url: (q) => `https://www.vatanbilgisayar.com/arama/${enc(q)}/` },
    'Pazarama': { short: 'PZ', color: '#E30656', url: (q) => `https://www.pazarama.com/arama?q=${enc(q)}` },
    'İdefix': { short: 'ID', color: '#2B3A67', url: (q) => `https://www.idefix.com/search/?q=${enc(q)}` },
  };

  // Mağazadan çekilmiş örnek demo ürünler
  const SAMPLE_PRODUCTS = [
    {
      id: 'sample-watch',
      category: 'Saat',
      brand: 'Seiko',
      title: 'Seiko Presage Cocktail Time Blue Moon SRPB41J1',
      query: 'Seiko Presage SRPB41J1',
      barcode: '4954628212429',
      confidence: 97,
      image: './images/watch.jpg',
      specs: ['Otomatik 4R35', '40.5 mm Çelik Kasa', 'Hardlex Cam', '50m Su Geçirmez'],
      defaultStorePrice: 23900,
      offers: [
        { store: 'Amazon.com.tr', seller: 'Amazon Türkiye', price: 18490, shippingDays: 1, freeShipping: true, official: true, rating: 4.9 },
        { store: 'Trendyol', seller: 'Konyalı Saat', price: 18890, shippingDays: 2, freeShipping: true, official: true, rating: 4.8 },
        { store: 'Hepsiburada', seller: 'Zaman Atölyesi', price: 19150, shippingDays: 2, freeShipping: true, official: false, rating: 4.6 },
        { store: 'N11', seller: 'Gözde Saat', price: 19450, shippingDays: 3, freeShipping: true, official: false, rating: 4.5 },
        { store: 'Saat&Saat', seller: 'Saat&Saat Resmi', price: 22990, shippingDays: 2, freeShipping: true, official: true, rating: 4.9 },
        { store: 'Pazarama', seller: 'Saat Dünyası', price: 19980, shippingDays: 4, freeShipping: false, official: false, rating: 4.4 },
      ],
      history30: [19950, 19800, 19800, 19650, 19400, 19400, 19200, 19100, 18990, 18850, 18790, 18490],
    },
    {
      id: 'sample-headphones',
      category: 'Elektronik',
      brand: 'Sony',
      title: 'Sony WH-1000XM5 Kablosuz Gürültü Engelleyici Kulaklık',
      query: 'Sony WH-1000XM5 Siyah',
      barcode: '4548736132566',
      confidence: 96,
      image: './images/headphones.jpg',
      specs: ['Aktif Gürültü Engelleme', '30 Saat Pil', 'Multipoint Bluetooth', 'Siyah'],
      defaultStorePrice: 16499,
      offers: [
        { store: 'Hepsiburada', seller: 'Hepsiburada', price: 13299, shippingDays: 1, freeShipping: true, official: true, rating: 4.9 },
        { store: 'Amazon.com.tr', seller: 'Amazon Türkiye', price: 13450, shippingDays: 1, freeShipping: true, official: true, rating: 4.9 },
        { store: 'Trendyol', seller: 'TeknoStore TR', price: 13690, shippingDays: 2, freeShipping: true, official: false, rating: 4.7 },
        { store: 'N11', seller: 'Ses ve Görüntü', price: 13990, shippingDays: 3, freeShipping: true, official: false, rating: 4.5 },
        { store: 'MediaMarkt', seller: 'MediaMarkt', price: 15999, shippingDays: 2, freeShipping: true, official: true, rating: 4.8 },
        { store: 'Vatan Bilgisayar', seller: 'Vatan Bilgisayar', price: 16499, shippingDays: 3, freeShipping: true, official: true, rating: 4.7 },
      ],
      history30: [14500, 14400, 14250, 14190, 14290, 13990, 13850, 13800, 13690, 13550, 13490, 13299],
    },
    {
      id: 'sample-sneakers',
      category: 'Ayakkabı',
      brand: 'Reebok',
      title: 'Reebok Classic Leather Retro Koşu Ayakkabısı',
      query: 'Reebok Classic Leather Beyaz Gri Lacivert',
      barcode: '4065425119042',
      confidence: 92,
      image: './images/sneakers.jpg',
      specs: ['Deri & Süet Saya', 'EVA Orta Taban', 'Beyaz / Gri / Lacivert', 'Unisex'],
      defaultStorePrice: 4499,
      offers: [
        { store: 'Trendyol', seller: 'SuperStep', price: 3299, shippingDays: 2, freeShipping: true, official: true, rating: 4.8 },
        { store: 'Hepsiburada', seller: 'Spor Dünyası', price: 3449, shippingDays: 2, freeShipping: true, official: false, rating: 4.6 },
        { store: 'Amazon.com.tr', seller: 'Amazon Türkiye', price: 3499, shippingDays: 1, freeShipping: true, official: true, rating: 4.9 },
        { store: 'N11', seller: 'İnStreet', price: 3599, shippingDays: 3, freeShipping: true, official: true, rating: 4.7 },
        { store: 'İdefix', seller: 'ModaSpor', price: 3690, shippingDays: 4, freeShipping: false, official: false, rating: 4.4 },
      ],
      history30: [3590, 3690, 3750, 3699, 3550, 3499, 3499, 3450, 3399, 3399, 3349, 3299],
    },
    {
      id: 'sample-espresso',
      category: 'Mutfak',
      brand: 'DeLonghi / Gastro',
      title: 'Paslanmaz Çelik Basınç Göstergeli Espresso Makinesi',
      query: 'Paslanmaz çelik basınç göstergeli manuel espresso makinesi',
      barcode: '8004399334128',
      confidence: 89,
      image: './images/espresso.jpg',
      specs: ['15 Bar Basınç', 'Buhar Çubuğu', 'Basınç Göstergesi', 'Paslanmaz Çelik'],
      defaultStorePrice: 12990,
      offers: [
        { store: 'Amazon.com.tr', seller: 'Amazon Türkiye', price: 9690, shippingDays: 2, freeShipping: true, official: true, rating: 4.8 },
        { store: 'Trendyol', seller: 'Kahve Uzmanı', price: 9950, shippingDays: 2, freeShipping: true, official: false, rating: 4.7 },
        { store: 'Hepsiburada', seller: 'Hepsiburada', price: 10190, shippingDays: 1, freeShipping: true, official: true, rating: 4.9 },
        { store: 'Teknosa', seller: 'Teknosa', price: 11490, shippingDays: 3, freeShipping: true, official: true, rating: 4.7 },
        { store: 'MediaMarkt', seller: 'MediaMarkt', price: 11890, shippingDays: 2, freeShipping: true, official: true, rating: 4.8 },
      ],
      history30: [10490, 10490, 10350, 10200, 10190, 10290, 9990, 9950, 9890, 9790, 9750, 9690],
    },
  ];

  // Uygulama Durumu
  const state = {
    activeTab: 'tara',
    scanMode: 'photo', // 'photo' | 'barcode'
    facingMode: 'environment',
    stream: null,
    torchOn: false,
    barcodeInterval: null,
    currentProduct: null,
    currentFilter: 'all',
    currentSort: 'price',
    serverHealth: { online: false, hasGemini: false, hasSerpApi: false },
    history: loadJSON(STORAGE_KEYS.history, []),
    favorites: loadJSON(STORAGE_KEYS.favorites, []),
    quality: Number(localStorage.getItem(STORAGE_KEYS.quality) || 80),
  };

  // Yardımcı Fonksiyonlar
  function enc(v) { return encodeURIComponent(v || ''); }
  function $(id) { return document.getElementById(id); }

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Depolama doluysa sessizce geç
    }
  }

  function formatTRY(num) {
    if (typeof num !== 'number' || Number.isNaN(num)) return '—';
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'TRY',
      maximumFractionDigits: 0,
    }).format(Math.round(num));
  }

  function formatDateTR(ts) {
    try {
      return new Intl.DateTimeFormat('tr-TR', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(ts));
    } catch {
      return '';
    }
  }

  function getLocalApiKey() {
    return (localStorage.getItem(STORAGE_KEYS.apiKey) || '').trim();
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 3200);
  }

  function escapeHTML(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getStoreInfo(name) {
    if (STORE_META[name]) return STORE_META[name];
    const clean = (name || 'M').trim();
    const short = clean.slice(0, 2).toUpperCase();
    return { short, color: '#374151', url: (q) => `https://www.google.com/search?tbm=shop&q=${enc(q)}` };
  }

  function minPriceOf(offers) {
    if (!offers || !offers.length) return 0;
    return Math.min(...offers.map((o) => Number(o.price) || Infinity));
  }

  function isLiveModeAvailable() {
    return state.serverHealth.hasGemini || Boolean(getLocalApiKey());
  }

  // ==================== TEMA YÖNETİMİ ====================
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_KEYS.theme, theme);
    const toggle = $('toggle-dark-mode');
    if (toggle) toggle.checked = theme === 'dark';
    if (state.currentProduct) renderPriceChart(state.currentProduct);
  }

  function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    if (saved === 'dark' || saved === 'light') {
      applyTheme(saved);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      applyTheme('dark');
    } else {
      applyTheme('light');
    }
  }

  // ==================== SEKME GEÇİŞİ ====================
  function switchTab(tab) {
    state.activeTab = tab;
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    const targetPanel = $(`panel-${tab}`);
    if (targetPanel) targetPanel.classList.add('active');

    document.querySelectorAll('.nav-pill, .bnav-item').forEach((btn) => {
      const t = btn.getAttribute('data-tab');
      btn.classList.toggle('active', t === tab || (tab === 'sonuc' && t === 'tara'));
    });

    if (tab !== 'tara') {
      stopCamera();
    }

    if (tab === 'gecmis') renderHistory();
    if (tab === 'favoriler') renderFavorites();
    if (tab === 'ayarlar') updateSettingsUI();

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function updateBadges() {
    const hc = $('dcount-gecmis');
    const fc = $('dcount-favoriler');
    if (state.history.length > 0) {
      hc.textContent = state.history.length;
      hc.hidden = false;
    } else {
      hc.hidden = true;
    }
    if (state.favorites.length > 0) {
      fc.textContent = state.favorites.length;
      fc.hidden = false;
    } else {
      fc.hidden = true;
    }
  }

  // ==================== SUNUCU SAĞLIK KONTROLÜ ====================
  async function checkServerHealth() {
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      state.serverHealth = {
        online: true,
        hasGemini: Boolean(data.hasGemini),
        hasSerpApi: Boolean(data.hasSerpApi),
      };
    } catch {
      state.serverHealth = { online: false, hasGemini: false, hasSerpApi: false };
    }
    updateModeChip();
    updateSettingsUI();
  }

  function updateModeChip() {
    const chip = $('mode-status-chip');
    const lbl = $('mode-status-label');
    if (isLiveModeAvailable()) {
      chip.classList.add('live');
      lbl.textContent = state.serverHealth.hasSerpApi ? 'Canlı + SerpApi' : 'Canlı AI Modu';
    } else {
      chip.classList.remove('live');
      lbl.textContent = 'Demo Modu';
    }
  }

  function updateSettingsUI() {
    const sServer = $('set-server-status');
    const sGemini = $('set-gemini-status');
    const sSerp = $('set-serpapi-status');
    if (sServer) {
      sServer.textContent = state.serverHealth.online ? 'Bağlı' : 'Çevrimdışı (Yerel)';
      sGemini.textContent = state.serverHealth.hasGemini
        ? 'Sunucuda Aktif'
        : getLocalApiKey()
          ? 'Tarayıcı Anahtarı Aktif'
          : 'Anahtar Yok (Demo)';
      sSerp.textContent = state.serverHealth.hasSerpApi ? 'Aktif' : 'Yapılandırılmadı';
    }

    const key = getLocalApiKey();
    $('api-key-saved-note').textContent = key
      ? `Anahtar kayıtlı (${key.slice(0, 6)}••••${key.slice(-4)})`
      : 'Kayıtlı yerel anahtar yok';
    $('btn-remove-api-key').hidden = !key;
    $('quality-slider').value = state.quality;
    $('quality-value').textContent = `${state.quality}%`;
    updateModeChip();
  }

  // ==================== KAMERA & BARKOD ====================
  async function startCamera() {
    const hint = $('camera-error-hint');
    if (hint) {
      hint.hidden = true;
      hint.textContent = '';
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const msg = window.isSecureContext
        ? 'Bu gömülü önizleme canlı kamerayı kısıtlıyor. "Telefon Kamerasıyla Çek" butonunu veya "Galeriden Seç"i kullanabilirsin.'
        : 'Canlı kamera yalnızca HTTPS veya localhost adresinde açılır. "Telefon Kamerasıyla Çek" butonunu kullanabilirsin.';
      if (hint) {
        hint.textContent = msg;
        hint.hidden = false;
      }
      showToast(msg);
      return;
    }

    stopCamera();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: state.facingMode },
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });

      state.stream = stream;
      const video = $('camera-video');
      video.srcObject = stream;
      await video.play();

      $('scanner-frame').classList.add('camera-active');
      $('camera-aux-controls').hidden = false;
      $('shutter-bar').hidden = false;

      // Flaş desteği kontrolü
      const track = stream.getVideoTracks()[0];
      const caps = track && track.getCapabilities ? track.getCapabilities() : {};
      $('btn-torch').hidden = !caps.torch;

      if (state.scanMode === 'barcode') {
        startBarcodeScanner();
      }
    } catch (err) {
      console.warn('Kamera hatası:', err);
      const msg = err && err.name === 'NotAllowedError'
        ? 'Kamera izni engellendi. Tarayıcı ayarlarından izin ver ya da "Telefon Kamerasıyla Çek" butonunu kullan.'
        : err && err.name === 'NotFoundError'
          ? 'Bu cihazda kullanılabilir kamera bulunamadı. "Galeriden Seç" ile fotoğraf yükleyebilirsin.'
          : 'Canlı kamera bu pencerede açılamadı. "Telefon Kamerasıyla Çek" butonunu veya "Galeriden Seç"i dene.';
      if (hint) {
        hint.textContent = msg;
        hint.hidden = false;
      }
      showToast(msg);
    }
  }

  function stopCamera() {
    stopBarcodeScanner();
    if (state.stream) {
      state.stream.getTracks().forEach((t) => t.stop());
      state.stream = null;
    }
    state.torchOn = false;
    $('btn-torch').classList.remove('on');
    $('scanner-frame').classList.remove('camera-active');
    $('camera-aux-controls').hidden = true;
    $('shutter-bar').hidden = true;
    const video = $('camera-video');
    video.srcObject = null;
  }

  async function toggleTorch() {
    if (!state.stream) return;
    const track = state.stream.getVideoTracks()[0];
    if (!track) return;
    try {
      state.torchOn = !state.torchOn;
      await track.applyConstraints({ advanced: [{ torch: state.torchOn }] });
      $('btn-torch').classList.toggle('on', state.torchOn);
    } catch {
      showToast('Flaş bu cihazda açılamıyor.');
    }
  }

  function setScanMode(mode) {
    state.scanMode = mode;
    $('mode-photo').classList.toggle('active', mode === 'photo');
    $('mode-photo').setAttribute('aria-selected', String(mode === 'photo'));
    $('mode-barcode').classList.toggle('active', mode === 'barcode');
    $('mode-barcode').setAttribute('aria-selected', String(mode === 'barcode'));

    $('scanner-frame').classList.toggle('barcode-mode', mode === 'barcode');
    $('viewfinder-hint').textContent = mode === 'barcode'
      ? 'Barkod veya QR kodu çizgiye hizala'
      : 'Ürünü çerçeveye hizala ve deklanşöre dokun';

    if (mode === 'barcode' && state.stream) {
      startBarcodeScanner();
    } else {
      stopBarcodeScanner();
    }
  }

  function startBarcodeScanner() {
    stopBarcodeScanner();
    if (!('BarcodeDetector' in window)) {
      showToast('Tarayıcı canlı barkod okumayı desteklemiyor. Barkod simgesine basıp numara girebilirsin.');
      return;
    }
    let detector;
    try {
      detector = new window.BarcodeDetector({
        formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'qr_code'],
      });
    } catch {
      return;
    }

    const video = $('camera-video');
    state.barcodeInterval = setInterval(async () => {
      if (!state.stream || video.readyState < 2) return;
      try {
        const codes = await detector.detect(video);
        if (codes && codes.length > 0 && codes[0].rawValue) {
          const val = codes[0].rawValue;
          stopBarcodeScanner();
          showToast(`Barkod okundu: ${val}`);
          const snap = captureVideoFrame();
          stopCamera();
          runAnalysis({ barcode: val, imageDataUrl: snap });
        }
      } catch {
        // Sessizce sonraki kareyi dene
      }
    }, 450);
  }

  function stopBarcodeScanner() {
    if (state.barcodeInterval) {
      clearInterval(state.barcodeInterval);
      state.barcodeInterval = null;
    }
  }

  function captureVideoFrame() {
    const video = $('camera-video');
    if (!video || !video.videoWidth) return '';
    const canvas = document.createElement('canvas');
    const maxDim = 960;
    let w = video.videoWidth;
    let h = video.videoHeight;
    if (w > maxDim || h > maxDim) {
      const ratio = Math.min(maxDim / w, maxDim / h);
      w = Math.round(w * ratio);
      h = Math.round(h * ratio);
    }
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, w, h);
    return canvas.toDataURL('image/jpeg', state.quality / 100);
  }

  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Dosya okunamadı'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => resolve(reader.result);
        img.onload = () => {
          const maxDim = 960;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxDim || h > maxDim) {
            const ratio = Math.min(maxDim / w, maxDim / h);
            w = Math.round(w * ratio);
            h = Math.round(h * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', state.quality / 100));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // ==================== ANALİZ MOTORU ====================
  function setStepProgress(stepNum) {
    document.querySelectorAll('#step-tracker .step-item').forEach((li) => {
      const n = Number(li.getAttribute('data-step'));
      li.classList.toggle('done', n < stepNum);
      li.classList.toggle('active', n === stepNum);
    });
  }

  function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

  async function runAnalysis({ sample = null, imageDataUrl = '', query = '', barcode = '' }) {
    switchTab('sonuc');
    $('analyzing-card').hidden = false;
    $('results-wrap').hidden = true;
    $('analyzing-thumb').src = sample ? sample.image : (imageDataUrl || './images/watch.jpg');
    $('analyzing-title').textContent = barcode
      ? `Barkod (${barcode}) sorgulanıyor...`
      : query
        ? `"${query}" için fiyatlar aranıyor...`
        : 'Fotoğraftaki ürün tanımlanıyor...';

    setStepProgress(1);
    await sleep(300);
    setStepProgress(2);

    let product = null;

    // 1) Örnek ürün tıklanmışsa ve canlı zorlanmadıysa hızlı göster (sunucu canlıysa yine canlı aranabilir)
    if (sample && !query) {
      await sleep(380);
      setStepProgress(3);
      await sleep(360);
      product = {
        ...sample,
        scannedAt: Date.now(),
        sourceMode: 'demo',
        storePrice: sample.defaultStorePrice || null,
      };
    }

    // 2) Sunucu üzerinden canlı analiz (Gemini Vision + Google Search Grounding / SerpApi)
    if (!product && state.serverHealth.online && (state.serverHealth.hasGemini || getLocalApiKey())) {
      try {
        setStepProgress(2);
        const headers = { 'Content-Type': 'application/json' };
        const localKey = getLocalApiKey();
        if (localKey) headers['X-Gemini-Key'] = localKey;

        const endpoint = imageDataUrl ? '/api/analyze' : '/api/search';
        const payload = imageDataUrl
          ? { image: imageDataUrl, query, barcode }
          : { query, barcode };

        const res = await fetch(endpoint, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
        });

        setStepProgress(3);
        if (!res.ok) throw new Error('Sunucu yanıtı başarısız');
        const data = await res.json();
        if (data && data.title) {
          product = {
            id: data.id || `scan-${Date.now()}`,
            category: data.category || 'Genel',
            brand: data.brand || '',
            title: data.title,
            query: data.query || data.title,
            barcode: data.barcode || barcode || '',
            confidence: data.confidence || 90,
            image: imageDataUrl || data.image || './images/watch.jpg',
            specs: Array.isArray(data.specs) ? data.specs : [],
            offers: Array.isArray(data.offers) ? data.offers : [],
            history30: Array.isArray(data.history30) ? data.history30 : [],
            scannedAt: Date.now(),
            sourceMode: data.sourceMode || 'live',
            storePrice: null,
          };
        }
      } catch (err) {
        console.warn('Canlı analiz hatası, demo moduna geçiliyor:', err);
        showToast('Canlı API bağlantısında sorun oldu, akıllı demo sonuç gösteriliyor.');
      }
    }

    // 2b) Sunucusuz ortamda (ör. GitHub Pages) tarayıcıdan doğrudan Gemini Vision + Google Search
    if (!product && !state.serverHealth.online && getLocalApiKey()) {
      try {
        setStepProgress(2);
        const direct = await callGeminiDirect({ apiKey: getLocalApiKey(), imageDataUrl, query, barcode });
        setStepProgress(3);
        if (direct && direct.title) {
          product = {
            ...direct,
            id: `direct-${Date.now()}`,
            image: imageDataUrl || './images/watch.jpg',
            history30: [],
            scannedAt: Date.now(),
            sourceMode: 'live',
            storePrice: null,
          };
        }
      } catch (err) {
        console.warn('Doğrudan Gemini çağrısı başarısız:', err);
        showToast('Gemini API anahtarı veya bağlantı hatası. Demo sonuç gösteriliyor.');
      }
    }

    // 3) Akıllı Demo / Barkod Eşleştirme Fallback
    if (!product) {
      await sleep(360);
      setStepProgress(3);
      await sleep(380);
      product = buildSmartFallbackProduct({ imageDataUrl, query, barcode });
    }

    state.currentProduct = product;
    saveToHistory(product);
    renderResults(product);
  }

  async function callGeminiDirect({ apiKey, imageDataUrl, query, barcode }) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const parts = [];
    const imgMatch = typeof imageDataUrl === 'string' && imageDataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
    if (imgMatch) {
      parts.push({ inline_data: { mime_type: imgMatch[1], data: imgMatch[2] } });
    }
    const prompt = `Sen bir Türkiye alışveriş ve fiyat araştırma asistanısın (FiyatLens).
${imgMatch ? 'Fotoğraftaki ürünün marka, model, renk ve kategorisini tespit et.' : 'Verilen arama/barkoddan ürünü tespit et.'}
${barcode ? `Barkod: ${barcode}` : ''}
${query ? `Arama ipucu: ${query}` : ''}
Google Arama aracını kullanarak Türkiye'deki güncel online fiyatları (TRY / TL) araştır.
Yanıtını YALNIZCA geçerli bir JSON nesnesi olarak döndür:
{"brand":"","title":"","query":"","category":"Saat|Elektronik|Ayakkabı|Mutfak|Genel","barcode":"${barcode || ''}","confidence":92,"specs":[],"offers":[{"store":"Amazon.com.tr","seller":"","price":0,"shippingDays":2,"freeShipping":true,"official":true,"rating":4.8,"url":"https://..."}]}`;
    parts.push({ text: prompt });

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        tools: [{ google_search: {} }],
        generationConfig: { temperature: 0.2 },
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const rawText = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('\n').trim();
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('JSON bulunamadı');
    const parsed = JSON.parse(jsonMatch[0]);
    const offers = Array.isArray(parsed.offers)
      ? parsed.offers
          .map((o) => ({
            store: String(o.store || 'Online Mağaza'),
            seller: String(o.seller || o.store || 'Satıcı'),
            price: (() => {
              if (typeof o.price === 'number' && Number.isFinite(o.price)) return Math.round(o.price);
              let s = String(o.price || '').replace(/[^\d.,]/g, '');
              if (!s) return 0;
              if (s.includes('.') && s.includes(',')) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
              else if (s.includes('.') && s.split('.').pop().length === 3) s = s.replace(/\./g, '');
              else if (s.includes(',')) s = s.split(',').pop().length === 3 ? s.replace(/,/g, '') : s.replace(',', '.');
              return Math.round(Number(s) || 0);
            })(),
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
      title: parsed.title || query || 'Ürün',
      query: parsed.query || parsed.title || query,
      category: parsed.category || 'Genel',
      barcode: parsed.barcode || barcode || '',
      confidence: Math.min(99, Math.max(50, Number(parsed.confidence) || 90)),
      specs: Array.isArray(parsed.specs) ? parsed.specs.slice(0, 5) : [],
      offers,
    };
  }

  function buildSmartFallbackProduct({ imageDataUrl, query, barcode }) {
    const qLower = (query || '').toLowerCase();

    // Barkod eşleşmesi
    if (barcode) {
      const matchBarcode = SAMPLE_PRODUCTS.find((p) => p.barcode === barcode.trim());
      if (matchBarcode) {
        return {
          ...matchBarcode,
          image: imageDataUrl || matchBarcode.image,
          scannedAt: Date.now(),
          sourceMode: 'demo',
          storePrice: matchBarcode.defaultStorePrice || null,
        };
      }
    }

    // Anahtar kelime eşleşmesi
    if (qLower) {
      const matched = SAMPLE_PRODUCTS.find((p) =>
        p.title.toLowerCase().includes(qLower) ||
        p.brand.toLowerCase().includes(qLower) ||
        p.category.toLowerCase().includes(qLower) ||
        (qLower.includes('saat') && p.id === 'sample-watch') ||
        (qLower.includes('kulak') && p.id === 'sample-headphones') ||
        ((qLower.includes('ayakkab') || qLower.includes('sneaker')) && p.id === 'sample-sneakers') ||
        ((qLower.includes('kahve') || qLower.includes('espresso')) && p.id === 'sample-espresso')
      );
      if (matched) {
        return {
          ...matched,
          image: imageDataUrl || matched.image,
          scannedAt: Date.now(),
          sourceMode: 'demo',
          storePrice: matched.defaultStorePrice || null,
        };
      }
    }

    // Genel özel sorgu veya yeni yüklenen fotoğraf
    const cleanTitle = query
      ? query.trim()
      : barcode
        ? `Barkodlu Ürün (${barcode})`
        : 'Görselden Algılanan Ürün (Demo)';
    const searchQuery = query || barcode || 'Seiko Presage SRPB41J1';
    const basePrice = query
      ? 2500 + (hashString(cleanTitle) % 9000)
      : 18490;

    return {
      id: `demo-${hashString(cleanTitle + Date.now())}`,
      category: query ? 'Ürün Araması' : 'Demo Analizi',
      brand: query ? cleanTitle.split(' ')[0] : 'Demo Modu',
      title: cleanTitle,
      query: searchQuery,
      barcode: barcode || '',
      confidence: query ? 94 : 88,
      image: imageDataUrl || './images/watch.jpg',
      specs: query
        ? ['Türkiye Fiyat Karşılaştırması', 'Gerçek Site Linkleri Hazır']
        : ['Canlı görsel tanıma için Gemini API anahtarı ekleyin'],
      offers: [
        { store: 'Amazon.com.tr', seller: 'Amazon Türkiye', price: Math.round(basePrice * 0.96), shippingDays: 1, freeShipping: true, official: true, rating: 4.9 },
        { store: 'Trendyol', seller: 'Yetkili Satıcı', price: Math.round(basePrice), shippingDays: 2, freeShipping: true, official: true, rating: 4.8 },
        { store: 'Hepsiburada', seller: 'Hepsiburada', price: Math.round(basePrice * 1.03), shippingDays: 1, freeShipping: true, official: true, rating: 4.8 },
        { store: 'N11', seller: 'Online Mağaza', price: Math.round(basePrice * 1.07), shippingDays: 3, freeShipping: true, official: false, rating: 4.5 },
        { store: 'Pazarama', seller: 'Pazaryeri Satıcısı', price: Math.round(basePrice * 1.11), shippingDays: 4, freeShipping: false, official: false, rating: 4.4 },
      ],
      history30: Array.from({ length: 12 }, (_, i) =>
        Math.round(basePrice * (1.06 - i * 0.008 + Math.sin(i * 1.3) * 0.012))
      ),
      scannedAt: Date.now(),
      sourceMode: 'demo',
      storePrice: null,
    };
  }

  function hashString(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
      h = ((h << 5) - h) + str.charCodeAt(i);
      h |= 0;
    }
    return Math.abs(h);
  }

  // ==================== SONUÇ EKRANI ====================
  function renderResults(product) {
    $('analyzing-card').hidden = true;
    $('results-wrap').hidden = false;

    const isLive = product.sourceMode === 'live' || product.sourceMode === 'live+serpapi';
    const noticeBar = $('result-notice-bar');
    noticeBar.classList.toggle('live', isLive);
    $('result-notice-text').textContent = isLive
      ? 'Canlı yapay zeka ürün tanıma ve Türkiye web fiyat araması ile getirildi.'
      : 'Demo Modu aktif: Fiyatlar örnektir. Aşağıdaki mağaza kısayollarından gerçek canlı fiyatları tek tıkla açabilir veya Ayarlar’dan Gemini API anahtarı ekleyebilirsin.';
    $('btn-goto-settings').hidden = isLive;

    $('res-image').src = product.image || './images/watch.jpg';
    $('res-category').textContent = product.category || 'Ürün';
    $('res-confidence').textContent = `%${product.confidence || 92} Eşleşme`;
    if (product.barcode) {
      $('res-barcode').textContent = `EAN: ${product.barcode}`;
      $('res-barcode').hidden = false;
    } else {
      $('res-barcode').hidden = true;
    }

    $('res-title').textContent = product.title;
    $('res-brand').textContent = product.brand ? `Marka: ${product.brand}` : `Arama sorgusu: ${product.query}`;
    $('res-specs').innerHTML = (product.specs || [])
      .map((s) => `<span class="spec-chip">${escapeHTML(s)}</span>`)
      .join('');

    $('refine-form').hidden = true;
    $('refine-input').value = product.query || product.title;

    // En düşük / ortalama / en yüksek fiyat özeti
    const prices = product.offers.map((o) => Number(o.price)).filter((n) => n > 0);
    const minP = prices.length ? Math.min(...prices) : 0;
    const maxP = prices.length ? Math.max(...prices) : 0;
    const avgP = prices.length ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length) : 0;
    const bestOffer = product.offers.find((o) => Number(o.price) === minP) || product.offers[0];

    $('res-best-price').textContent = formatTRY(minP);
    $('res-best-store').textContent = bestOffer
      ? `${bestOffer.store} • ${bestOffer.seller}${bestOffer.freeShipping ? ' • Ücretsiz kargo' : ''}`
      : 'Teklif bulunamadı';
    $('res-min-lbl').textContent = formatTRY(minP);
    $('res-avg-lbl').textContent = formatTRY(avgP);
    $('res-max-lbl').textContent = formatTRY(maxP);
    const pct = maxP > minP ? Math.max(18, Math.round(((avgP - minP) / (maxP - minP)) * 100)) : 50;
    $('range-fill').style.width = `${pct}%`;

    // Mağaza fiyat karşılaştırma kutusu
    $('store-price-input').value = product.storePrice || '';
    updateSavingsCalculation();

    // Gerçek site hızlı linkleri
    $('quick-query-preview').textContent = `"${product.query}"`;
    const jumpStores = ['Akakçe', 'Cimri', 'Google Alışveriş', 'Trendyol', 'Hepsiburada', 'Amazon.com.tr', 'N11'];
    $('quick-links-row').innerHTML = jumpStores.map((name) => {
      const meta = getStoreInfo(name);
      return `<a class="store-jump-link" href="${meta.url(product.query)}" target="_blank" rel="noopener noreferrer">
        <span class="jump-dot" style="background:${meta.color}"></span>
        ${escapeHTML(name)} ↗
      </a>`;
    }).join('');

    // Filtre ve sıralamayı uygula
    state.currentFilter = 'all';
    document.querySelectorAll('.filter-chips .chip').forEach((c) => {
      c.classList.toggle('active', c.getAttribute('data-filter') === 'all');
    });
    $('sort-select').value = state.currentSort;

    renderOffers();
    renderPriceChart(product);
    updateFavAlarmButtons();
  }

  function updateSavingsCalculation() {
    const product = state.currentProduct;
    if (!product) return;
    const rawVal = Number($('store-price-input').value);
    const box = $('savings-result');
    $('btn-clear-store-price').hidden = !rawVal;

    const minP = minPriceOf(product.offers);
    if (!rawVal || rawVal <= 0 || !minP) {
      box.className = 'savings-result neutral';
      box.textContent = 'Mağaza etiket fiyatını girdiğinde online alışverişte ne kadar tasarruf edeceğini anında hesaplarız.';
      return;
    }

    // Mağaza fiyatını geçmişte de sakla
    product.storePrice = rawVal;
    const histItem = state.history.find((h) => h.id === product.id);
    if (histItem) {
      histItem.storePrice = rawVal;
      saveJSON(STORAGE_KEYS.history, state.history);
    }

    const diff = rawVal - minP;
    const pct = Math.round((Math.abs(diff) / rawVal) * 100);
    if (diff > 0) {
      box.className = 'savings-result good';
      box.textContent = `İnternetten alırsan ${formatTRY(diff)} tasarruf edersin (%${pct} daha uygun).`;
    } else if (diff < 0) {
      box.className = 'savings-result store-wins';
      box.textContent = `Mağaza fiyatı çok iyi! En ucuz online tekliften ${formatTRY(Math.abs(diff))} daha uygun.`;
    } else {
      box.className = 'savings-result neutral';
      box.textContent = 'Mağaza fiyatı internetteki en düşük fiyatla birebir aynı.';
    }
  }

  function renderOffers() {
    const product = state.currentProduct;
    if (!product) return;

    const minP = minPriceOf(product.offers);
    let list = [...product.offers];

    if (state.currentFilter === 'free') {
      list = list.filter((o) => o.freeShipping);
    } else if (state.currentFilter === 'official') {
      list = list.filter((o) => o.official);
    }

    if (state.currentSort === 'price') {
      list.sort((a, b) => a.price - b.price);
    } else if (state.currentSort === 'shipping') {
      list.sort((a, b) => (a.shippingDays || 9) - (b.shippingDays || 9) || a.price - b.price);
    } else if (state.currentSort === 'rating') {
      list.sort((a, b) => (b.rating || 0) - (a.rating || 0) || a.price - b.price);
    }

    $('offers-count').textContent = `(${list.length})`;

    if (!list.length) {
      $('offers-list').innerHTML = `<div class="empty-state" style="padding:26px"><p class="empty-title">Bu filtreye uyan teklif yok</p><p class="empty-sub">Filtreyi "Tümü" olarak değiştirerek tüm mağazaları görebilirsin.</p></div>`;
      return;
    }

    $('offers-list').innerHTML = list.map((offer) => {
      const meta = getStoreInfo(offer.store);
      const isBest = Number(offer.price) === minP;
      const diff = Number(offer.price) - minP;
      const href = offer.url || meta.url(product.query);
      const shippingText = offer.freeShipping
        ? `Ücretsiz kargo • ${offer.shippingDays || 2} gün`
        : `Standart kargo • ${offer.shippingDays || 3} gün`;

      return `<article class="offer-row ${isBest ? 'is-best' : ''}">
        <div class="store-badge" style="background:${meta.color}" aria-hidden="true">${escapeHTML(meta.short)}</div>
        <div class="offer-info">
          <div class="offer-store-line">
            <span class="offer-store-name">${escapeHTML(offer.store)}</span>
            ${isBest ? '<span class="mini-badge best">En Ucuz</span>' : ''}
            ${offer.official ? '<span class="mini-badge official">Yetkili</span>' : ''}
          </div>
          <div class="offer-sub">
            <span>${escapeHTML(offer.seller || offer.store)}</span>
            <span>${shippingText}</span>
            ${offer.rating ? `<span>★ ${offer.rating}</span>` : ''}
          </div>
        </div>
        <div class="offer-right">
          <div>
            <div class="offer-price">${formatTRY(Number(offer.price))}</div>
            <div class="offer-diff">${isBest ? 'En iyi teklif' : `+${formatTRY(diff)}`}</div>
          </div>
          <a class="offer-go" href="${escapeHTML(href)}" target="_blank" rel="noopener noreferrer">Mağazaya Git ↗</a>
        </div>
      </article>`;
    }).join('');
  }

  function renderPriceChart(product) {
    const data = product.history30 && product.history30.length >= 2
      ? product.history30
      : [];
    const container = $('price-chart');
    if (!data.length) {
      container.innerHTML = '<p style="color:var(--text-subtle);font-size:0.86rem">Bu ürün için henüz fiyat geçmişi verisi yok.</p>';
      $('trend-pill').textContent = '';
      return;
    }

    const first = data[0];
    const last = data[data.length - 1];
    const changePct = (((last - first) / first) * 100).toFixed(1);
    const pill = $('trend-pill');
    if (last <= first) {
      pill.className = 'trend-pill';
      pill.textContent = `Son 30 gün: %${Math.abs(changePct)} düştü`;
    } else {
      pill.className = 'trend-pill up';
      pill.textContent = `Son 30 gün: +%${changePct} yükseldi`;
    }

    $('chart-caption').textContent = product.sourceMode === 'demo'
      ? 'Örnek/tahmini fiyat eğilimi grafiği'
      : 'Gözlemlenen fiyat eğilimi';

    const W = 680;
    const H = 190;
    const padL = 58;
    const padR = 18;
    const padT = 18;
    const padB = 28;
    const min = Math.min(...data) * 0.985;
    const max = Math.max(...data) * 1.015;
    const span = max - min || 1;

    const pts = data.map((v, i) => {
      const x = padL + (i / (data.length - 1)) * (W - padL - padR);
      const y = padT + ((max - v) / span) * (H - padT - padB);
      return { x, y, v };
    });

    const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const areaPath = `${linePath} L${pts[pts.length - 1].x.toFixed(1)},${H - padB} L${pts[0].x.toFixed(1)},${H - padB} Z`;

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const stroke = isDark ? '#22B58D' : '#0D7A5F';
    const gridColor = isDark ? '#27312D' : '#E3E7E1';
    const textColor = isDark ? '#9AA6A0' : '#6A746E';

    const yTicks = [max, (max + min) / 2, min].map((val) => {
      const y = padT + ((max - val) / span) * (H - padT - padB);
      return `
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="${gridColor}" stroke-dasharray="4 4" />
        <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="${textColor}" font-size="11" font-family="Inter, sans-serif">${formatTRY(val)}</text>
      `;
    }).join('');

    const lastPt = pts[pts.length - 1];

    container.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="30 günlük fiyat grafiği">
      <defs>
        <linearGradient id="priceAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${stroke}" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="${stroke}" stop-opacity="0.01"/>
        </linearGradient>
      </defs>
      ${yTicks}
      <path d="${areaPath}" fill="url(#priceAreaGrad)" />
      <path d="${linePath}" fill="none" stroke="${stroke}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
      <circle cx="${lastPt.x.toFixed(1)}" cy="${lastPt.y.toFixed(1)}" r="5" fill="${stroke}" />
      <text x="${padL}" y="${H - 8}" fill="${textColor}" font-size="11" font-family="Inter, sans-serif">30 gün önce</text>
      <text x="${(W - padR) / 2 + padL / 2}" y="${H - 8}" text-anchor="middle" fill="${textColor}" font-size="11" font-family="Inter, sans-serif">15 gün önce</text>
      <text x="${W - padR}" y="${H - 8}" text-anchor="end" fill="${textColor}" font-size="11" font-family="Inter, sans-serif">Bugün</text>
    </svg>`;
  }

  // ==================== GEÇMİŞ & FAVORİLER ====================
  function saveToHistory(product) {
    const existingIdx = state.history.findIndex((h) => h.id === product.id);
    const entry = {
      ...product,
      image: product.image && product.image.length > 200000 ? '' : product.image,
    };
    if (existingIdx !== -1) state.history.splice(existingIdx, 1);
    state.history.unshift(entry);
    state.history = state.history.slice(0, 25);
    saveJSON(STORAGE_KEYS.history, state.history);
    updateBadges();
  }

  function getFavItem(productId) {
    return state.favorites.find((f) => f.id === productId);
  }

  function updateFavAlarmButtons() {
    const p = state.currentProduct;
    if (!p) return;
    const fav = getFavItem(p.id);
    const favBtn = $('btn-fav-toggle');
    const alarmBtn = $('btn-alarm-open');

    favBtn.classList.toggle('active-fav', Boolean(fav));
    $('fav-toggle-label').textContent = fav ? 'Favorilerde' : 'Favorile';

    const hasAlarm = Boolean(fav && fav.alarmPrice);
    alarmBtn.classList.toggle('active-alarm', hasAlarm);
    $('alarm-btn-label').textContent = hasAlarm ? `Alarm: ${formatTRY(fav.alarmPrice)}` : 'Alarm Kur';
  }

  function toggleFavoriteCurrent() {
    const p = state.currentProduct;
    if (!p) return;
    const idx = state.favorites.findIndex((f) => f.id === p.id);
    if (idx !== -1) {
      state.favorites.splice(idx, 1);
      showToast('Favorilerden çıkarıldı.');
    } else {
      state.favorites.unshift({
        ...p,
        image: p.image && p.image.length > 200000 ? '' : p.image,
        alarmPrice: null,
        savedAt: Date.now(),
      });
      showToast('Favorilere eklendi!');
    }
    saveJSON(STORAGE_KEYS.favorites, state.favorites);
    updateBadges();
    updateFavAlarmButtons();
  }

  function renderHistory() {
    const list = $('history-list');
    const empty = $('history-empty');
    if (!state.history.length) {
      list.innerHTML = '';
      empty.hidden = false;
      return;
    }
    empty.hidden = true;
    list.innerHTML = state.history.map((item, idx) => {
      const minP = minPriceOf(item.offers);
      const savedDiff = item.storePrice ? item.storePrice - minP : 0;
      const thumb = item.image || './images/watch.jpg';
      return `<div class="saved-card">
        <img class="saved-thumb" src="${escapeHTML(thumb)}" alt="${escapeHTML(item.title)}" />
        <div class="saved-body">
          <div class="saved-title">${escapeHTML(item.title)}</div>
          <div class="saved-price">${formatTRY(minP)}</div>
          <div class="saved-meta">${formatDateTR(item.scannedAt)}${savedDiff > 0 ? ` • ${formatTRY(savedDiff)} tasarruf` : ''}</div>
        </div>
        <div class="saved-actions">
          <button type="button" class="btn btn-outline btn-sm" data-open-history="${idx}">Aç</button>
          <button type="button" class="text-link danger" data-del-history="${idx}">Sil</button>
        </div>
      </div>`;
    }).join('');
  }

  function renderFavorites() {
    const list = $('favorites-list');
    const empty = $('favorites-empty');
    if (!state.favorites.length) {
      list.innerHTML = '';
      empty.hidden = false;
      return;
    }
    empty.hidden = true;
    list.innerHTML = state.favorites.map((item, idx) => {
      const minP = minPriceOf(item.offers);
      const hit = item.alarmPrice && minP <= item.alarmPrice;
      const thumb = item.image || './images/watch.jpg';
      return `<div class="saved-card">
        <img class="saved-thumb" src="${escapeHTML(thumb)}" alt="${escapeHTML(item.title)}" />
        <div class="saved-body">
          <div class="saved-title">${escapeHTML(item.title)}</div>
          <div class="saved-price">${formatTRY(minP)}</div>
          <div class="saved-meta">${escapeHTML(item.category || 'Ürün')}</div>
          ${item.alarmPrice
            ? `<span class="alarm-pill ${hit ? 'hit' : ''}">${hit ? 'Hedef tuttu!' : `Alarm: ${formatTRY(item.alarmPrice)}`}</span>`
            : ''}
        </div>
        <div class="saved-actions">
          <button type="button" class="btn btn-outline btn-sm" data-open-fav="${idx}">Aç</button>
          <button type="button" class="text-link danger" data-del-fav="${idx}">Kaldır</button>
        </div>
      </div>`;
    }).join('');
  }

  // ==================== ÖRNEK ÜRÜNLER ====================
  function renderSamples() {
    $('samples-grid').innerHTML = SAMPLE_PRODUCTS.map((p) => {
      const minP = minPriceOf(p.offers);
      return `<button type="button" class="sample-card" data-sample-id="${p.id}">
        <div class="sample-img-wrap">
          <img src="${p.image}" alt="${escapeHTML(p.title)}" loading="lazy" />
        </div>
        <div class="sample-meta">
          <div class="sample-cat">${escapeHTML(p.category)}</div>
          <div class="sample-name">${escapeHTML(p.title)}</div>
          <div class="sample-price">${formatTRY(minP)}’den başlayan</div>
        </div>
      </button>`;
    }).join('');
  }

  // ==================== MODALLAR ====================
  function openAlarmModal() {
    const p = state.currentProduct;
    if (!p) return;
    const minP = minPriceOf(p.offers);
    const fav = getFavItem(p.id);
    $('alarm-product-name').textContent = p.title;
    $('alarm-current-price').textContent = formatTRY(minP);
    $('alarm-target-input').value = fav && fav.alarmPrice ? fav.alarmPrice : Math.round(minP * 0.9);
    $('btn-alarm-delete').hidden = !(fav && fav.alarmPrice);
    $('alarm-modal').hidden = false;
  }

  function closeAlarmModal() {
    $('alarm-modal').hidden = true;
  }

  function openBarcodeModal() {
    $('barcode-modal').hidden = false;
    setTimeout(() => $('barcode-input').focus(), 50);
  }

  function closeBarcodeModal() {
    $('barcode-modal').hidden = true;
  }

  // ==================== EVENT LISTENERS ====================
  function bindEvents() {
    // Navigasyon
    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
    });
    document.querySelectorAll('[data-goto]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-goto')));
    });
    $('brand-home').addEventListener('click', (e) => {
      e.preventDefault();
      switchTab('tara');
    });
    $('btn-back-scan').addEventListener('click', () => switchTab('tara'));
    $('btn-goto-settings').addEventListener('click', () => switchTab('ayarlar'));

    // Tema
    $('theme-toggle').addEventListener('click', () => {
      const curr = document.documentElement.getAttribute('data-theme');
      applyTheme(curr === 'dark' ? 'light' : 'dark');
    });
    $('toggle-dark-mode').addEventListener('change', (e) => {
      applyTheme(e.target.checked ? 'dark' : 'light');
    });

    // Kamera kontrolleri
    $('btn-start-camera').addEventListener('click', startCamera);
    $('btn-stop-camera').addEventListener('click', stopCamera);
    $('btn-torch').addEventListener('click', toggleTorch);
    $('btn-flip').addEventListener('click', () => {
      state.facingMode = state.facingMode === 'environment' ? 'user' : 'environment';
      startCamera();
    });
    $('mode-photo').addEventListener('click', () => setScanMode('photo'));
    $('mode-barcode').addEventListener('click', () => {
      setScanMode('barcode');
      if (!state.stream) showToast('Canlı okuma için kamerayı aç veya barkod numarası gir.');
    });
    $('btn-barcode-quick').addEventListener('click', openBarcodeModal);

    // Deklanşör
    $('btn-shutter').addEventListener('click', () => {
      const dataUrl = captureVideoFrame();
      stopCamera();
      if (dataUrl) {
        runAnalysis({ imageDataUrl: dataUrl });
      }
    });

    // Fotoğraf seçme
    async function handleFileSelect(e) {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      stopCamera();
      try {
        const compressed = await compressImageFile(file);
        runAnalysis({ imageDataUrl: compressed });
      } catch {
        showToast('Fotoğraf işlenemedi.');
      }
    }
    $('file-input').addEventListener('change', handleFileSelect);
    $('file-input-live').addEventListener('change', handleFileSelect);
    const nativeCam = $('native-camera-input');
    if (nativeCam) nativeCam.addEventListener('change', handleFileSelect);

    // Sürükle-bırak
    const frame = $('scanner-frame');
    ['dragenter', 'dragover'].forEach((ev) => {
      frame.addEventListener(ev, (e) => {
        e.preventDefault();
        frame.classList.add('drag-over');
      });
    });
    ['dragleave', 'drop'].forEach((ev) => {
      frame.addEventListener(ev, (e) => {
        e.preventDefault();
        frame.classList.remove('drag-over');
      });
    });
    frame.addEventListener('drop', async (e) => {
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (!file || !file.type.startsWith('image/')) return;
      stopCamera();
      const compressed = await compressImageFile(file);
      runAnalysis({ imageDataUrl: compressed });
    });

    // Manuel arama
    $('manual-search-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const q = $('manual-search-input').value.trim();
      if (!q) return;
      const isBarcode = /^\d{8,14}$/.test(q);
      if (isBarcode) {
        runAnalysis({ barcode: q });
      } else {
        runAnalysis({ query: q });
      }
    });

    // Örnek ürünler
    $('samples-grid').addEventListener('click', (e) => {
      const card = e.target.closest('[data-sample-id]');
      if (!card) return;
      const sample = SAMPLE_PRODUCTS.find((p) => p.id === card.getAttribute('data-sample-id'));
      if (sample) runAnalysis({ sample });
    });

    // Ürün adını düzenleme / yeniden arama
    $('btn-edit-query').addEventListener('click', () => {
      const form = $('refine-form');
      form.hidden = !form.hidden;
      if (!form.hidden) $('refine-input').focus();
    });
    $('refine-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const q = $('refine-input').value.trim();
      if (!q) return;
      runAnalysis({ query: q, imageDataUrl: state.currentProduct ? state.currentProduct.image : '' });
    });

    // Mağaza fiyat karşılaştırması
    $('store-price-input').addEventListener('input', updateSavingsCalculation);
    $('btn-clear-store-price').addEventListener('click', () => {
      $('store-price-input').value = '';
      if (state.currentProduct) state.currentProduct.storePrice = null;
      updateSavingsCalculation();
    });

    // Filtre & sıralama
    document.querySelectorAll('.filter-chips .chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('.filter-chips .chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        state.currentFilter = chip.getAttribute('data-filter');
        renderOffers();
      });
    });
    $('sort-select').addEventListener('change', (e) => {
      state.currentSort = e.target.value;
      renderOffers();
    });

    // Favori & Alarm
    $('btn-fav-toggle').addEventListener('click', toggleFavoriteCurrent);
    $('btn-alarm-open').addEventListener('click', openAlarmModal);
    $('btn-alarm-close').addEventListener('click', closeAlarmModal);
    $('alarm-modal').addEventListener('click', (e) => {
      if (e.target === $('alarm-modal')) closeAlarmModal();
    });
    document.querySelectorAll('[data-pct]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!state.currentProduct) return;
        const minP = minPriceOf(state.currentProduct.offers);
        const pct = Number(btn.getAttribute('data-pct'));
        $('alarm-target-input').value = Math.round(minP * (1 - pct / 100));
      });
    });
    $('alarm-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const p = state.currentProduct;
      if (!p) return;
      const target = Number($('alarm-target-input').value);
      if (!target || target <= 0) return;
      let fav = getFavItem(p.id);
      if (!fav) {
        fav = { ...p, image: p.image && p.image.length > 200000 ? '' : p.image, savedAt: Date.now() };
        state.favorites.unshift(fav);
      }
      fav.alarmPrice = target;
      saveJSON(STORAGE_KEYS.favorites, state.favorites);
      updateBadges();
      updateFavAlarmButtons();
      closeAlarmModal();
      showToast(`Fiyat alarmı kuruldu: ${formatTRY(target)}`);
    });
    $('btn-alarm-delete').addEventListener('click', () => {
      const p = state.currentProduct;
      const fav = p && getFavItem(p.id);
      if (fav) {
        fav.alarmPrice = null;
        saveJSON(STORAGE_KEYS.favorites, state.favorites);
        updateFavAlarmButtons();
        showToast('Fiyat alarmı kaldırıldı.');
      }
      closeAlarmModal();
    });

    // Barkod Modal
    $('btn-barcode-close').addEventListener('click', closeBarcodeModal);
    $('barcode-modal').addEventListener('click', (e) => {
      if (e.target === $('barcode-modal')) closeBarcodeModal();
    });
    document.querySelectorAll('[data-sample-ean]').forEach((btn) => {
      btn.addEventListener('click', () => {
        $('barcode-input').value = btn.getAttribute('data-sample-ean');
      });
    });
    $('barcode-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const code = $('barcode-input').value.trim();
      if (!code) return;
      closeBarcodeModal();
      stopCamera();
      runAnalysis({ barcode: code });
    });

    // Geçmiş & Favoriler listesi tıklamaları
    $('history-list').addEventListener('click', (e) => {
      const openBtn = e.target.closest('[data-open-history]');
      const delBtn = e.target.closest('[data-del-history]');
      if (openBtn) {
        const item = state.history[Number(openBtn.getAttribute('data-open-history'))];
        if (item) {
          state.currentProduct = item;
          switchTab('sonuc');
          renderResults(item);
        }
      } else if (delBtn) {
        state.history.splice(Number(delBtn.getAttribute('data-del-history')), 1);
        saveJSON(STORAGE_KEYS.history, state.history);
        updateBadges();
        renderHistory();
      }
    });

    $('btn-clear-history').addEventListener('click', () => {
      if (!state.history.length) return;
      state.history = [];
      saveJSON(STORAGE_KEYS.history, state.history);
      updateBadges();
      renderHistory();
      showToast('Tarama geçmişi temizlendi.');
    });

    $('favorites-list').addEventListener('click', (e) => {
      const openBtn = e.target.closest('[data-open-fav]');
      const delBtn = e.target.closest('[data-del-fav]');
      if (openBtn) {
        const item = state.favorites[Number(openBtn.getAttribute('data-open-fav'))];
        if (item) {
          state.currentProduct = item;
          switchTab('sonuc');
          renderResults(item);
        }
      } else if (delBtn) {
        state.favorites.splice(Number(delBtn.getAttribute('data-del-fav')), 1);
        saveJSON(STORAGE_KEYS.favorites, state.favorites);
        updateBadges();
        renderFavorites();
      }
    });

    $('btn-check-alarms').addEventListener('click', () => {
      if (!state.favorites.length) {
        showToast('Kontrol edilecek favori ürün yok.');
        return;
      }
      const hits = state.favorites.filter((f) => f.alarmPrice && minPriceOf(f.offers) <= f.alarmPrice).length;
      showToast(hits > 0
        ? `${hits} üründe hedef fiyat tuttu!`
        : 'Tüm favori ürünler kontrol edildi, hedef altına düşen yok.');
      renderFavorites();
    });

    // Ayarlar
    $('btn-save-api-key').addEventListener('click', () => {
      const val = $('gemini-key-input').value.trim();
      if (!val) {
        showToast('Lütfen geçerli bir Gemini API anahtarı gir.');
        return;
      }
      localStorage.setItem(STORAGE_KEYS.apiKey, val);
      $('gemini-key-input').value = '';
      updateSettingsUI();
      showToast('Yerel Gemini API anahtarı kaydedildi!');
    });

    $('btn-remove-api-key').addEventListener('click', () => {
      localStorage.removeItem(STORAGE_KEYS.apiKey);
      updateSettingsUI();
      showToast('Yerel API anahtarı silindi.');
    });

    $('quality-slider').addEventListener('input', (e) => {
      state.quality = Number(e.target.value);
      localStorage.setItem(STORAGE_KEYS.quality, String(state.quality));
      $('quality-value').textContent = `${state.quality}%`;
    });

    $('btn-reset-demo').addEventListener('click', () => {
      state.history = SAMPLE_PRODUCTS.slice(0, 2).map((p) => ({
        ...p,
        scannedAt: Date.now() - Math.floor(Math.random() * 86400000),
        sourceMode: 'demo',
        storePrice: p.defaultStorePrice,
      }));
      state.favorites = [{
        ...SAMPLE_PRODUCTS[0],
        alarmPrice: 17900,
        savedAt: Date.now(),
      }];
      saveJSON(STORAGE_KEYS.history, state.history);
      saveJSON(STORAGE_KEYS.favorites, state.favorites);
      updateBadges();
      showToast('Örnek geçmiş ve favori verileri yüklendi.');
    });

    $('btn-wipe-all').addEventListener('click', () => {
      state.history = [];
      state.favorites = [];
      localStorage.removeItem(STORAGE_KEYS.history);
      localStorage.removeItem(STORAGE_KEYS.favorites);
      updateBadges();
      renderHistory();
      renderFavorites();
      showToast('Tüm yerel veriler silindi.');
    });
  }

  // ==================== BAŞLATMA ====================
  function init() {
    initTheme();
    renderSamples();
    updateBadges();
    bindEvents();
    checkServerHealth();

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      });
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
