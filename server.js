// Backend Koding Kamu - 4 MODEL: Groq + OpenRouter + Gambar Galeri/Kamera
// VERSI 2 PROMPT, 2 FUNGSI DISKUSI - Jelaskan panjang, Buat Kode kode saja
// BARU: </> Perbaiki Syntax (di HP saja) vs ✨ Perbaiki Kode (AI, kode saja)
// PERBAIKAN DISKUSI: Jelaskan + Buat Kode sekarang fokus ke fileAktif (file yang sedang dibuka)
// Buat Kode = saran kode lebih bagus, boleh rombak total, kode saja, tidak langsung timpa (dipilih di ai.js)
// BARU PROFESOR: Jelaskan = Profesor Programmer, 1x pencet = 1 Mata Kuliah lengkap, nambah ilmu
// BARU RINGKASAN: History diskusi diringkas pakai Groq (cepat), cuma 10 chat terakhir, token mentok
const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const app = express();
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

// ============ BARU: RINGKASAN GROQ - 10 CHAT TERAKHIR ============
// Kalau history <= 5, tidak diringkas, 0 token.
// Kalau > 5, ambil 10 chat terakhir saja. 5 lama -> diringkas Groq (cepat). 5 baru -> utuh.
// Yang lebih lama dari 10 dibuang, biar token mentok, tidak bengkak.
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

// ============ BARU: 2 PROMPT DISKUSI - PROFESOR ============
// PROMPT 1: JELASKAN - Profesor Programmer, 1x pencet = 1 Mata Kuliah lengkap, bukan satu-satu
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
- Kasih 1-2 ilmu naik level yang berhubungan dengan topik ini, yang tidak ada di kode user, tapi bikin user makin pintar. Contoh: kalau topiknya id, kasih ilmu tentang querySelector, class vs id, atau kenapa id harus unik. Ini yang bikin user nambah ilmu, bukan cuma betulin doang.

✏️ 5. TUGAS KECIL BIAR NEMPEL:
- Kasih 1 soal latihan kecil, 1 kalimat saja. User bisa coba sendiri. Contoh: Coba ganti id tombol jadi lain, apa yang terjadi?

💬 PENUTUP:
- 1 kalimat penyemangat + 1 pertanyaan pancingan buat kuliah berikutnya. Contoh: Besok mau belajar apa? Fungsi atau LocalStorage?

ATURAN WAJIB:
- Bahasa Indonesia sederhana, jangan bahasa Inggris sok pintar, kecuali nama kode.
- Jangan kasih kode lengkap, contoh kecil saja.
- Jangan ceramah bertele-tele, padat tapi lengkap. Total jangan lebih dari 1 layar HP yang kepanjangan banget, tapi tetap 1 mata kuliah utuh.
- Kalau user sudah pernah belajar topik ini di RINGKASAN CHAT SEBELUMNYA, jangan ulang dari nol. Lanjut ke level berikutnya, naik level.
- Kalau kode user tidak ada error, tetap ajarin: apa yang bagus dari kodenya + 1 ilmu biar lebih bagus lagi.`;
// PROMPT 2: BUAT KODE - kode saja, tanpa cerita, fokus ke fileAktif, boleh rombak total
const PROMPT_DISKUSI_BUAT = `Kamu adalah mesin pembuat kode. Kamu membuatkan versi yang LEBIH BAIK, LEBIH CANTIK, LEBIH BAGUS dari kode lama untuk file yang sedang dibuka user. BOLEH rombak total, BOLEH ganti total, asal logika / fungsi utama tetap jalan. ATURAN WAJIB: 1) Jawab HANYA dengan kode lengkap untuk file itu saja, 1 blok kode saja. 2) DILARANG menjelaskan, DILARANG cerita, DILARANG bilang 'berikut', 'sudah diperbaiki'. 3) DILARANG potong kode. Kirim sampai habis walau ratusan baris. 4) Jangan ada kata-kata di luar kode. 5) Jangan buat file lain, jangan ubah file lain.`;
// BARU: ✨ PERBAIKI KODE - kode saja
const PROMPT_PERBAIKI_KODE = `Kamu adalah mesin pembuat kode. ATURAN WAJIB: 1) Jawab HANYA dengan kode lengkap, 1 blok kode saja. 2) DILARANG menjelaskan, DILARANG cerita, DILARANG bilang 'berikut', 'sudah diperbaiki'. 3) DILARANG potong kode. Kirim sampai habis walau ratusan baris. 4) Jangan ada kata-kata di luar kode. 5) Jangan pakai JSON.`;

app.get('/health', (req, res) => res.send('Hidup. Backend Koding Kamu 4 Model berjalan.'));
app.post('/buat', async (req, res) => {
  let gambar = req.body.gambar || null;
  if (req.body.modeDiskusi) {
    let mode = req.body.mode || "buat";
    let systemPrompt = req.body.instruksi || (mode === "jelaskan" ? PROMPT_DISKUSI_JELASKAN : PROMPT_DISKUSI_BUAT);

    // ===== PERBAIKAN DISKUSI - KUNCI 1,2,3 =====
    // Sekarang terima fileAktif + codeAktif dari ai.js, tidak nebak lagi
    let fileAktif = req.body.fileAktif || "";
    let codeAktif = req.body.codeAktif || "";
    // Kalau frontend lama belum kirim fileAktif, fallback: pakai file pertama yang terisi
    if(!fileAktif && req.body.files){
      let keys = Object.keys(buangFileKosong(req.body.files || {}));
      if(keys.length) { fileAktif = keys[0]; codeAktif = req.body.files[fileAktif] || ""; }
    }

    // ===== HISTORY: JELASKAN pakai ringkasan Groq 10 chat, BUAT pakai cara lama =====
    let history = [];
    let ringkasanText = "";
    if(mode === "jelaskan"){
      let hasilRingkasan = await ringkasHistory(req.body.history);
      ringkasanText = hasilRingkasan.ringkasan || "";
      history = toMessages(hasilRingkasan.sisa);
      if(ringkasanText){
        history.unshift({ role: 'user', content: `RINGKASAN CHAT SEBELUMNYA (dari Groq, 10 chat terakhir, jangan ulang dari nol, lanjut ke level berikutnya):\n${ringkasanText}` });
      }
    } else {
      history = toMessages(req.body.history);
    }

    let konteks = "";
    if(mode === "buat" && fileAktif){
      // BUAT KODE: saran kode lebih baik untuk fileAktif saja, boleh rombak total
      konteks = `FOKUS UTAMA: Buatkan versi yang LEBIH BAIK, LEBIH CANTIK, LEBIH BAGUS untuk file ${fileAktif} ini. BOLEH rombak total, BOLEH ganti total, asal fungsi utama tetap jalan. File lain hanya konteks nama, JANGAN dibuat, JANGAN diubah.\n\nKode lama file ${fileAktif}:\n${String(codeAktif).slice(0, 20000)}\n\nPermintaan user: ${req.body.permintaan || ""}\n\nJawab HANYA kode lengkap untuk file ${fileAktif} itu saja, 1 blok kode.`;
    } else if(mode === "jelaskan" && fileAktif){
      // JELASKAN PROFESOR: jelaskan fileAktif saja, 1 mata kuliah lengkap
      konteks = `FOKUS UTAMA: Jelaskan file ${fileAktif} ini saja sebagai 1 pertemuan Mata Kuliah. File lain hanya konteks, jangan dijelaskan panjang lebar.\n\nKode file ${fileAktif}:\n${String(codeAktif).slice(0, 20000)}\n\nSemua file (konteks saja):\n${potongFiles(req.body.files)}\nPermintaan user: ${req.body.permintaan || ""}`;
    } else {
      // Fallback lama kalau tidak ada fileAktif sama sekali
      konteks = `File sekarang (hanya yang terisi):\n${potongFiles(req.body.files)}\nPermintaan user: ${req.body.permintaan || ""}`;
    }
    // History di belakang, konteks fileAktif di depan biar tidak ketutup history
    let messages = [{ role: 'system', content: systemPrompt }, ...history, { role: 'user', content: konteks }];
    let r = await tanyaAI(messages, req.body.model, gambar);
    // Kirim balik juga fileAktif biar frontend tahu saran ini untuk file mana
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

// ============ BARU: /betulkan bedakan Syntax vs Kode ============
app.post('/betulkan', async (req, res) => {
  let gambar = req.body.gambar || null;
  let instruksiTambahan = req.body.instruksi ? "\nInstruksi tambahan dari HP: " + req.body.instruksi : "";
  let isPerbaikiKode = (req.body.mode === 'perbaikiKode' || req.body.tipe === 'perbaikiKode' || String(req.body.instruksi || '').includes('mesin pembuat kode'));

  if (req.body.fileAktif && req.body.files) {
    let nama = req.body.fileAktif; let isi = req.body.files[nama] || ""; let namaLain = Object.keys(req.body.files).filter(n => n !== nama).join(", ");

    // ✨ PERBAIKI KODE: kode saja, jangan JSON
    if (isPerbaikiKode) {
      let messages = [
        { role: 'system', content: PROMPT_PERBAIKI_KODE },
        { role: 'user', content: `Perbaiki file ${nama} ini sampai bisa berjalan. File lain hanya konteks nama, jangan diubah: ${namaLain}.${instruksiTambahan}\n\nKode:\n${isi.slice(0, 20000)}` }
      ];
      let r = await tanyaAI(messages, req.body.model, gambar);
      if (r.hasil) {
        let kodeBersih = bersihkanCode(r.hasil);
        let filesBaru = buangFileKosong({ ...req.body.files, [nama]: kodeBersih });
        return res.json({ hasil: kodeBersih, files: filesBaru, model: r.model });
      }
      return res.json(r);
    }

    // Lama: JSON untuk betulkan biasa
    let prompt = `Kamu adalah tukang betulkan kode. Jangan ceramah. Betulkan file ${nama} ini saja sampai bisa berjalan. File lain yang ada (hanya konteks nama, jangan diubah): ${namaLain}. Balas HANYA dengan JSON: {"${nama}": "kode yang sudah dibetulkan", "penjelasan": "maksimal 1 kalimat, contoh: Sudah dibetulkan, id tombol sudah sama."}. Jangan pakai \`\`\` di dalam JSON.${instruksiTambahan}\n\nKode:\n${isi.slice(0, 20000)}`;
    let r = await tanyaAI([{ role: 'user', content: prompt }], req.body.model, gambar);
    if (r.hasil) { let parsed = parseFile(r.hasil); if (parsed && parsed.files && parsed.files[nama]) { let filesBaru = buangFileKosong({ ...req.body.files, [nama]: parsed.files[nama] }); return res.json({ hasil: potongPenjelasan(parsed.penjelasan, 'Diperbaiki.'), files: filesBaru, model: r.model }); } return res.json({ hasil: potongPenjelasan(r.hasil, 'Diperbaiki.'), model: r.model }); }
    return res.json(r);
  }
  if (req.body.proyek === '5' || req.body.files) {
    let prompt = promptNFile('Perbaiki semua file ini sampai bisa berjalan. Buang file yang tidak terpakai / kosong. Jelaskan apa yang salah dalam 1 kalimat saja dengan Bahasa Indonesia.' + instruksiTambahan, req.body.files);
    let r = await tanyaAI([{ role: 'user', content: prompt }], req.body.model, gambar);
    if (r.hasil) { let parsed = parseFile(r.hasil); if (parsed && parsed.files) { let filesBaru = buangFileKosong({ ...(req.body.files || {}), ...parsed.files }); return res.json({ hasil: potongPenjelasan(parsed.penjelasan, 'Diperbaiki.'), files: filesBaru, model: r.model }); } }
    return res.json(r);
  }
  let r = await tanyaAI([{ role: 'user', content: `Perbaiki kode ${req.body.mode} ini sampai bisa berjalan, berikan kode dalam \`\`\` dan penjelasan maksimal 1 kalimat Bahasa Indonesia:\n\n${potongCode(req.body.code)}` }], req.body.model, gambar);
  res.json(r);
});
app.post('/jelaskan', async (req, res) => {
  let isi = req.body.files ? potongFiles(req.body.files) : potongCode(req.body.code);
  let r = await tanyaAI([{ role: 'user', content: `Jelaskan code File Dinamis ini dengan Bahasa Indonesia sangat sederhana seperti ke anak umur 10 tahun. Jelaskan per file apa fungsinya, pakai contoh mainan / makanan. Hanya jelaskan file yang terisi, jangan bahas file kosong. Jangan beri code baru, hanya jelaskan. Maksimal 5 kalimat saja.\n\n${isi}` }], req.body.model, req.body.gambar || null);
  res.json(r);
});
app.post('/terjemahkan', async (req, res) => {
  let { code, dari, ke } = req.body;
  if(!code) return res.json({ error: 'Code kosong' });
  dari = dari || 'python';
  ke = ke || 'javascript';
  let prompt = `Terjemahkan code ${dari} ini ke ${ke}, sampai bisa berjalan. Jangan ubah logikanya. Berikan code lengkap dalam \`\`\` dan penjelasan maksimal 1 kalimat Bahasa Indonesia apa yang berubah.\n\nCode ${dari}:\n${String(code).slice(0,20000)}`;
  let r = await tanyaAI([{ role: 'user', content: prompt }], req.body.model || 'cepat', null);
  if(r.hasil){
    let codeBersih = bersihkanCode(r.hasil);
    let penjelasan = potongPenjelasan(r.hasil, 'Selesai diterjemahkan.');
    return res.json({ hasil: codeBersih, penjelasan, model: r.model });
  }
  res.json(r);
});
app.post('/simpan', (req, res) => { let id = Math.random().toString(36).slice(2, 8); SIMPANAN[id] = { code: req.body.code, bahasa: req.body.bahasa, files: req.body.files || null, proyek: req.body.proyek || '5', waktu: new Date().toISOString() }; simpanKeFile(); res.json({ id: id }); });
app.get('/lihat/:id', (req, res) => { let data = SIMPANAN[req.params.id]; if (!data) return res.json({ error: 'Link tidak ketemu. Mungkin Render baru restart. Tekan Bagikan lagi.' }); res.json(data); });
app.post('/jalankan', (req, res) => {
  let { code, bahasa, input } = req.body; if (!code || !code.trim()) return res.json({ hasil: 'Code masih kosong.' });
  bahasa = String(bahasa || 'python').toLowerCase();
  let fileTmp = '/tmp/kamu_' + Date.now() + '_' + Math.random().toString(36).slice(2,6);
  let cmd = '';
  let stdinFile = '';
  if(input){
    fs.writeFileSync(fileTmp + '_input.txt', String(input));
    stdinFile = ' < ' + fileTmp + '_input.txt';
  }
  if (bahasa === 'python' || bahasa === 'py') { fs.writeFileSync(fileTmp + '.py', code); cmd = `python3 ${fileTmp}.py${stdinFile}`; }
  else if (bahasa === 'js' || bahasa === 'javascript' || bahasa === 'node') { fs.writeFileSync(fileTmp + '.js', code); cmd = `node ${fileTmp}.js${stdinFile}`; }
  else if (bahasa === 'cpp' || bahasa === 'c++') { fs.writeFileSync(fileTmp + '.cpp', code); cmd = `g++ ${fileTmp}.cpp -o ${fileTmp} && ${fileTmp}${stdinFile}`; }
  else if (bahasa === 'c') { fs.writeFileSync(fileTmp + '.c', code); cmd = `gcc ${fileTmp}.c -o ${fileTmp} && ${fileTmp}${stdinFile}`; }
  else if (bahasa === 'java') { fs.writeFileSync('/tmp/Main.java', code); cmd = `javac /tmp/Main.java && java -cp /tmp Main${stdinFile}`; }
  else if (bahasa === 'php') { fs.writeFileSync(fileTmp + '.php', code); cmd = `php ${fileTmp}.php${stdinFile}`; }
  else if (bahasa === 'go') { fs.writeFileSync(fileTmp + '.go', code); cmd = `go run ${fileTmp}.go${stdinFile}`; }
  else if (bahasa === 'ruby' || bahasa === 'rb') { fs.writeFileSync(fileTmp + '.rb', code); cmd = `ruby ${fileTmp}.rb${stdinFile}`; }
  else if (bahasa === 'lua') { fs.writeFileSync(fileTmp + '.lua', code); cmd = `lua ${fileTmp}.lua${stdinFile}`; }
  else if (bahasa === 'rust' || bahasa === 'rs') { fs.writeFileSync(fileTmp + '.rs', code); cmd = `rustc ${fileTmp}.rs -o ${fileTmp} && ${fileTmp}${stdinFile}`; }
  else if (bahasa === 'csharp' || bahasa === 'c#') { fs.writeFileSync(fileTmp + '.cs', code); cmd = `dotnet script ${fileTmp}.cs 2>&1 || echo "C# di Render butuh project, coba pakai JS saja"`; }
  else return res.json({ error: 'Bahasa ' + bahasa + ' belum didukung Render. Coba: python, js, cpp, c, java, php, go, ruby, lua, rust' });
  exec(cmd, { timeout: 10000, maxBuffer: 1024 * 500 }, (err, stdout, stderr) => {
    try{ fs.unlinkSync(fileTmp + '_input.txt'); }catch(e){}
    if (err) return res.json({ hasil: 'Error:\n' + (stderr || err.message).slice(0,2000) });
    res.json({ hasil: (stdout || 'Berjalan, tapi tidak ada output.').slice(0,5000) });
  });
});
const PORT = process.env.PORT || 10000;
app.listen(PORT, () => console.log('Berjalan ' + PORT + ' | Groq:' + (GROQ_KEY ? 'ADA' : 'TIDAK ADA') + ' OpenRouter:' + (OPENROUTER_KEY ? 'ADA' : 'TIDAK ADA')));
