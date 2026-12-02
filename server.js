// Backend Koding Kamu - 5 File + Diskusi 5 Chat
const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');
const fs = require('fs');
const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

const GEMINI_KEY = process.env.GEMINI_API_KEY;

const GRUP_MODEL = {
  hemat: ["gemini-2.5-flash-lite", "gemini-2.0-flash-lite"],
  cepat: ["gemini-2.5-flash", "gemini-2.0-flash"],
  pintar: ["gemini-2.5-pro", "gemini-2.5-flash"]
};

const URUTAN_FALLBACK = {
  pintar: ["pintar", "cepat", "hemat"],
  cepat: ["cepat", "hemat", "pintar"],
  hemat: ["hemat", "cepat", "pintar"]
};

let SIMPANAN = {};

// Potong biar hemat token - 1500 huruf per file
function potongFiles(files) {
  if (!files || typeof files !== 'object') return '';
  return Object.keys(files).map(k => `=== ${k} ===\n${String(files[k] || '').slice(0, 1500)}`).join('\n\n');
}

function potongCode(code) {
  return String(code || '').slice(0, 5000);
}

async function tanyaGemini(contents, kategori) {
  let grupAwal = GRUP_MODEL[kategori] ? kategori : "hemat";
  let urutanGrup = URUTAN_FALLBACK[grupAwal];
  let sudahDicoba = new Set();
  for (let namaGrup of urutanGrup) {
    for (let model of GRUP_MODEL[namaGrup]) {
      if (sudahDicoba.has(model)) continue;
      sudahDicoba.add(model);
      try {
        let res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_KEY}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: contents })
        });
        let data = await res.json();
        if (data.error) continue;
        let hasil = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (hasil) return { hasil, model, grupDipakai: namaGrup };
      } catch (e) { continue; }
    }
  }
  return { error: 'Semua model habis limit. Coba lagi nanti.' };
}

// === BARU: Baca jawaban Gemini jadi 5 file ===
function parse5File(teks) {
  let files = {};
  // Coba 1: Gemini balas JSON murni
  try {
    let jsonStr = teks;
    let m = teks.match(/```json\s*([\s\S]*?)```/);
    if (m) jsonStr = m[1];
    else {
      let a = teks.indexOf('{');
      let b = teks.lastIndexOf('}');
      if (a !== -1 && b > a) jsonStr = teks.slice(a, b + 1);
    }
    let j = JSON.parse(jsonStr);
    if (j['index.html'] || j['style.css'] || j['script.js']) {
      return { files: j, penjelasan: j.penjelasan || j.hasil || '' };
    }
  } catch (e) {}

  // Coba 2: Gemini balas per blok ```index.html ... ```
  let re = /```(?:html|css|javascript|js|json|markdown|md)?\s*\n?([\s\S]*?)```/g;
  let blocks = [...teks.matchAll(re)];
  // Kalau ada nama file di depan blok, pakai itu
  let reFile = /===?\s*(index\.html|style\.css|script\.js|data\.json|README\.md)\s*===?\s*\n?```[\w]*\n?([\s\S]*?)```/g;
  let m2 = [...teks.matchAll(reFile)];
  if (m2.length > 0) {
    m2.forEach(x => files[x[1]] = x[2].trim());
    return { files, penjelasan: teks.slice(0, 500) };
  }

  // Coba 3: Kalau cuma 1 blok, masukkan ke file yang sedang dibuka
  return null;
}

function prompt5File(permintaan, filesLama, fileAktif) {
  return `Kamu buat web 5 file. Balas HANYA dengan JSON, jangan ada teks lain di luar JSON.

Format JSON yang wajib:
{
  "index.html": "isi lengkap index.html",
  "style.css": "isi lengkap style.css",
  "script.js": "isi lengkap script.js",
  "data.json": "isi lengkap data.json",
  "README.md": "penjelasan singkat cara main",
  "penjelasan": "penjelasan singkat Bahasa Indonesia"
}

Permintaan user: ${permintaan}

File lama (lanjutkan kalau berkaitan, jangan buat ulang dari nol kalau tidak perlu):
${potongFiles(filesLama)}

Aturan:
- index.html harus link ke style.css dan script.js
- Semua file harus lengkap, bukan potongan
- Bahasa Indonesia sederhana
- Jangan pakai \`\`\` di dalam JSON, JSON murni saja`;
}

app.get('/', (req, res) => res.send('Hidup. Backend Koding Kamu 5 File berjalan.'));

app.post('/buat', async (req, res) => {
  // === MODE DISKUSI ===
  if (req.body.modeDiskusi) {
    let history = (req.body.history || []).slice(-5).map(x => ({
      role: x.role === 'model' ? 'model' : 'user',
      parts: [{ text: String(x.text || '').slice(0, 1500) }]
    }));
    let konteks = `Kamu bantu diskusi code 5 file. File sekarang:\n${potongFiles(req.body.files)}\nJawab Bahasa Indonesia sederhana. Jangan buat code baru kecuali diminta.`;
    let contents = [{ role: 'user', parts: [{ text: konteks }] }, ...history];
    let r = await tanyaGemini(contents, req.body.model);
    return res.json(r);
  }

  // === MODE 1 FILE (Robot) ===
  if (req.body.proyek === '1') {
    let prompt = `Buatkan kode ${req.body.file} untuk: ${req.body.permintaan}. Berikan kode lengkap dalam \`\`\` dan penjelasan singkat Bahasa Indonesia.\n\nCode lama:\n${potongCode(req.body.code)}`;
    let r = await tanyaGemini([{ parts: [{ text: prompt }] }], req.body.model);
    return res.json(r);
  }

  // === MODE 5 FILE ===
  let prompt = prompt5File(req.body.permintaan, req.body.files, req.body.file);
  // Tambah history diskusi kalau ada
  let contents = [{ parts: [{ text: prompt }] }];
  if (req.body.history && req.body.history.length > 0) {
    let h = req.body.history.slice(-3).map(x => ({
      role: x.role === 'model' ? 'model' : 'user',
      parts: [{ text: String(x.text || '').slice(0, 1000) }]
    }));
    contents = [...h, { parts: [{ text: prompt }] }];
  }
  let r = await tanyaGemini(contents, req.body.model);
  if (r.hasil) {
    let parsed = parse5File(r.hasil);
    if (parsed && parsed.files && Object.keys(parsed.files).length >= 2) {
      // Gabung dengan file lama biar yang tidak diubah Gemini tidak hilang
      let filesBaru = { ...(req.body.files || {}), ...parsed.files };
      return res.json({ hasil: parsed.penjelasan || r.hasil.slice(0, 1000), files: filesBaru, model: r.model });
    }
    // Fallback: Gemini tidak balas JSON, masukkan ke 1 file saja
    return res.json({ hasil: r.hasil, model: r.model });
  }
  res.json(r);
});

app.post('/betulkan', async (req, res) => {
  if (req.body.proyek === '5' || req.body.files) {
    let prompt = prompt5File('Perbaiki semua file ini sampai bisa berjalan. Jelaskan apa yang salah dengan Bahasa Indonesia.', req.body.files, req.body.mode);
    let r = await tanyaGemini([{ parts: [{ text: prompt }] }], req.body.model);
    if (r.hasil) {
      let parsed = parse5File(r.hasil);
      if (parsed && parsed.files) {
        let filesBaru = { ...(req.body.files || {}), ...parsed.files };
        return res.json({ hasil: parsed.penjelasan || 'Diperbaiki.', files: filesBaru, model: r.model });
      }
    }
    return res.json(r);
  }
  let r = await tanyaGemini([{ parts: [{ text: `Perbaiki kode ${req.body.mode} ini sampai bisa berjalan, berikan kode dalam \`\`\` dan penjelasan singkat Bahasa Indonesia:\n\n${potongCode(req.body.code)}` }] }], req.body.model);
  res.json(r);
});

app.post('/jelaskan', async (req, res) => {
  let isi = req.body.files ? potongFiles(req.body.files) : potongCode(req.body.code);
  let r = await tanyaGemini([{ parts: [{ text: `Jelaskan code 5 file ini dengan Bahasa Indonesia sangat sederhana seperti ke anak umur 10 tahun. Jelaskan per file apa fungsinya, pakai contoh mainan / makanan. Jangan beri code baru, hanya jelaskan.\n\n${isi}` }] }], req.body.model);
  res.json(r);
});

app.post('/simpan', (req, res) => {
  let id = Math.random().toString(36).slice(2, 8);
  SIMPANAN[id] = { code: req.body.code, bahasa: req.body.bahasa, files: req.body.files || null, proyek: req.body.proyek || '5', waktu: new Date().toISOString() };
  res.json({ id: id });
});

app.get('/lihat/:id', (req, res) => {
  let data = SIMPANAN[req.params.id];
  if (!data) return res.json({ error: 'Link tidak ketemu. Mungkin Render baru restart. Tekan Bagikan lagi.' });
  res.json(data);
});

app.post('/jalankan', (req, res) => {
  let { code, bahasa } = req.body;
  if (!code || !code.trim()) return res.json({ hasil: 'Code masih kosong.' });
  let fileTmp = '/tmp/kamu_' + Date.now();
  let cmd = '';
  if (bahasa === 'cpp') { fs.writeFileSync(fileTmp + '.cpp', code); cmd = `g++ ${fileTmp}.cpp -o ${fileTmp} && ${fileTmp}`; }
  else if (bahasa === 'java') { fs.writeFileSync('/tmp/Main.java', code); cmd = 'javac /tmp/Main.java && java -cp /tmp Main'; }
  else if (bahasa === 'php') { fs.writeFileSync(fileTmp + '.php', code); cmd = `php ${fileTmp}.php`; }
  else return res.json({ error: 'Bahasa ' + bahasa + ' tidak dikenal.' });
  exec(cmd, { timeout: 10000 }, (err, stdout, stderr) => {
    if (err) return res.json({ hasil: 'Error:\n' + (stderr || err.message) });
    res.json({ hasil: stdout || 'Berjalan.' });
  });
});

const PORT = process.env.PORT || 10000;
app.listen(PORT, () => console.log('Berjalan ' + PORT));
