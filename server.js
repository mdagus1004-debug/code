const express = require('express');
const path = require('path');
const { chromium } = require('playwright');
const app = express();
app.use(express.json({ limit: '10mb' }));
app.use(express.static(__dirname));

app.post('/tes-tombol', async (req, res) => {
  const html = req.body.html || '';
  let browser;
  try {
    browser = await chromium.launch({ args: ['--no-sandbox'] });
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'domcontentloaded' });
    const hasilKlik = await page.evaluate(async () => {
      const out = [];
      const btns = Array.from(document.querySelectorAll('button'));
      for (let i = 0; i < btns.length; i++) {
        const teks = (btns[i].innerText || '').trim().slice(0, 50);
        try { btns[i].click(); out.push({ teks, hasil: 'Berhasil' }); }
        catch(e){ out.push({ teks, hasil: 'Gagal: ' + e.message }); }
        await new Promise(r => setTimeout(r, 100));
      }
      return out;
    });
    await browser.close();
    res.json({ total: hasilKlik.length, hasilKlik });
  } catch(e){
    if(browser) await browser.close();
    res.json({ error: e.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Jalan di ' + PORT));
