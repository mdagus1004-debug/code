// Backend Koding Kamu - 10 File + Diskusi 5 Chat - FINAL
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

// === PERBAIKAN 2: SIMPANAN TIDAK HILANG KALAU RENDER RESTART ===
let SIMPANAN = {};
const FILE_SIMPANAN = './simpanan.json';
try {
  if (fs.existsSync(FILE_SIMPANAN)) {
    SIMPANAN = JSON.parse(fs.readFileSync(FILE_SIMPANAN, 'utf8') || '{}');
  }
} catch(e) { SIMPANAN = {}; }

function simpanKeFile(){
  try { fs.writeFileSync(FILE_SIMPANAN, JSON.stringify(SIMPANAN)); } catch(e) {}
}

// Potong biar hemat token - 1500 huruf per file
function potongFiles(files) {
  if (!files || typeof files !== 'object') return '';
  return Object.keys(files).map(k => `=== ${k} ===\n${String(files[k] || '').slice(0, 1500)}`).join('\n\n');
}

function potongCode(code) {
  return String(code || '').slice(0, 5000);
}

// === PERBAIKAN 3: BERSIHKAN JAWABAN MODE 1 FILE ===
function bersihkanCode(teks){
  if(!teks) return '';
  let m = teks.match(/```[a-z]*\n?([\s\S]*?)```/i);
  if(m) return m[1].trim();
  return teks.trim();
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

// === BARU: Baca jawaban Gemini jadi N file, nama bebas ===
function parseFile(teks) {
  if (!teks) return null;
  let files = {};
  // Coba 1: JSON murni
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
    let keys = Object.keys(j).filter(k => k.includes('.'));
    if (keys.length >= 1) {
      keys.forEach(k => files[k] = String(j[k] || ''));
      return { files, penjelasan: j.penjelasan || '' };
    }
  } catch (e) {}

  // Coba 2: Format === FILE: nama ===
  let reFile = /===?\s*FILE:\s*([a-zA-Z0-9_\-\.\/]+)\s*===?\s*\n?([\s\S]*?)(?=\n===?\s*FILE:|$)/g;
  let m2 = [...teks.matchAll(reFile)];
  if (m2.length > 0) {
    m2.forEach(x => {
      let nama = x[1].trim();
      let isi = x[2].trim().replace(/^```[a-z]*\n?/i, "").replace(/```$/, "").trim();
      files[nama] = isi;
    });
    return { files, penjelasan: teks.slice(0, 500) };
  }

  // Coba 3: Format lama === index.html ===
  let reLama = /===?\s*(index\.html|style\.css|script\.js|data\.json|README\.md)\s*===?\s*\n?([\s\S]*?)(?=\n===?\s*(?:index\.html|style\.css|script\.js|data\.json|README\.md)\s*===?|$)/g;
  let m3 = [...teks.matchAll(reLama)];
  if (m3.length > 0) {
    m3.forEach(x => {
      let isi = x[2].trim().replace(/^```[a-z]*\n?/i, "").replace(/```$/, "").trim();
      files[x[1]] = isi;
    });
    return { files, penjelasan: teks.slice(0, 500) };
  }

  return null;
}

function promptNFile(permintaan, filesLama) {
  let daftar = Object.keys(filesLama || {}).join(", ") || "index.html, style.css, script.js, data.json, README.md";
  return `Kamu buat web dengan file-file ini: ${daftar}. Balas HANYA dengan JSON, jangan ada teks lain di luar JSON.

Format JSON yang wajib:
{"nama-file": "isi lengkap", "penjelasan": "penjelasan singkat"}

Contoh: {"index.html": "...", "style.css": "...", "penjelasan": "..."}

Permintaan user: ${permintaan}

File lama (lanjutkan kalau berkaitan, jangan buat ulang dari nol kalau tidak perlu):
${potongFiles(filesLama)}

Aturan:
- Semua file harus lengkap, bukan potongan
- Bahasa Indonesia sederhana
- Jangan pakai \`\`\` di dalam JSON, JSON murni saja
- Boleh tambah file baru kalau perlu, maksimal total 10 file
- index.html harus link ke style.css dan script.js kalau ada`;
}

app.get('/', (req, res) => res.send('Hidup. Backend Koding Kamu 10 File berjalan.'));

app.post('/buat', async (req, res) => {
  // === MODE DISKUSI ===
  if (req.body.modeDiskusi) {
    let history = (req.body.history || []).slice(-5).map(x => ({
      role: x.role === 'model' ? 'model' : 'user',
      parts: [{ text: String(x.text || '').slice(0, 1500) }]
    }));
    let konteks = `Kamu bantu diskusi code 10 file. File sekarang:\n${potongFiles(req.body.files)}\nJawab Bahasa Indonesia sederhana. Jangan buat code baru kecuali diminta.`;
    let contents = [{ role: 'user', parts: [{ text: konteks }] }, ...history];
    let r = await tanyaGemini(contents, req.body.model);
    return res.json(r);
  }

  // === MODE 1 FILE (Robot) - SUDAH DIBERSIHKAN ===
  if (req.body.proyek === '1') {
    let prompt = `Buatkan kode ${req.body.file} untuk: ${req.body.permintaan}. Berikan kode lengkap dalam \`\`\` dan penjelasan singkat Bahasa Indonesia.\n\nCode lama:\n${potongCode(req.body.code)}`;
    let r = await tanyaGemini([{ parts: [{ text: prompt }] }], req.body.model);
    if (r.hasil) {
      // Ambil code bersih + penjelasan bersih, biar tidak ada ``` nyangkut
      let codeBersih = bersihkanCode(r.hasil);
      let penjelasan = r.hasil.replace(/```[\s\S]*?```/g, '').trim().slice(0, 1000) || 'Selesai dibuat.';
      return res.json({ hasil: codeBersih, penjelasan: penjelasan, model: r.model, grupDipakai: r.grupDipakai });
    }
    return res.json(r);
  }

  // === MODE 10 FILE ===
  let prompt = promptNFile(req.body.permintaan, req.body.files);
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
    let parsed = parseFile(r.hasil);
    if (parsed && parsed.files && Object.keys(parsed.files).length >= 1) {
      let filesBaru = { ...(req.body.files || {}), ...parsed.files };
      // Batasi 10 file
      let keys = Object.keys(filesBaru);
      if (keys.length > 10) keys.slice(10).forEach(k => delete filesBaru[k]);
      return res.json({ hasil: parsed.penjelasan || r.hasil.slice(0, 1000), files: filesBaru, model: r.model });
    }
    return res.json({ hasil: r.hasil, model: r.model });
  }
  res.json(r);
});

app.post('/betulkan', async (req, res) => {
  // === BETULKAN PER-FILE ===
  if (req.body.fileAktif && req.body.files) {
    let nama = req.body.fileAktif;
    let isi = req.body.files[nama] || "";
    let namaLain = Object.keys(req.body.files).filter(n => n !== nama).join(", ");
    let prompt = `Betulkan file ${nama} ini saja sampai bisa berjalan. File lain yang ada (hanya konteks nama, jangan diubah): ${namaLain}. Balas HANYA dengan JSON: {"${nama}": "kode yang sudah dibetulkan", "penjelasan": "apa yang salah"}. Jangan pakai \`\`\` di dalam JSON.\n\nKode:\n${isi.slice(0, 5000)}`;
    let r = await tanyaGemini([{ parts: [{ text: prompt }] }], req.body.model);
    if (r.hasil) {
      let parsed = parseFile(r.hasil);
      if (parsed && parsed.files && parsed.files[nama]) {
        let filesBaru = { ...req.body.files, [nama]: parsed.files[nama] };
        return res.json({ hasil: parsed.penjelasan || 'Diperbaiki.', files: filesBaru, model: r.model });
      }
      return res.json({ hasil: r.hasil, model: r.model });
    }
    return res.json(r);
  }

  // === BETULKAN SEMUA ===
  if (req.body.proyek === '5' || req.body.files) {
    let prompt = promptNFile('Perbaiki semua file ini sampai bisa berjalan. Jelaskan apa yang salah dengan Bahasa Indonesia.', req.body.files);
    let r = await tanyaGemini([{ parts: [{ text: prompt }] }], req.body.model);
    if (r.hasil) {
      let parsed = parseFile(r.hasil);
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
  let r = await tanyaGemini([{ parts: [{ text: `Jelaskan code 10 file ini dengan Bahasa Indonesia sangat sederhana seperti ke anak umur 10 tahun. Jelaskan per file apa fungsinya, pakai contoh mainan / makanan. Jangan beri code baru, hanya jelaskan.\n\n${isi}` }] }], req.body.model);
  res.json(r);
});

app.post('/simpan', (req, res) => {
  let id = Math.random().toString(36).slice(2, 8);
  SIMPANAN[id] = { code: req.body.code, bahasa: req.body.bahasa, files: req.body.files || null, proyek: req.body.proyek || '5', waktu: new Date().toISOString() };
  simpanKeFile();
  res.json({ id: id });
});

app.get('/lihat/:id', (req, res) => {
  let data = SIMPANAN[req.params.id];
  if (!data) return res.json({ error: 'Link tidak ketemu. Mungkin Render baru restart. Tekan Bagikan lagi.' });
  res.json(data);
});

// === PERBAIKAN 1: /jalankan LENGKAP - python + js + cpp + java + php ===
app.post('/jalankan', (req, res) => {
  let { code, bahasa } = req.body;
  if (!code || !code.trim()) return res.json({ hasil: 'Code masih kosong.' });
  let fileTmp = '/tmp/kamu_' + Date.now();
  let cmd = '';
  if (bahasa === 'python') { fs.writeFileSync(fileTmp + '.py', code); cmd = `python3 ${fileTmp}.py`; }
  else if (bahasa === 'js') { fs.writeFileSync(fileTmp + '.js', code); cmd = `node ${fileTmp}.js`; }
  else if (bahasa === 'cpp') { fs.writeFileSync(fileTmp + '.cpp', code); cmd = `g++ ${fileTmp}.cpp -o ${fileTmp} && ${fileTmp}`; }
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
