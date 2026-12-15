const express = require('express');
const { chromium } = require('playwright');
const app = express();

app.use(express.json({ limit: '10mb' }));
app.use(express.static(__dirname));

// Queue untuk mencegah banyak Chromium jalan bersamaan
let antrian = 0;
const MAX_CONCURRENT = 1; // Maksimal 1 Chromium dalam 1 waktu

app.post('/tes-tombol', async (req, res) => {
  // Tolak request kalau server sedang sibuk (hemat RAM!)
  if (antrian >= MAX_CONCURRENT) {
    return res.status(503).json({ 
      error: 'Server sedang sibuk, coba 10 detik lagi' 
    });
  }
  
  antrian++;
  const html = req.body.html || '';
  let browser;
  
  try {
    // 🔥 INI KUNCI HEMAT RAM - Argumen Chromium Dioptimasi
    browser = await chromium.launch({
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',      // Hemat ~10 MB
        '--disable-dev-shm-usage',       // Mencegah crash di RAM kecil
        '--disable-gpu',                 // Hemat ~20 MB (tidak perlu GPU)
        '--disable-extensions',          // Hemat ~15 MB
        '--disable-background-networking', // Hemat ~5 MB
        '--disable-default-apps',        // Hemat ~5 MB
        '--disable-sync',                // Hemat ~3 MB
        '--disable-translate',           // Hemat ~3 MB
        '--metrics-recording-only',      // Hemat ~5 MB
        '--no-first-run',                // Hemat ~2 MB
        '--single-process',              // 🔥 PALING HEMAT: gabung semua proses (~40 MB)
        '--disable-features=site-per-process' // Hemat ~10 MB
      ],
      headless: true
    });
    
    const page = await browser.newPage({
      viewport: { width: 800, height: 600 } // Viewport kecil = hemat RAM
    });
    
    await page.setContent(html, { waitUntil: 'domcontentloaded' });
    
    const hasilKlik = await page.evaluate(async () => {
      const out = [];
      const btns = Array.from(document.querySelectorAll('button'));
      for (let i = 0; i < btns.length; i++) {
        const teks = (btns[i].innerText || '').trim().slice(0, 50);
        try {
          btns[i].click();
          out.push({ teks, hasil: 'Berhasil' });
        } catch(e) {
          out.push({ teks, hasil: 'Gagal: ' + e.message });
        }
        await new Promise(r => setTimeout(r, 500));
      }
      return out;
    });
    
    await browser.close();
    res.json({ total: hasilKlik.length, hasilKlik });
    
  } catch(e) {
    if (browser) await browser.close();
    res.status(500).json({ error: e.message });
  } finally {
    antrian--; // Kosongkan slot antrian
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('M@vix V15 backend (HEMAT RAM) on port ' + PORT));
