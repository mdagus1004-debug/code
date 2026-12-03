// Backend Koding Kamu - 4 MODEL: Groq + OpenRouter + Gambar Galeri/Kamera
// VERSI FINAL - Pakai Sendiri, Buka di GitHub + Render + HP
const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(__dirname, { index: 'index.html', maxAge: 0, setHeaders: (res, filePath) => { if (filePath.endsWith('index.html') || filePath.endsWith('app.js')) { res.set('Cache-Control', 'no-cache, no-store, must-revalidate'); } } }));
// PERBAIKI - Tambah /.env biar kunci tidak bocor
app.get(['/server.js', '/simpanan.json', '/package.json', '/.env', '/.git'], (req, res) => res.status(403).send('Tidak boleh'));

const GROQ_KEY = process.env.GROQ_API_KEY;
const OPENROUTER_KEY = process.env.OPENROUTER_API_KEY;

// 1=GPT-OSS, 2=Particle, 3=Nemotron Ultra, 4=Super VL
// Kunci cepat/bikin/pintar/gambar JANGAN diganti, karena app.js pakai kunci ini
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
function potongFiles(files) { if (!files || typeof files !== 'object') return ''; return Object.keys(files).map(k => `=== ${k} ===\n${String(files[k] || '').slice(0, 1500)}`).join('\n\n'); }
function potongCode(code) { return String(code || '').slice(0, 5000); }
function bersihkanCode(teks){ if(!teks) return ''; let m = teks.match(/```[a-z]*\n?([\s\S]*?)```/i); if(m) return m[1].trim(); return teks.trim(); }
function buangFileKosong(files){ if(!files) return {}; let bersih = {}; Object.keys(files).forEach(k => { let isi = String(files[k] || '').trim(); if(isi !== '' && isi !== '{}' && isi !== '# Proyek Saya') bersih[k] = files[k]; }); return bersih; }

// Panggil 1 model lewat OpenAI-compatible API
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
    // BARU - Timeout 60 detik, biar HP tidak nunggu 2 menit kalau Groq lambat
    let controller = new AbortController();
    let timer = setTimeout(()=>controller.abort(), 60000);
    let res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key, 'HTTP-Referer': 'https://koding-kamu.onrender.com', 'X-Title': 'Koding Kamu' }, body: JSON.stringify({ model: info.model, messages: msgs, temperature: 0.3, max_tokens: 4000 }), signal: controller.signal });
    clearTimeout(timer);
    let data = await res.json();
    if(data.error){ console.log('GAGAL:', info.model, data.error.message); return { gagal: data.error.message }; }
    let hasil = data.choices?.[0]?.message?.content;
    if(hasil){ console.log('BERHASIL:', info.model); return { hasil }; }
    return { gagal: 'Jawaban kosong' };
  } catch(e){ console.log('GAGAL FETCH:', info.model, e.message); return { gagal: e.message }; }
}

async function tanyaAI(messages, kategori, gambar){
  // BARU - Kalau ada gambar, paksa ke Super VL dulu, jangan dibuang diam-diam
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
  if (m2.length > 0) { m2.forEach(x => { let nama = x[1].trim(); let isi = x[2].trim().replace(/^```[a-z]*\n?/i, "").replace(/```$/, "").trim(); files[nama] = isi; }); return { files: buangFileKosong(files), penjelasan: teks.slice(0, 500) }; }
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

app.get('/health', (req, res) => res.send('Hidup. Backend Koding Kamu 4 Model berjalan.'));
// PERBAIKI - Hapus app.get('/', ...) yang duplikat, karena express.static di atas sudah layani index.html
app.post('/buat', async (req, res) => {
  let gambar = req.body.gambar || null;
  if (req.body.modeDiskusi) {
    let history = toMessages(req.body.history);
    let konteks = `Kamu bantu diskusi code File Dinamis. File sekarang (hanya yang terisi):\n${potongFiles(req.body.files)}\nJawab Bahasa Indonesia sederhana. Jangan buat code baru kecuali diminta. Jangan sarankan buat file kosong.`;
    let messages = [{ role: 'user', content: konteks }, ...history];
    let r = await tanyaAI(messages, req.body.model, gambar);
    return res.json(r);
  }
  if (req.body.proyek === '1') {
    let prompt = `Buatkan kode ${req.body.file} untuk: ${req.body.permintaan}. Berikan kode lengkap dalam \`\`\` dan penjelasan singkat Bahasa Indonesia.\n\nCode lama:\n${potongCode(req.body.code)}`;
    let r = await tanyaAI([{ role: 'user', content: prompt }], req.body.model, gambar);
    if (r.hasil) { let codeBersih = bersihkanCode(r.hasil); let penjelasan = r.hasil.replace(/```[\s\S]*?```/g, '').trim().slice(0, 1000) || 'Selesai dibuat.'; return res.json({ hasil: codeBersih, penjelasan: penjelasan, model: r.model, grupDipakai: r.grupDipakai }); }
    return res.json(r);
  }
  let prompt = promptNFile(req.body.permintaan, req.body.files);
  let messages = [...toMessages(req.body.history).slice(-3), { role: 'user', content: prompt }];
  let r = await tanyaAI(messages, req.body.model, gambar);
  if (r.hasil) {
    let parsed = parseFile(r.hasil);
    if (parsed && parsed.files && Object.keys(parsed.files).length >= 1) { let gabung = buangFileKosong({ ...(req.body.files || {}), ...parsed.files }); let keys = Object.keys(gabung); if (keys.length > 20) keys.slice(20).forEach(k => delete gabung[k]); return res.json({ hasil: parsed.penjelasan || r.hasil.slice(0, 1000), files: gabung, model: r.model }); }
    return res.json({ hasil: r.hasil, model: r.model });
  }
  res.json(r);
});
app.post('/betulkan', async (req, res) => {
  let gambar = req.body.gambar || null;
  if (req.body.fileAktif && req.body.files) {
    let nama = req.body.fileAktif; let isi = req.body.files[nama] || ""; let namaLain = Object.keys(req.body.files).filter(n => n !== nama).join(", ");
    let prompt = `Betulkan file ${nama} ini saja sampai bisa berjalan. File lain yang ada (hanya konteks nama, jangan diubah): ${namaLain}. Balas HANYA dengan JSON: {"${nama}": "kode yang sudah dibetulkan", "penjelasan": "apa yang salah"}. Jangan pakai \`\`\` di dalam JSON.\n\nKode:\n${isi.slice(0, 5000)}`;
    let r = await tanyaAI([{ role: 'user', content: prompt }], req.body.model, gambar);
    if (r.hasil) { let parsed = parseFile(r.hasil); if (parsed && parsed.files && parsed.files[nama]) { let filesBaru = buangFileKosong({ ...req.body.files, [nama]: parsed.files[nama] }); return res.json({ hasil: parsed.penjelasan || 'Diperbaiki.', files: filesBaru, model: r.model }); } return res.json({ hasil: r.hasil, model: r.model }); }
    return res.json(r);
  }
  if (req.body.proyek === '5' || req.body.files) {
    let prompt = promptNFile('Perbaiki semua file ini sampai bisa berjalan. Buang file yang tidak terpakai / kosong. Jelaskan apa yang salah dengan Bahasa Indonesia.', req.body.files);
    let r = await tanyaAI([{ role: 'user', content: prompt }], req.body.model, gambar);
    if (r.hasil) { let parsed = parseFile(r.hasil); if (parsed && parsed.files) { let filesBaru = buangFileKosong({ ...(req.body.files || {}), ...parsed.files }); return res.json({ hasil: parsed.penjelasan || 'Diperbaiki.', files: filesBaru, model: r.model }); } }
    return res.json(r);
  }
  let r = await tanyaAI([{ role: 'user', content: `Perbaiki kode ${req.body.mode} ini sampai bisa berjalan, berikan kode dalam \`\`\` dan penjelasan singkat Bahasa Indonesia:\n\n${potongCode(req.body.code)}` }], req.body.model, gambar);
  res.json(r);
});
app.post('/jelaskan', async (req, res) => {
  let isi = req.body.files ? potongFiles(req.body.files) : potongCode(req.body.code);
  let r = await tanyaAI([{ role: 'user', content: `Jelaskan code File Dinamis ini dengan Bahasa Indonesia sangat sederhana seperti ke anak umur 10 tahun. Jelaskan per file apa fungsinya, pakai contoh mainan / makanan. Hanya jelaskan file yang terisi, jangan bahas file kosong. Jangan beri code baru, hanya jelaskan.\n\n${isi}` }], req.body.model, req.body.gambar || null);
  res.json(r);
});
// BARU - TERJEMAHKAN BAHASA, misal Python -> JS biar bisa jalan di HP
app.post('/terjemahkan', async (req, res) => {
  let { code, dari, ke } = req.body;
  if(!code) return res.json({ error: 'Code kosong' });
  dari = dari || 'python';
  ke = ke || 'javascript';
  let prompt = `Terjemahkan code ${dari} ini ke ${ke}, sampai bisa berjalan. Jangan ubah logikanya. Berikan code lengkap dalam \`\`\` dan penjelasan singkat Bahasa Indonesia apa yang berubah.\n\nCode ${dari}:\n${String(code).slice(0,5000)}`;
  let r = await tanyaAI([{ role: 'user', content: prompt }], req.body.model || 'cepat', null);
  if(r.hasil){
    let codeBersih = bersihkanCode(r.hasil);
    let penjelasan = r.hasil.replace(/```[\s\S]*?```/g, '').trim().slice(0,1000) || 'Selesai diterjemahkan.';
    return res.json({ hasil: codeBersih, penjelasan, model: r.model });
  }
  res.json(r);
});
app.post('/simpan', (req, res) => { let id = Math.random().toString(36).slice(2, 8); SIMPANAN[id] = { code: req.body.code, bahasa: req.body.bahasa, files: req.body.files || null, proyek: req.body.proyek || '5', waktu: new Date().toISOString() }; simpanKeFile(); res.json({ id: id }); });
app.get('/lihat/:id', (req, res) => { let data = SIMPANAN[req.params.id]; if (!data) return res.json({ error: 'Link tidak ketemu. Mungkin Render baru restart. Tekan Bagikan lagi.' }); res.json(data); });
// BARU - JALANKAN DI RENDER, 11 BAHASA, BUAT HP YANG TIDAK BISA JALANKAN PHP / C++ / JAVA / GO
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
