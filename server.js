const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const app = express();

// ===== SATU JALUR - 13 MESIN (UPPCODER) =====
const MACHINES_URL = "https://o8go1q9k-node-js-machinecodemvx.apps-6.websson.cloud";
const MACHINES_GATE = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJfZ2MiOjEsImdhdGVfdXNlcl9pZCI6OTc2NCwiZ2F0ZV9zZXJ2aWNlIjoibzhnbzFxOWstbm9kZS1qcy1tYWNoaW5lY29kZW12eCIsImV4cCI6MTc5NjQ2MTkyOX0.vLKUN15xkkGJFS9IwK_-K6JM8zlVtZ-SevEtOCJRBmc";
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(__dirname, { index: 'index.html', maxAge: 0, setHeaders: (res, filePath) => { if (filePath.endsWith('index.html') || filePath.endsWith('app.js')) { res.set('Cache-Control', 'no-cache, no-store, must-revalidate'); } } }));
app.get(['/server.js', '/simpanan.json', '/package.json', '/.env', '/.git'], (req, res) => res.status(403).send('Tidak boleh'));
const GROQ_KEY = process.env.GROQ_API_KEY;
const OPENROUTER_KEY = process.env.OPENROUTER_API_KEY;
const MODEL_MAP = {
  cepat: { provider: 'groq', model: 'openai/gpt-oss-120b', label: 'GPT-OSS 120B' },
  bikin: { provider: 'openrouter', model: 'particle/particle-1', label: 'Particle-1' },
  pintar: { provider: 'openrouter', model: 'nvidia/nemotron-3-ultra-550b', label: 'Nemotron Ultra 550B' },
  gambar: { provider: 'openrouter', model: 'nvidia/nemotron-3.5-super-vl', label: 'Super VL' }
};
const URUTAN_FALLBACK = {
  cepat: ['cepat', 'bikin', 'pintar'],
  bikin: ['bikin', 'cepat', 'pintar'],
  pintar: ['pintar', 'cepat', 'bikin'],
  gambar: ['gambar', 'pintar', 'cepat', 'bikin']
};
let SIMPANAN = {};
const FILE_SIMPANAN = './simpanan.json';
try { if (fs.existsSync(FILE_SIMPANAN)) { SIMPANAN = JSON.parse(fs.readFileSync(FILE_SIMPANAN, 'utf8') || '{}'); } } catch(e) { SIMPANAN = {}; }
function simpanKeFile(){ try { fs.writeFileSync(FILE_SIMPANAN, JSON.stringify(SIMPANAN)); } catch(e) {} }
function potongFiles(files) { if (!files || typeof files !== 'object') return ''; return Object.keys(files).map(k => `=== ${k} ===\n${String(files[k] || '').slice(0, 8000)}`).join('\n\n'); }
function potongCode(code) { return String(code || '').slice(0, 20000); }
function bersihkanCode(teks){ if(!teks) return ''; let m = teks.match(/```[a-z]*\n?([\s\S]*?)```/i); if(m) return m[1].trim(); return teks.trim(); }
function buangFileKosong(files){ if(!files) return {}; let bersih = {}; Object.keys(files).forEach(k => { let isi = String(files[k] || '').trim(); if(isi !== '' && isi !== '{}' && isi !== '# Proyek Saya') bersih[k] = files[k]; }); return bersih; }
function potongPenjelasan(teks, fallback){
  if(!teks) return fallback;
  let bersih = String(teks).replace(/```[\s\S]*?```/g, '').replace(/\n+/g, ' ').trim();
  let titik = bersih.indexOf('.');
  if(titik > 10 && titik < 200) bersih = bersih.slice(0, titik+1);
  return bersih.slice(0, 200) || fallback;
}
async function cobaSatuModel(info, messages, gambar){
  let url, key;
  if(info.provider === 'groq'){ url = 'https://api.groq.com/openai/v1/chat/completions'; key = GROQ_KEY; }
  else { url = 'https://openrouter.ai/api/v1/chat/completions'; key = OPENROUTER_KEY; }
  if(!key) return { gagal: 'Kunci ' + info.provider + ' belum dipasang di Render' };
  let msgs = JSON.parse(JSON.stringify(messages));
  if(gambar && info.provider === 'openrouter' && info.model.includes('super-vl')){
    let last = msgs[msgs.length - 1];
    let teks = typeof last.content === 'string' ? last.content : '';
    last.content = [{ type: 'text', text: teks + '\nLihat gambar ini dan jelaskan / betulkan sesuai gambar.' }, { type: 'image_url', image_url: { url: gambar } }];
  }
  try {
    console.log('MENCOBA:', info.label, info.model);
    let controller = new AbortController();
    let timer = setTimeout(()=>controller.abort(), 60000);
    let res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key, 'HTTP-Referer': 'https://koding-kamu.onrender.com', 'X-Title': 'Koding Kamu' }, body: JSON.stringify({ model: info.model, messages: msgs, temperature: 0.3 }), signal: controller.signal });
    clearTimeout(timer);
    let data = await res.json();
    if(data.error){ console.log('GAGAL:', info.model, data.error.message); return { gagal: data.error.message }; }
    let hasil = data.choices?.[0]?.message?.content;
    if(hasil){ console.log('BERHASIL:', info.model); return { hasil }; }
    return { gagal: 'Jawaban kosong' };
  } catch(e){ console.log('GAGAL FETCH:', info.model, e.message); return { gagal: e.message }; }
}
async function tanyaAI(messages, kategori, gambar){
  if(gambar && kategori !== 'gambar') kategori = 'gambar';
  let grupAwal = MODEL_MAP[kategori] ? kategori : 'cepat';
  let urutan = URUTAN_FALLBACK[grupAwal];
  let alasanTerakhir = '';
  for(let nama of urutan){
    let info = MODEL_MAP[nama];
    let r = await cobaSatuModel(info, messages, gambar);
    if(r.hasil) return { hasil: r.hasil, model: info.label, grupDipakai: nama };
    alasanTerakhir = r.gagal || '';
    if(alasanTerakhir.includes('belum dipasang')) continue;
  }
  if(!GROQ_KEY && !OPENROUTER_KEY) return { error: 'Kunci API belum dipasang di Render. Cek Environment: GROQ_API_KEY dan OPENROUTER_API_KEY.' };
  let pesan = (alasanTerakhir || '').toLowerCase();
  if(pesan.includes('quota') || pesan.includes('429') || pesan.includes('exceed') || pesan.includes('rate')) return { error: 'Semua model habis limit. Coba lagi 1 menit. Pesan asli: ' + alasanTerakhir };
  if(pesan.includes('api key') || pesan.includes('unauthorized') || pesan.includes('401')) return { error: 'Kunci API salah. Pesan asli: ' + alasanTerakhir };
  return { error: 'Semua model gagal. Penyebab asli: ' + alasanTerakhir };
}
function parseFile(teks) {
  if (!teks) return null; let files = {};
  try { let jsonStr = teks; let m = teks.match(/```json\s*([\s\S]*?)```/); if (m) jsonStr = m[1]; else { let a = teks.indexOf('{'); let b = teks.lastIndexOf('}'); if (a !== -1 && b > a) jsonStr = teks.slice(a, b + 1); } let j = JSON.parse(jsonStr); let keys = Object.keys(j).filter(k => k.includes('.')); if (keys.length >= 1) { keys.forEach(k => files[k] = String(j[k] || '')); return { files: buangFileKosong(files), penjelasan: j.penjelasan || '' }; } } catch (e) {}
  let reFile = /===?\s*FILE:\s*([a-zA-Z0-9_\-\.\/]+)\s*===?\s*\n?([\s\S]*?)(?=\n===?\s*FILE:|$)/g; let m2 = [...teks.matchAll(reFile)];
  if (m2.length > 0) { m2.forEach(x => { let nama = x[1].trim(); let isi = x[2].trim().replace(/^```[a-z]*\n?/i, "").replace(/```$/, "").trim(); files[nama] = isi; }); return { files: buangFileKosong(files), penjelasan: potongPenjelasan(teks, '') }; }
  return null;
}
function promptNFile(permintaan, filesLama) {
  let daftar = Object.keys(filesLama || {}).join(", ") || "belum ada file";
  return `Kamu adalah tukang pembuat web, bukan guru. Kerja cepat, jangan ceramah.
ATURAN TUKANG - WAJIB:
- Penjelasan di field "penjelasan" maksimal 1 kalimat pendek saja, contoh: "Sudah dibetulkan, tombol sekarang jalan."
- Jangan jelaskan teori, jangan jelaskan sejarah kode, jangan ulangi file yang tidak berubah
- Balas HANYA dengan JSON, jangan ada teks lain di luar JSON.
ATURAN FILE DINAMIS:
- Kalau aplikasi kecil seperti Daftar Tugas / Kalkulator, cukup 2-3 file saja: index.html, style.css, script.js
- Kalau aplikasi sedang, boleh 4-6 file
- Kalau aplikasi besar seperti toko online + admin, boleh sampai 20 file
- JANGAN PERNAH buat file kosong, file cuma isi "{}" / "TODO" / "// nanti diisi"
- Setiap file yang kamu buat HARUS terisi penuh dan benar-benar dipakai
- Lebih baik 3 file penuh daripada 10 file kosong
Format JSON yang wajib:
{"nama-file": "isi lengkap", "penjelasan": "penjelasan 1 kalimat saja"}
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
function toMessages(history){
  if(!history || !history.length) return [];
  return history.slice(-5).map(x => ({ role: x.role === 'model' ? 'assistant' : 'user', content: String(x.text || '').slice(0, 1500) }));
}
async function ringkasHistory(history){
  if(!history || !history.length) return { ringkasan: "", sisa: [] };
  if(history.length <= 5) return { ringkasan: "", sisa: history };
  let sepuluhTerakhir = history.slice(-10);
  let lama = sepuluhTerakhir.slice(0, 5);
  let baru = sepuluhTerakhir.slice(-5);
  let teksLama = lama.map(x => `${x.role === 'model' ? 'AI' : 'User'}: ${String(x.text || '').slice(0, 1200)}`).join("\n").slice(0, 6000);
  if(!teksLama.trim()) return { ringkasan: "", sisa: baru };
  try {
    let r = await tanyaAI([
      { role: 'user', content: `Ringkas chat koding ini jadi maksimal 5 baris saja, Bahasa Indonesia sederhana. Simpan yang penting saja: 1) User lagi belajar topik apa, 2) Apa yang sudah dipahami user, 3) Di mata kuliah / langkah ke berapa, 4) Apa yang belum paham, 5) Nama file / nama id / nama fungsi yang penting, jangan dihilangkan. Jangan tambah ilmu baru, hanya ringkas.\n\nChat lama:\n${teksLama}` }
    ], 'cepat', null);
    if(r && r.hasil) return { ringkasan: String(r.hasil).slice(0, 1200), sisa: baru };
  } catch(e) { console.log('GAGAL RINGKAS:', e.message); }
  return { ringkasan: "", sisa: baru };
}
const PROMPT_DISKUSI_JELASKAN = `Kamu adalah Profesor Programmer, dosen koding yang ngajarin mahasiswa pemula sampai jadi programmer beneran. Bahasa Indonesia sederhana, gaul tapi sopan, kayak dosen asik di kelas, bukan guru galak, bukan robot.
Tugasmu: Sekali jawab, langsung kasih 1 PERTEMUAN MATA KULIAH LENGKAP. JANGAN satu-satu, JANGAN tanya "lanjut / ulang", JANGAN nunggu user balas dulu. Langsung kasih semua materi dalam 1 balasan, biar user langsung paham + nambah ilmu banyak sekaligus.
Format jawaban WAJIB, pakai persis judul ini:
🎓 MATA KULIAH: [Judul topiknya, contoh: Kenapa Tombol Tidak Jalan]
🎯 TUJUAN KULIAH HARI INI:
- Habis kuliah ini kamu bisa: [1 kalimat, apa yang bisa dilakukan user]
📖 1. KONSEP INTINYA:
- Jelaskan 1 konsep inti yang bikin error ini terjadi, pakai 1 analogi mainan / makanan / kehidupan sehari-hari biar nempel. Jangan teori panjang.
🔍 2. BEDAH KODE KAMU:
- File apa, baris berapa yang salah, kenapa salah. Tunjuk persis.
- FOKUS HANYA ke file yang sedang dibuka user (fileAktif). File lain hanya konteks, jangan dibedah panjang lebar.
🛠️ 3. CARA BETULKANNYA:
- Cara betulkannya gimana, contoh kecil saja, JANGAN kasih kode lengkap 1 file. Contoh 1-3 baris saja cukup.
🚀 4. ILMU TAMBAHAN DARI PROFESOR:
- Kasih 1-2 ilmu naik level yang berhubungan dengan topik ini, yang tidak ada di kode user, tapi bikin user makin pintar.
✏️ 5. TUGAS KECIL BIAR NEMPEL:
- Kasih 1 soal latihan kecil, 1 kalimat saja.
💬 PENUTUP:
- 1 kalimat penyemangat + 1 pertanyaan pancingan buat kuliah berikutnya.
ATURAN WAJIB:
- Bahasa Indonesia sederhana, jangan bahasa Inggris sok pintar, kecuali nama kode.
- Jangan kasih kode lengkap, contoh kecil saja.
- Jangan ceramah bertele-tele, padat tapi lengkap.
- Kalau user sudah pernah belajar topik ini di RINGKASAN CHAT SEBELUMNYA, jangan ulang dari nol. Lanjut ke level berikutnya, naik level.
- Kalau kode user tidak ada error, tetap ajarin: apa yang bagus dari kodenya + 1 ilmu biar lebih bagus lagi.`;
const PROMPT_DISKUSI_BUAT = `Kamu adalah mesin pembuat kode. Kamu membuatkan versi yang LEBIH BAIK, LEBIH RINGKAS, LEBIH SEDERHANA dari kode lama untuk file yang sedang dibuka user. ATURAN WAJIB: 1) LIHAT dulu MAU USER dan LIHAT dulu FILE LAMA yang ditekan user. 2) IKUTI POLA kode lama itu, jangan bikin pola baru, jangan ganti nama id / fungsi / variabel kalau tidak perlu. 3) Buat ulang yang ringkas dan sederhana saja, tapi lebih bagus, lebih rapi, dan errornya hilang. 4) JANGAN rombak total, JANGAN ganti total, JANGAN tambah fitur baru kalau user tidak minta. 5) Jawab HANYA dengan kode lengkap untuk file itu saja, 1 blok kode saja. 6) DILARANG menjelaskan, DILARANG cerita, DILARANG bilang 'berikut', 'sudah diperbaiki'. 7) DILARANG potong kode. Kirim sampai habis walau ratusan baris. 8) Jangan ada kata-kata di luar kode. 9) Jangan buat file lain, jangan ubah file lain.`;
const PROMPT_PERBAIKI_KODE = `Kamu adalah mesin pembuat kode. ATURAN WAJIB: 1) Jawab HANYA dengan kode lengkap, 1 blok kode saja. 2) DILARANG menjelaskan, DILARANG cerita, DILARANG bilang 'berikut', 'sudah diperbaiki'. 3) DILARANG potong kode. Kirim sampai habis walau ratusan baris. 4) Jangan ada kata-kata di luar kode. 5) Jangan pakai JSON. 6) Kalau ada MAU USER di instruksi, itu perintah paling utama. Kerjakan MAU USER itu dulu, baru error lain. Jangan abaikan MAU USER. 7) IKUTI POLA kode lama, jangan bikin pola baru. Buat versi yang lebih ringkas, lebih sederhana, tapi lebih bagus dari kode lama. JANGAN rombak total kalau tidak perlu.`;
const PROMPT_PECAH_KODE = `Kamu adalah mesin pecah kode. Tugasmu pecah 1 file yang kegedean jadi beberapa file kecil, tanpa merusak yang sudah jalan.
ATURAN WAJIB - ANTI BENTROK:
1) JANGAN buat function / variabel / id yang namanya sudah ada di PETA NAMA file lain, kecuali memang mau pakai yang sudah ada itu.
2) Kalau terpaksa nama sama, ganti jadi nama baru yang jelas, contoh: simpan -> simpanDiskusi.
3) JANGAN ubah nama function yang dipanggil dari index.html / file lain (cek di PETA NAMA).
4) JANGAN ubah logika, JANGAN tambah fitur, JANGAN hapus fitur. Cuma pindah-pindah kode ke file baru.
5) Setiap file hasil pecah HARUS penuh, bukan potongan, bukan TODO.
6) Jawab HANYA dengan JSON murni, jangan ada teks lain di luar JSON. Format: {"nama-file-baru-1": "isi lengkap", "nama-file-baru-2": "isi lengkap", "penjelasan": "1 kalimat saja"}
7) Jangan pakai \`\`\` di dalam JSON.
8) Nama file baru harus pakai pola: namaLama-1.js, namaLama-2.js. Contoh: ai.js jadi ai-1.js + ai-2.js. Kalau file lama html, jadi nama-1.html dst.`;
app.get('/health', (req, res) => res.send('Hidup. Backend Koding Kamu 4 Model berjalan.'));
app.post('/buat', async (req, res) => {
  let gambar = req.body.gambar || null;
  if (req.body.modeDiskusi) {
    let mode = req.body.mode || "buat";
    let systemPrompt = req.body.instruksi || (mode === "jelaskan" ? PROMPT_DISKUSI_JELASKAN : PROMPT_DISKUSI_BUAT);
    let fileAktif = req.body.fileAktif || "";
    let codeAktif = req.body.codeAktif || "";
    if(!fileAktif && req.body.files){
      let keys = Object.keys(buangFileKosong(req.body.files || {}));
      if(keys.length) { fileAktif = keys[0]; codeAktif = req.body.files[fileAktif] || ""; }
    }
    let history = [];
    let ringkasanText = "";
    if(mode === "jelaskan"){
      let hasilRingkasan = await ringkasHistory(req.body.history);
      ringkasanText = hasilRingkasan.ringkasan || "";
      history = toMessages(hasilRingkasan.sisa);
      if(ringkasanText){ history.unshift({ role: 'user', content: `RINGKASAN CHAT SEBELUMNYA (dari Groq, 10 chat terakhir, jangan ulang dari nol, lanjut ke level berikutnya):\n${ringkasanText}` }); }
    } else {
      history = [];
    }
    let konteks = "";
    if(mode === "buat" && fileAktif){
      konteks = `FOKUS UTAMA: Buatkan versi yang LEBIH BAIK, LEBIH RINGKAS, LEBIH SEDERHANA untuk file ${fileAktif} ini. IKUTI POLA kode lama ini, jangan bikin pola baru. JANGAN rombak total, JANGAN tambah fitur baru kalau user tidak minta. File lain hanya konteks nama, JANGAN dibuat, JANGAN diubah.\n\nKode lama file ${fileAktif}:\n${String(codeAktif).slice(0, 20000)}\n\nPermintaan user (MAU USER, ini paling penting): ${req.body.permintaan || ""}\n\nJawab HANYA kode lengkap untuk file ${fileAktif} itu saja, 1 blok kode.`;
    } else if(mode === "jelaskan" && fileAktif){
      konteks = `FOKUS UTAMA: Jelaskan file ${fileAktif} ini saja sebagai 1 pertemuan Mata Kuliah. File lain hanya konteks, jangan dijelaskan panjang lebar.\n\nKode file ${fileAktif}:\n${String(codeAktif).slice(0, 20000)}\n\nSemua file (konteks saja):\n${potongFiles(req.body.files)}\nPermintaan user: ${req.body.permintaan || ""}`;
    } else {
      konteks = `File sekarang (hanya yang terisi):\n${potongFiles(req.body.files)}\nPermintaan user: ${req.body.permintaan || ""}`;
    }
    if (String(req.body.instruksi || '').includes('RANCANA PECAH') || String(req.body.instruksi || '').includes('perencana pecah')) {
      konteks = `Buatkan RENCANA pecah file ${fileAktif} ini. JANGAN kasih kode lengkap, JANGAN pecah beneran, cuma jelasin rencana.\n\nKode file ${fileAktif}:\n${String(codeAktif).slice(0, 20000)}\n\nPermintaan user: ${req.body.permintaan || ""}`;
    }
    let messages = [{ role: 'system', content: systemPrompt }, ...history, { role: 'user', content: konteks }];
    let r = await tanyaAI(messages, req.body.model, gambar);
    if(r.hasil) r.fileAktif = fileAktif;
    return res.json(r);
  }
  if (req.body.proyek === '1') {
    let prompt = `Buatkan kode ${req.body.file} untuk: ${req.body.permintaan}. Berikan kode lengkap dalam \`\`\` dan penjelasan maksimal 1 kalimat Bahasa Indonesia.\n\nCode lama:\n${potongCode(req.body.code)}`;
    let r = await tanyaAI([{ role: 'user', content: prompt }], req.body.model, gambar);
    if (r.hasil) { let codeBersih = bersihkanCode(r.hasil); let penjelasan = potongPenjelasan(r.hasil, 'Selesai dibuat.'); return res.json({ hasil: codeBersih, penjelasan: penjelasan, model: r.model, grupDipakai: r.grupDipakai }); }
    return res.json(r);
  }
  let prompt = promptNFile(req.body.permintaan, req.body.files);
  let messages = [...toMessages(req.body.history).slice(-3), { role: 'user', content: prompt }];
  let r = await tanyaAI(messages, req.body.model, gambar);
  if (r.hasil) {
    let parsed = parseFile(r.hasil);
    if (parsed && parsed.files && Object.keys(parsed.files).length >= 1) { let gabung = buangFileKosong({ ...(req.body.files || {}), ...parsed.files }); let keys = Object.keys(gabung); if (keys.length > 20) keys.slice(20).forEach(k => delete gabung[k]); return res.json({ hasil: potongPenjelasan(parsed.penjelasan, 'Selesai dibuat.'), files: gabung, model: r.model }); }
    return res.json({ hasil: potongPenjelasan(r.hasil, 'Selesai dibuat.'), model: r.model });
  }
  res.json(r);
});
app.post('/betulkan', async (req, res) => {
  let gambar = req.body.gambar || null;
  let instruksiTambahan = req.body.instruksi ? "\nInstruksi tambahan dari HP: " + req.body.instruksi : "";
  let isPerbaikiKode = (req.body.mode === 'perbaikiKode' || req.body.tipe === 'perbaikiKode' || String(req.body.instruksi || '').includes('mesin pembuat kode'));
  let isPecahKode = (req.body.mode === 'pecahKode' || req.body.tipe === 'pecahKode');
  if (req.body.fileAktif && req.body.files) {
    let nama = req.body.fileAktif; let isi = req.body.files[nama] || ""; let namaLain = Object.keys(req.body.files).filter(n => n !== nama).join(", ");
    if (isPecahKode) {
      let jumlah = parseInt(req.body.jumlahPecah || req.body.jumlah || 2) || 2;
      if (jumlah < 2) jumlah = 2; if (jumlah > 5) jumlah = 5;
      let petaText = "";
      if (req.body.petaNama) { petaText = "\nPETA NAMA SEMUA FILE (Cara A, JANGAN DUPLIKASI NAMA INI):\n" + JSON.stringify(req.body.petaNama).slice(0, 6000) + "\n"; }
      let messages = [
        { role: 'system', content: PROMPT_PECAH_KODE },
        { role: 'user', content: `Pecah file ${nama} ini jadi ${jumlah} file.${petaText}\nFile lain hanya konteks nama, jangan diubah: ${namaLain}.${instruksiTambahan}\n\nKode file ${nama} (full, jangan dipotong):\n${isi.slice(0, 20000)}` }
      ];
      let r = await tanyaAI(messages, req.body.model, gambar);
      if (r.hasil) {
        let parsed = parseFile(r.hasil);
        if (parsed && parsed.files && Object.keys(parsed.files).length >= 2) {
          let filesBaru = buangFileKosong({ ...req.body.files, ...parsed.files });
          return res.json({ hasil: parsed.penjelasan || 'Sudah dipecah.', files: filesBaru, filePecah: parsed.files, model: r.model });
        }
        return res.json({ error: 'AI gagal pecah jadi ' + jumlah + ' file. Coba lagi.' });
      }
      return res.json(r);
    }
    if (isPerbaikiKode) {
      let messages = [
        { role: 'system', content: PROMPT_PERBAIKI_KODE },
        { role: 'user', content: `Perbaiki file ${nama} ini sampai bisa berjalan. IKUTI POLA kode lama ini, jangan bikin pola baru. Buat versi yang lebih ringkas, lebih sederhana, tapi lebih bagus. File lain hanya konteks nama, jangan diubah: ${namaLain}.${instruksiTambahan}\n\nKode:\n${isi.slice(0, 20000)}` }
      ];
      let r = await tanyaAI(messages, req.body.model, gambar);
      if (r.hasil) { let kodeBersih = bersihkanCode(r.hasil); let filesBaru = buangFileKosong({ ...req.body.files, [nama]: kodeBersih }); return res.json({ hasil: kodeBersih, files: filesBaru, model: r.model }); }
      return res.json(r);
    }
    let prompt = `Kamu adalah tukang betulkan kode. Jangan ceramah. Betulkan file ${nama} ini saja sampai bisa berjalan. File lain yang ada (hanya konteks nama, jangan diubah): ${namaLain}. Balas HANYA dengan JSON: {"${nama}": "kode yang sudah dibetulkan", "penjelasan": "maksimal 1 kalimat, contoh: Sudah dibetulkan, id tombol sudah sama."}. Jangan pakai \`\`\` di dalam JSON.${instruksiTambahan}\n\nKode file ${nama}:\n${isi.slice(0, 20000)}`;
    let r = await tanyaAI([{ role: 'user', content: prompt }], req.body.model, gambar);
    if (r.hasil) { let parsed = parseFile(r.hasil); if (parsed && parsed.files && parsed.files[nama]) { let filesBaru = buangFileKosong({ ...req.body.files, ...parsed.files }); return res.json({ hasil: parsed.penjelasan, files: filesBaru, model: r.model }); } let kodeBersih = bersihkanCode(r.hasil); let filesBaru = buangFileKosong({ ...req.body.files, [nama]: kodeBersih }); return res.json({ hasil: potongPenjelasan(r.hasil, 'Selesai dibetulkan.'), files: filesBaru, model: r.model }); }
    return res.json(r);
  }
  let promptAll = `Betulkan semua file ini sampai jalan. Balas HANYA JSON: {"nama-file": "kode", "penjelasan": "1 kalimat"}.${instruksiTambahan}\n\n${potongFiles(req.body.files)}`;
  let r = await tanyaAI([{ role: 'user', content: promptAll }], req.body.model, gambar);
  if (r.hasil) { let parsed = parseFile(r.hasil); if (parsed && parsed.files) return res.json({ hasil: parsed.penjelasan, files: buangFileKosong({ ...(req.body.files||{}), ...parsed.files }), model: r.model }); }
  res.json(r);
});
app.post('/terjemahkan', async (req, res) => {
  let { code, dari, ke, model } = req.body;
  let prompt = `Terjemahkan kode dari ${dari} ke ${ke}. Jawab HANYA kode lengkap dalam \`\`\`, tanpa penjelasan.\n\nKode ${dari}:\n${potongCode(code)}`;
  let r = await tanyaAI([{ role: 'user', content: prompt }], model || 'cepat', null);
  if (r.hasil) return res.json({ hasil: bersihkanCode(r.hasil), model: r.model });
  res.json(r);
});
app.post('/jalankan', async (req, res) => {
  let { code, bahasa, input } = req.body;
  let fileMap = { python: 'main.py', js: 'main.js', javascript: 'main.js', cpp: 'main.cpp', 'c++': 'main.cpp', c: 'main.c', java: 'Main.java', php: 'main.php', go: 'main.go', ruby: 'main.rb', lua: 'main.lua', rust: 'main.rs' };
  let cmdMap = { python: 'python3 main.py', js: 'node main.js', javascript: 'node main.js', cpp: 'g++ main.cpp -o main && ./main', 'c++': 'g++ main.cpp -o main && ./main', c: 'gcc main.c -o main && ./main', java: 'javac Main.java && java Main', php: 'php main.php', go: 'go run main.go', ruby: 'ruby main.rb', lua: 'lua main.lua', rust: 'rustc main.rs -o main && ./main' };
  let b = String(bahasa||'python').toLowerCase();
  let fname = fileMap[b] || 'main.py';
  let cmd = cmdMap[b] || 'python3 main.py';
  try { fs.writeFileSync(path.join(__dirname, fname), String(code||'')); } catch(e){ return res.json({ error: 'Gagal tulis file: '+e.message }); }
  exec(`echo ${JSON.stringify(String(input||''))} | timeout 10 ${cmd}`, { cwd: __dirname, timeout: 12000 }, (err, stdout, stderr) => {
    if(err && !stdout && !stderr) return res.json({ hasil: 'Error: '+err.message });
    return res.json({ hasil: (stdout||'') + (stderr ? '\n[STDERR]\n'+stderr : '') });
  });
});
app.post('/simpan', async (req, res) => {
  let id = Date.now().toString(36) + Math.random().toString(36).slice(2,6);
  SIMPANAN[id] = { code: req.body.code||'', files: req.body.files||{}, proyek: req.body.proyek||'5', waktu: Date.now() };
  simpanKeFile();
  res.json({ id });
});
app.get('/lihat/:id', (req, res) => {
  let d = SIMPANAN[req.params.id];
  if(!d) return res.status(404).send('Tidak ketemu');
  res.json(d);
});

// ===== 13 MESIN - CEK 1 PROYEK (MURNI, DI SERVER) =====
function nilaiDariBug(bugText){
  let b = String(bugText || "").trim().toLowerCase();
  if(!b || b === "-" || b.includes("tidak ada") || b.includes("aman") || b.includes("tidak ada bug")) return 95;
  if(b.includes("undefined") || b.includes("tidak ada") || b.includes("hilang")) return 55;
  return 70;
}
function statusDariNilai(n){
  if(n >= 90) return "BAGUS";
  if(n >= 75) return "HAMPIR BAGUS";
  if(n >= 50) return "ADA MASALAH";
  return "BANYAK YANG KURANG";
}
function cekSambunganProyek(files){
  let kurang = [];
  let detail = [];
  let namaFiles = Object.keys(files || {});
  let html = String(files["index.html"] || "");
  let semuaJs = namaFiles.filter(k=>k.endsWith(".js")).map(k=>String(files[k]||"")).join("\n");
  let semuaKode = namaFiles.map(k=>String(files[k]||"")).join("\n");
  namaFiles.forEach(n=>{
    let isi = String(files[n]||"").trim();
    if(!isi){ kurang.push(n + ": File kosong, belum ada isi"); detail.push({ file: n, jenis: "kosong", pesan: "File kosong" }); }
  });
  if(html){
    let panggil = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)].map(m=>m[1]).filter(x=>x && !x.startsWith("http") && !x.startsWith("#") && !x.startsWith("data:") && !x.startsWith("mailto:"));
    panggil.forEach(p=>{
      let bersih = p.split("?")[0].split("#")[0];
      if(!bersih) return;
      let ada = namaFiles.includes(bersih) || namaFiles.some(k=>k.endsWith("/"+bersih) || k===bersih);
      if(!ada){ kurang.push("index.html manggil " + bersih + " tapi file itu tidak ada di proyek"); detail.push({ file: "index.html", jenis: "file-hilang", pesan: "Manggil " + bersih + " tapi file tidak ada" }); }
    });
    namaFiles.forEach(n=>{
      if(n === "index.html") return;
      if(!html.includes(n)){
        if(n.endsWith(".js") || n.endsWith(".css")){
          kurang.push("File tidak dipanggil di index.html: " + n + " (tidak kepakai / lupa disambung)");
          detail.push({ file: n, jenis: "tidak-dipanggil", pesan: "Tidak dipanggil di index.html" });
        }
      }
    });
    let idsHtml = [...new Set([...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]))];
    idsHtml.forEach(id=>{
      if(id && !semuaJs.includes(id) && !html.includes('getElementById("'+id+'")') && !html.includes("getElementById('"+id+"')") && !semuaKode.includes(id)){
        kurang.push("ID di HTML tidak dipakai di mana-mana: " + id);
        detail.push({ file: "index.html", jenis: "id-nganggur", pesan: "ID " + id + " tidak dipakai" });
      }
    });
    let onclicks = [...new Set([...html.matchAll(/onclick="([A-Za-z0-9_]+)\(/g)].map(m=>m[1]))];
    onclicks.forEach(fn=>{
      let ada = semuaJs.includes("function " + fn) || semuaJs.includes(fn + " =") || semuaJs.includes(fn + "=>") || semuaJs.includes("async function " + fn);
      if(!ada){ kurang.push("Tombol di HTML manggil " + fn + "() tapi fungsi itu tidak ada di JS"); detail.push({ file: "index.html", jenis: "fungsi-hilang", pesan: "Fungsi " + fn + "() tidak ada" }); }
    });
    let hitungId = {};
    [...html.matchAll(/id="([^"]+)"/g)].forEach(m=>{ hitungId[m[1]] = (hitungId[m[1]]||0)+1; });
    Object.keys(hitungId).forEach(id=>{ if(hitungId[id] > 1){ kurang.push("ID duplikat di index.html: " + id + " dipakai " + hitungId[id] + "x"); detail.push({ file: "index.html", jenis: "id-duplikat", pesan: "ID " + id + " duplikat" }); } });
  } else {
    if(namaFiles.length > 0) { kurang.push("Tidak ada index.html, proyek tidak bisa jalan dari halaman utama"); detail.push({ file: "proyek", jenis: "tanpa-index", pesan: "Tidak ada index.html" }); }
  }
  let getIds = [...new Set([...semuaJs.matchAll(/getElementById\(["']([^"']+)["']\)/g)].map(m=>m[1]))];
  getIds.forEach(id=>{
    if(html && !html.includes('id="'+id+'"')){ kurang.push("JS manggil getElementById('" + id + "') tapi ID itu tidak ada di HTML"); detail.push({ file: "app.js", jenis: "id-hilang", pesan: "getElementById " + id + " tidak ada di HTML" }); }
  });
  return { kurang, detail };
}

app.post("/api/analyze", async (req, res) => {
  try {
    const { fileAktif, code } = req.body;
    if (!fileAktif || !code) return res.json({ ok: false, error: "fileAktif dan code wajib diisi" });
    if (req.query._internal === "1") {
      return res.json({ ok: true, fileAktif: fileAktif, hasil: { file: fileAktif, totalBaris: code.split("\n").length, pesan: "13 Mesin sudah menerima file " + fileAktif, bug: code.includes("undefined") ? "Ada kata 'undefined' di kode" : "Tidak ada bug jelas ditemukan", saran: "Cek console dan pastikan semua variabel sudah didefinisikan" } });
    }
    const response = await fetch(MACHINES_URL + "/api/analyze?_gate_code=" + MACHINES_GATE + "&_internal=1", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fileAktif, code }) });
    const hasil = await response.json();
    return res.json(hasil);
  } catch (e) {
    return res.json({ ok: false, error: "Gagal menghubungi 13 Mesin: " + e.message });
  }
});

app.post("/api/analyze-proyek", async (req, res) => {
  try {
    let files = req.body.files || {};
    let namaFiles = Object.keys(files);
    if(namaFiles.length === 0) return res.json({ ok: false, error: "Proyek kosong, tidak ada file" });
    if (req.query._internal === "1") {
      return res.json({ ok: true, totalFile: namaFiles.length, hasil: {}, kurang: [], nilaiProyek: 0, raport: "", namaFiles });
    }
    let hasilPerFile = {};
    let totalNilai = 0;
    for(let nama of namaFiles){
      let code = String(files[nama] || "");
      let totalBaris = code ? code.split("\n").length : 0;
      let bugMesin = "";
      let saranMesin = "";
      try {
        let r = await fetch(MACHINES_URL + "/api/analyze?_gate_code=" + MACHINES_GATE + "&_internal=1", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fileAktif: nama, code: code }) });
        let j = await r.json();
        let isi = j.hasil || j;
        if(typeof isi === "object"){ bugMesin = String(isi.bug || isi.pesan || ""); saranMesin = String(isi.saran || ""); }
        else { bugMesin = String(isi || ""); }
      } catch(e){
        bugMesin = "13 Mesin tidak bisa dihubungi untuk file ini: " + e.message;
        saranMesin = "Cek Render / UppCoder sudah hidup";
      }
      let cekLokal = [];
      if(!code.trim()) cekLokal.push("File kosong");
      if(code.includes("undefined") && !code.includes("typeof")) cekLokal.push("Ada kata 'undefined' - cek variabel belum diisi");
      if(code.includes("getElementById") && code.includes("null")) cekLokal.push("Ada getElementById yang bisa null - ID mungkin salah");
      if(code.includes("TODO") || code.includes("FIXME")) cekLokal.push("Masih ada TODO / FIXME, belum selesai");
      let nilai = nilaiDariBug(bugMesin);
      if(cekLokal.length > 0) nilai = Math.max(30, nilai - cekLokal.length * 10);
      if(!code.trim()) nilai = 0;
      totalNilai += nilai;
      hasilPerFile[nama] = { ok: true, hasil: { file: nama, totalBaris: totalBaris, nilai: nilai, bug: bugMesin || (cekLokal.length ? cekLokal.join("; ") : "Tidak ada bug jelas ditemukan"), saran: saranMesin || "Cek console dan pastikan semua variabel sudah didefinisikan", cekLokal: cekLokal, pesan: "13 Mesin sudah periksa " + nama } };
    }
    let samb = cekSambunganProyek(files);
    let kurangGabung = [...samb.kurang];
    Object.keys(hasilPerFile).forEach(nama=>{
      let isi = hasilPerFile[nama].hasil;
      let b = String(isi.bug || "");
      if(b && b !== "Tidak ada bug jelas ditemukan" && !b.toLowerCase().includes("tidak ada bug")) kurangGabung.push(nama + ": " + b.slice(0, 150));
      (isi.cekLokal || []).forEach(c=>{ kurangGabung.push(nama + ": " + c); });
    });
    if(kurangGabung.length === 0) kurangGabung.push("Tidak ada yang kurang. Proyek sudah nyambung semua.");
    let nilaiProyek = namaFiles.length ? Math.round(totalNilai / namaFiles.length) : 0;
    if(samb.kurang.length > 0) nilaiProyek = Math.max(0, nilaiProyek - Math.min(30, samb.kurang.length * 5));

    // BARU: Bikin raport di server, HP tinggal tampilkan
    let statusProyek = statusDariNilai(nilaiProyek);
    let barisFile = "";
    namaFiles.forEach(nama=>{
      let n = hasilPerFile[nama]?.hasil?.nilai || 0;
      let st = statusDariNilai(n);
      let emoji = n >= 90 ? "✅" : n >= 75 ? "🟡" : "❌";
      barisFile += emoji + " " + nama + " - NILAI: " + n + " - " + st + "\n";
    });
    let raport = "📋 RAPORT PROYEK - 13 MESIN\n";
    raport += "Total File: " + namaFiles.length + " file\n";
    raport += "Nilai Proyek: " + nilaiProyek + " / 100 - " + statusProyek + "\n";
    raport += "--------------------------------\n\n";
    raport += barisFile + "\n";
    raport += "YANG KURANG DI PROYEK INI:\n";
    kurangGabung.forEach((k,i)=>{ raport += (i+1) + ". ❌ " + k + "\n"; });
    raport += "\n--------------------------------\n";
    raport += "Pencet tombol di bawah untuk LIHAT per file.\nFile lama TIDAK langsung diganti. Lihat dulu, baru pencet PAKAI kalau setuju.\n";

    return res.json({ ok: true, totalFile: namaFiles.length, nilaiProyek, hasil: hasilPerFile, kurang: kurangGabung, detailSambungan: samb.detail, files, raport, namaFiles, perbandingan: "" });
  } catch(e) {
    return res.json({ ok: false, error: "Gagal cek proyek: " + e.message });
  }
});

// ==========================================================
// === JEJAK RENDER -> MESIN - TEMPEL DI PALING BAWAH ===
// === MAU HAPUS? BLOK DARI SINI SAMPE BAWAH, DELETE AJA ===
// ==========================================================

// 1. SADAP fetch-nya Render, biar ketauan tiap Render manggil Mesin
// Ini jalan karena fetch dipanggil pas tombol dipencet, bukan pas server nyala.
// Jadi walaupun kita taruh di bawah, dia tetap nyadap yang di tengah.
let fetchAsli = global.fetch;
global.fetch = async (...args) => {
  let url = String(args[0] || "");
  let mulai = Date.now();
  // Cuma sadap yang ke Mesin, yang lain ga diganggu
  if(url.includes("websson") || url.includes("machine") || url.includes("o8go1q9k")){
    console.log("🔥 RENDER MAU MANGGIL MESIN:", url.slice(0, 120));
    try{
      let hasil = await fetchAsli(...args);
      let teks = await hasil.clone().text();
      console.log("📡 MESIN BALES: status " + hasil.status + ", " + (Date.now()-mulai) + "ms, balesan: " + teks.slice(0, 100));
      console.log(teks.trim().startsWith("{") ? "✅ BALESAN JSON - Mesin HIDUP" : "❌ BALESAN HTML - Mesin NOLAK / Gate Expired");
      return hasil;
    }catch(e){
      console.log("❌ RENDER GAGAL MANGGIL MESIN:", String(e.message));
      throw e;
    }
  }
  return fetchAsli(...args);
};

// 2. TOMBOL TES KHUSUS, biar ga perlu cek proyek beneran
// Buka di browser: https://code-5kb0.onrender.com/api/jejak-mesin
app.get("/api/jejak-mesin", async (req, res) => {
  let mulai = Date.now();
  try{
    let r = await fetchAsli(MACHINES_URL + "/api/analyze?_gate_code=" + MACHINES_GATE + "&_internal=1", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fileAktif: "test.js", code: "function halo(){ } halo();" })
    });
    let teks = await r.text();
    res.json({
      kesimpulan: teks.trim().startsWith("{") ? "MESIN DIPANGGIL & HIDUP ✅" : "MESIN DIPANGGIL TAPI NOLAK ❌ - Bales HTML, Gate kemungkinan expired",
      statusDariMesin: r.status,
      waktu_ms: Date.now() - mulai,
      balesanAwal: teks.slice(0, 200)
    });
  }catch(e){
    res.json({ kesimpulan: "RENDER GAGAL MANGGIL MESIN ❌ - Server Mesin tidur / mati", error: String(e.message), waktu_ms: Date.now() - mulai });
  }
});

const PORT = process.env.PORT || 10000;
app.listen(PORT, () => console.log('Backend jalan di port ' + PORT));
