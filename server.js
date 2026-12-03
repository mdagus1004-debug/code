// Backend Koding Kamu - FILE DINAMIS + Diskusi 5 Chat - FINAL + MELAYANI TAMPILAN
const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.use(express.static(__dirname, {
  index: 'index.html',
  maxAge: 0,
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('index.html') || filePath.endsWith('app.js')) {
      res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    }
  }
}));

app.get(['/server.js', '/simpanan.json', '/package.json'], (req, res) => res.status(403).send('Tidak boleh'));

const GEMINI_KEY = process.env.GEMINI_API_KEY;

// === MODEL SESUAI FOTO SCREENSHOT KAMU - TETAP DIPAKAI SEMUA ===
const GRUP_MODEL = {
  hemat: ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-2.5-flash-lite", "gemini-2.0-flash-lite"],
  cepat: ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-3-flash", "gemini-3.1-flash", "gemini-3.5-flash-lite", "gemini-2.5-flash"],
  pintar: ["gemini-4-hydrogen", "gemini-3-pro", "gemini-3.8-flash", "gemini-3.6-flash", "gemini-3-flash", "gemini-2.5-pro"]
};

const URUTAN_FALLBACK = {
  pintar: ["pintar", "cepat", "hemat"],
  cepat: ["cepat", "hemat", "pintar"],
  hemat: ["hemat", "cepat", "pintar"]
};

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

function potongFiles(files) {
  if (!files || typeof files !== 'object') return '';
  return Object.keys(files).map(k => `=== ${k} ===\n${String(files[k] || '').slice(0, 1500)}`).join('\n\n');
}

function potongCode(code) {
  return String(code || '').slice(0, 5000);
}

function bersihkanCode(teks){
  if(!teks) return '';
  let m = teks.match(/```[a-z]*\n?([\s\S]*?)```/i);
  if(m) return m[1].trim();
  return teks.trim();
}

function buangFileKosong(files){
  if(!files) return {};
  let bersih = {};
  Object.keys(files).forEach(k => {
    let isi = String(files[k] || '').trim();
    if(isi !== '' && isi !== '{}' && isi !== '# Proyek Saya') bersih[k] = files[k];
  });
  return bersih;
}

// === COBA 2 JALAN: v1 DULU, LALU v1beta ===
async function cobaSatuModel(model, contents) {
  for (let versi of ["v1", "v1beta"]) {
    try {
      console.log("MENCOBA:", model, "| Versi:", versi);
      let res = await fetch(`https://generativelanguage.googleapis.com/${versi}/models/${model}:generateContent?key=${GEMINI_KEY}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: contents })
      });
      let data = await res.json();
      if (data.error) {
        console.log("GAGAL:", model, versi, "-", data.error.message);
        // Kalau cuma karena tidak ketemu di versi ini, coba versi satunya
        if (data.error.message.toLowerCase().includes("not found") || data.error.status === "NOT_FOUND") {
          continue;
        }
        return { gagal: data.error.message };
      }
      let hasil = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (hasil) {
        console.log("BERHASIL:", model, versi);
        return { hasil };
      }
      return { gagal: "Jawaban kosong" };
    } catch (e) {
      console.log("GAGAL FETCH:", model, versi, "-", e.message);
      continue;
    }
  }
  return { gagal: "Tidak ketemu di v1 dan v1beta" };
}

async function tanyaGemini(contents, kategori) {
  if (!GEMINI_KEY) {
    console.log("GAGAL: GEMINI_API_KEY tidak ada di Render");
    return { error: 'Kunci API belum dipasang di Render. Cek bagian Environment.' };
  }
  let grupAwal = GRUP_MODEL[kategori] ? kategori : "hemat";
  let urutanGrup = URUTAN_FALLBACK[grupAwal];
  let sudahDicoba = new Set();
  let alasanTerakhir = "";
  for (let namaGrup of urutanGrup) {
    for (let model of GRUP_MODEL[namaGrup]) {
      if (sudahDicoba.has(model)) continue;
      sudahDicoba.add(model);
      let r = await cobaSatuModel(model, contents);
      if (r.hasil) return { hasil: r.hasil, model, grupDipakai: namaGrup };
      alasanTerakhir = r.gagal || "";
    }
  }
  let pesan = (alasanTerakhir || "").toLowerCase();
  if (pesan.includes("api key") || pesan.includes("api_key")) {
    return { error: 'Kunci API salah. Pesan asli Google: ' + alasanTerakhir };
  }
  if (pesan.includes("not found") || pesan.includes("404") || pesan.includes("tidak ketemu")) {
    return { error: 'Nama model tidak ditemukan di v1 dan v1beta. Pesan asli Google: ' + alasanTerakhir };
  }
  if (pesan.includes("quota") || pesan.includes("429") || pesan.includes("exceed") || pesan.includes("resource exhausted")) {
    return { error: 'Semua model benar-benar habis limit. Coba lagi 1 menit. Pesan asli Google: ' + alasanTerakhir };
  }
  return { error: 'Semua model gagal. Penyebab asli dari Google: ' + alasanTerakhir };
}

function parseFile(teks) {
  if (!teks) return null;
  let files = {};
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
      return { files: buangFileKosong(files), penjelasan: j.penjelasan || '' };
    }
  } catch (e) {}
  let reFile = /===?\s*FILE:\s*([a-zA-Z0-9_\-\.\/]+)\s*===?\s*\n?([\s\S]*?)(?=\n===?\s*FILE:|$)/g;
  let m2 = [...teks.matchAll(reFile)];
  if (m2.length > 0) {
    m2.forEach(x => {
      let nama = x[1].trim();
      let isi = x[2].trim().replace(/^```[a-z]*\n?/i, "").replace(/```$/, "").trim();
      files[nama] = isi;
    });
    return { files: buangFileKosong(files), penjelasan: teks.slice(0, 500) };
  }
  let reLama = /===?\s*(index\.html|style\.css|script\.js|data\.json|README\.md)\s*===?\s*\n?([\s\S]*?)(?=\n===?\s*(?:index\.html|style\.css|script\.js|data\.json|README\.md)\s*===?|$)/g;
  let m3 = [...teks.matchAll(reLama)];
  if (m3.length > 0) {
    m3.forEach(x => {
      let isi = x[2].trim().replace(/^```[a-z]*\n?/i, "").replace(/```$/, "").trim();
      files[x[1]] = isi;
    });
    return { files: buangFileKosong(files), penjelasan: teks.slice(0, 500) };
  }
  return null;
}

function promptNFile(permintaan, filesLama) {
  let daftar = Object.keys(filesLama || {}).join(", ") || "belum ada file";
  return `Kamu adalah pembuat web. Buat HANYA file yang benar-benar dibutuhkan, jangan dipatok jumlahnya.

ATURAN FILE DINAMIS - WAJIB IKUTI:
- Kalau aplikasi kecil seperti Daftar Tugas / Kalkulator, cukup 2-3 file saja: index.html, style.css, script.js
- Kalau aplikasi sedang, boleh 4-6 file
- Kalau aplikasi besar seperti toko online + admin, boleh sampai 20 file
- JANGAN PERNAH buat file kosong, file cuma isi "{}" / "TODO" / "// nanti diisi" biar kelihatan banyak
- Setiap file yang kamu buat HARUS terisi penuh dan benar-benar dipakai
- Lebih baik 3 file penuh daripada 10 file kosong

Balas HANYA dengan JSON, jangan ada teks lain di luar JSON.

Format JSON yang wajib:
{"nama-file": "isi lengkap", "penjelasan": "penjelasan singkat"}

Contoh aplikasi kecil: {"index.html": "...", "style.css": "...", "script.js": "...", "penjelasan": "..."}
Contoh aplikasi besar: {"index.html": "...", "style.css": "...", "script.js": "...", "admin.html": "...", "data.json": "...", "penjelasan": "..."}

Permintaan user: ${permintaan}

File lama (lanjutkan kalau berkaitan, jangan buat ulang dari nol kalau tidak perlu. File lama yang kosong abaikan saja):
${potongFiles(filesLama)}

Aturan lain:
- Semua file harus lengkap, bukan potongan
- Bahasa Indonesia sederhana
- Jangan pakai \`\`\` di dalam JSON, JSON murni saja
- Maksimal total 20 file, minimal 1 file
- index.html harus link ke style.css dan script.js kalau ada`;
}

app.get('/health', (req, res) => res.send('Hidup. Backend Koding Kamu File Dinamis berjalan.'));
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));

app.post('/buat', async (req, res) => {
  if (req.body.modeDiskusi) {
    let history = (req.body.history || []).slice(-5).map(x => ({
      role: x.role === 'model' ? 'model' : 'user',
      parts: [{ text: String(x.text || '').slice(0, 1500) }]
    }));
    let konteks = `Kamu bantu diskusi code File Dinamis. File sekarang (hanya yang terisi):\n${potongFiles(req.body.files)}\nJawab Bahasa Indonesia sederhana. Jangan buat code baru kecuali diminta. Jangan sarankan buat file kosong.`;
    let contents = [{ role: 'user', parts: [{ text: konteks }] }, ...history];
    let r = await tanyaGemini(contents, req.body.model);
    return res.json(r);
  }
  if (req.body.proyek === '1') {
    let prompt = `Buatkan kode ${req.body.file} untuk: ${req.body.permintaan}. Berikan kode lengkap dalam \`\`\` dan penjelasan singkat Bahasa Indonesia.\n\nCode lama:\n${potongCode(req.body.code)}`;
    let r = await tanyaGemini([{ parts: [{ text: prompt }] }], req.body.model);
    if (r.hasil) {
      let codeBersih = bersihkanCode(r.hasil);
      let penjelasan = r.hasil.replace(/```[\s\S]*?```/g, '').trim().slice(0, 1000) || 'Selesai dibuat.';
      return res.json({ hasil: codeBersih, penjelasan: penjelasan, model: r.model, grupDipakai: r.grupDipakai });
    }
    return res.json(r);
  }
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
      let gabung = buangFileKosong({ ...(req.body.files || {}), ...parsed.files });
      let keys = Object.keys(gabung);
      if (keys.length > 20) keys.slice(20).forEach(k => delete gabung[k]);
      return res.json({ hasil: parsed.penjelasan || r.hasil.slice(0, 1000), files: gabung, model: r.model });
    }
    return res.json({ hasil: r.hasil, model: r.model });
  }
  res.json(r);
});

app.post('/betulkan', async (req, res) => {
  if (req.body.fileAktif && req.body.files) {
    let nama = req.body.fileAktif;
    let isi = req.body.files[nama] || "";
    let namaLain = Object.keys(req.body.files).filter(n => n !== nama).join(", ");
    let prompt = `Betulkan file ${nama} ini saja sampai bisa berjalan. File lain yang ada (hanya konteks nama, jangan diubah): ${namaLain}. Balas HANYA dengan JSON: {"${nama}": "kode yang sudah dibetulkan", "penjelasan": "apa yang salah"}. Jangan pakai \`\`\` di dalam JSON.\n\nKode:\n${isi.slice(0, 5000)}`;
    let r = await tanyaGemini([{ parts: [{ text: prompt }] }], req.body.model);
    if (r.hasil) {
      let parsed = parseFile(r.hasil);
      if (parsed && parsed.files && parsed.files[nama]) {
        let filesBaru = buangFileKosong({ ...req.body.files, [nama]: parsed.files[nama] });
        return res.json({ hasil: parsed.penjelasan || 'Diperbaiki.', files: filesBaru, model: r.model });
      }
      return res.json({ hasil: r.hasil, model: r.model });
    }
    return res.json(r);
  }
  if (req.body.proyek === '5' || req.body.files) {
    let prompt = promptNFile('Perbaiki semua file ini sampai bisa berjalan. Buang file yang tidak terpakai / kosong. Jelaskan apa yang salah dengan Bahasa Indonesia.', req.body.files);
    let r = await tanyaGemini([{ parts: [{ text: prompt }] }], req.body.model);
    if (r.hasil) {
      let parsed = parseFile(r.hasil);
      if (parsed && parsed.files) {
        let filesBaru = buangFileKosong({ ...(req.body.files || {}), ...parsed.files });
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
  let r = await tanyaGemini([{ parts: [{ text: `Jelaskan code File Dinamis ini dengan Bahasa Indonesia sangat sederhana seperti ke anak umur 10 tahun. Jelaskan per file apa fungsinya, pakai contoh mainan / makanan. Hanya jelaskan file yang terisi, jangan bahas file kosong. Jangan beri code baru, hanya jelaskan.\n\n${isi}` }] }], req.body.model);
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
