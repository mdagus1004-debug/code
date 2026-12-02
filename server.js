// Backend Koding Kamu - 5 File + Robot + Diskusi 5 Chat
const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');
const fs = require('fs');
const app = express();
app.use(cors());
app.use(express.json({limit: '10mb'}));

const GEMINI_KEY = process.env.GEMINI_API_KEY;

const GRUP_MODEL = {
  hemat: ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-2.5-flash-lite"],
  cepat: ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-3-flash"],
  pintar: ["gemini-4-hydrogen", "gemini-3.8-flash", "gemini-3.6-flash"]
};

const URUTAN_FALLBACK = {
  pintar: ["pintar", "cepat", "hemat"],
  cepat: ["cepat", "hemat", "pintar"],
  hemat: ["hemat", "cepat", "pintar"]
};

let SIMPANAN = {};

function terjemahkanError(teks){
  let e = (teks||"").toLowerCase();
  if(e.includes("syntaxerror") || e.includes("invalid syntax")) return "Ada yang salah ketik. Cek titik dua (:), kurung, atau koma.";
  if(e.includes("nameerror") || e.includes("is not defined")) return "Ada nama yang dipakai tapi belum dibuat.";
  if(e.includes("indentationerror")) return "Spasi di depan baris tidak rapi. Di Python, spasi itu penting.";
  if(e.includes("zerodivision") || e.includes("division by zero")) return "Tidak bisa bagi dengan nol.";
  if(e.includes("typeerror")) return "Tipe datanya tidak cocok. Misal angka ditambah teks.";
  if(e.includes("indexerror")) return "Kamu mengambil data di luar jumlah yang ada.";
  if(e.includes("keyerror")) return "Kunci yang kamu cari tidak ada.";
  if(e.includes("timeout") || e.includes("timed out")) return "Code berjalan terlalu lama, lebih dari 10 detik. Mungkin ada loop yang tidak berhenti.";
  return "";
}

// === BARU: Pecah balasan Gemini jadi 5 file ===
function pecahJadi5File(hasil){
  // Cari JSON: {"files": {"index.html": "...", ...}} atau {"index.html": "..."}
  try{
    let m = hasil.match(/\{[\s\S]*"index\.html"[\s\S]*\}/);
    if(m){
      let obj = JSON.parse(m[0]);
      let files = obj.files || obj;
      if(files['index.html']){
        return {
          'index.html': files['index.html'] || "",
          'style.css': files['style.css'] || "",
          'script.js': files['script.js'] || "",
          'data.json': files['data.json'] || "{}",
          'README.md': files['README.md'] || ""
        };
      }
    }
  }catch(e){}
  // Cari blok ```index.html ... ```
  try{
    let files = {};
    let regex = /```(\S+)\n([\s\S]*?)```/g;
    let match;
    while((match = regex.exec(hasil)) !== null){
      let nama = match[1].replace('html','index.html').replace('css','style.css').replace('js','script.js').replace('json','data.json').replace('md','README.md');
      if(['index.html','style.css','script.js','data.json','README.md'].includes(nama)){
        files[nama] = match[2].trim();
      }
    }
    if(files['index.html']) return files;
  }catch(e){}
  return null;
}

async function tanyaGemini(prompt, kategori, history = null){
  let grupAwal = GRUP_MODEL[kategori] ? kategori : "hemat";
  let urutanGrup = URUTAN_FALLBACK[grupAwal];
  let sudahDicoba = new Set();
  let contents;
  if(history && Array.isArray(history) && history.length > 0){
    contents = history.slice(-5).map(x => ({
      role: x.role === 'model' ? 'model' : 'user',
      parts: [{text: String(x.text || "").slice(0, 2000)}]
    }));
  } else {
    contents = [{parts:[{text:prompt}]}];
  }
  for(let namaGrup of urutanGrup){
    for(let model of GRUP_MODEL[namaGrup]){
      if(sudahDicoba.has(model)) continue;
      sudahDicoba.add(model);
      try{
        let res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_KEY}`,{
          method:'POST', headers:{'Content-Type':'application/json'},
          body: JSON.stringify({contents: contents})
        });
        let data = await res.json();
        if(data.error) continue;
        let hasil = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if(hasil) return {hasil, model, grupDipakai: namaGrup};
      }catch(e){ continue; }
    }
  }
  return {error:'Semua model habis limit. Coba lagi nanti.'};
}

function buatHistoryDiskusi(history, code, file, pertanyaanBaru, files){
  let h = [];
  if(history && Array.isArray(history)){
    h = history.slice(-5).map(x => ({
      role: x.role === 'model' ? 'model' : 'user',
      text: String(x.text || "").slice(0, 1500)
    }));
  }
  let teksFiles = "";
  if(files){
    teksFiles = Object.keys(files).map(k=>`=== ${k} ===\n${String(files[k]||"").slice(0,1500)}`).join("\n\n");
  } else {
    teksFiles = String(code || "").slice(0, 3000);
  }
  let konteks = `Kamu sedang membantu diskusi code. Bahasa sekarang: ${file}. Semua file di proyek:\n\n${teksFiles}\n\nJawab Bahasa Indonesia sederhana. Jangan buat code baru kecuali diminta.`;
  let contents = [{role:"user", text: konteks}];
  for(let item of h) contents.push(item);
  let terakhir = contents[contents.length-1];
  if(!terakhir || terakhir.text !== pertanyaanBaru){
    contents.push({role:"user", text: String(pertanyaanBaru).slice(0,2000)});
  }
  return contents;
}

function buatPrompt5File(permintaan, files){
  let lama = files ? Object.keys(files).map(k=>`=== ${k} ===\n${String(files[k]||"").slice(0,1500)}`).join("\n\n") : "";
  return `Kamu adalah guru koding untuk anak. Buatkan proyek web 5 file untuk: ${permintaan}.

WAJIB balas dengan format ini saja, jangan tambah penjelasan di luar JSON:
{
  "files": {
    "index.html": "kode lengkap html, pakai <link rel=\\"stylesheet\\" href=\\"style.css\\"> dan <script src=\\"script.js\\"></script>",
    "style.css": "kode css lengkap",
    "script.js": "kode js lengkap, tanpa <script> tag",
    "data.json": "data dalam JSON yang valid",
    "README.md": "penjelasan cara main dalam Bahasa Indonesia sederhana"
  },
  "penjelasan": "penjelasan singkat 2 kalimat Bahasa Indonesia"
}

File lama (kalau ada, lanjutkan dari sini):
${lama}

Aturan:
- index.html harus lengkap, bisa dibuka langsung
- script.js jangan pakai <script>
- data.json harus JSON valid, bukan teks biasa
- Buat yang seru, warna bagus, bisa dipakai di HP
- Bahasa Indonesia sederhana`;
}

function buatPrompt1File(permintaan, file, code){
  // Robot / Python / JS / HTML 1 file
  if(file === 'py'){
    return `Buatkan kode Python 1 file untuk: ${permintaan}. Ini untuk robot / hitung-hitungan. Berikan kode lengkap dalam \`\`\`python dan penjelasan singkat Bahasa Indonesia sederhana. Pakai print() untuk hasil. Jangan pakai input() yang menunggu ketikan, pakai angka contoh langsung. Code lama:\n\n${String(code||"").slice(0,2000)}`;
  }
  return `Buatkan kode ${file} untuk: ${permintaan}. Berikan kode lengkap dalam \`\`\` dan penjelasan singkat Bahasa Indonesia. Code lama:\n\n${String(code||"").slice(0,2000)}`;
}

app.get('/', (req,res)=>res.send('Hidup. Backend Koding Kamu 5 File berjalan.'));

app.post('/betulkan', async (req,res)=>{
  // 5 File
  if(req.body.proyek === '5' || req.body.files){
    let prompt = buatPrompt5File("Perbaiki 5 file ini sampai bisa berjalan, jangan ubah yang sudah benar. Error / permintaan: Perbaiki", req.body.files);
    let r = await tanyaGemini(prompt, req.body.model);
    if(r.hasil){
      let filesBaru = pecahJadi5File(r.hasil);
      if(filesBaru) return res.json({...r, files: filesBaru});
    }
    return res.json(r);
  }
  let r = await tanyaGemini(`Perbaiki kode ${req.body.mode} ini sampai bisa berjalan, berikan kode dalam \`\`\` dan penjelasan singkat Bahasa Indonesia:\n\n${req.body.code}`, req.body.model);
  res.json(r);
});

app.post('/buat', async (req,res)=>{
  // === DISKUSI ===
  if(req.body.modeDiskusi){
    let historyDiskusi = buatHistoryDiskusi(req.body.history, req.body.code, req.body.file, req.body.permintaan, req.body.files);
    let r = await tanyaGemini("", req.body.model, historyDiskusi);
    return res.json(r);
  }

  // === 5 FILE ===
  if(req.body.proyek === '5' || req.body.files){
    // Kalau ada history, tambahkan ke prompt
    let prompt = buatPrompt5File(req.body.permintaan, req.body.files);
    if(req.body.history && req.body.history.length){
      let h = buatHistoryDiskusi(req.body.history, req.body.code, req.body.file, prompt, req.body.files);
      let r = await tanyaGemini("", req.body.model, h);
      if(r.hasil){
        let filesBaru = pecahJadi5File(r.hasil);
        if(filesBaru) return res.json({...r, files: filesBaru});
      }
      return res.json(r);
    }
    let r = await tanyaGemini(prompt, req.body.model);
    if(r.hasil){
      let filesBaru = pecahJadi5File(r.hasil);
      if(filesBaru) return res.json({...r, files: filesBaru});
    }
    return res.json(r);
  }

  // === 1 FILE - ROBOT / PYTHON ===
  if(req.body.history && Array.isArray(req.body.history) && req.body.history.length > 0){
    let h = buatHistoryDiskusi(req.body.history, req.body.code, req.body.file, req.body.permintaan, null);
    h.push({role:"user", text: buatPrompt1File(req.body.permintaan, req.body.file, req.body.code)});
    let r = await tanyaGemini("", req.body.model, h);
    return res.json(r);
  }
  let promptDasar = buatPrompt1File(req.body.permintaan, req.body.file, req.body.code);
  let r = await tanyaGemini(promptDasar, req.body.model);
  res.json(r);
});

app.post('/jelaskan', async (req,res)=>{
  let teksFiles = req.body.files ? Object.keys(req.body.files).map(k=>`=== ${k} ===\n${String(req.body.files[k]||"").slice(0,1500)}`).join("\n\n") : req.body.code;
  let r = await tanyaGemini(`Kamu guru baik hati. Jelaskan kode ini dengan Bahasa Indonesia sangat sederhana, seperti ke anak umur 10 tahun. Jelaskan per file kalau ada 5 file: apa fungsi index.html, style.css, script.js, data.json, README.md. Pakai contoh mainan, makanan, uang jajan. Jangan berikan kode baru, hanya jelaskan. Kode-nya:\n\n${teksFiles}`, req.body.model);
  res.json(r);
});

app.post('/simpan', (req,res)=>{
  let id = Math.random().toString(36).slice(2,8);
  SIMPANAN[id] = { code: req.body.code, bahasa: req.body.bahasa, files: req.body.files || null, proyek: req.body.proyek || '1', waktu: new Date().toISOString() };
  res.json({id: id});
});

app.get('/lihat/:id', (req,res)=>{
  let data = SIMPANAN[req.params.id];
  if(!data) return res.json({error:'Link tidak ketemu. Mungkin Render baru restart. Tekan Bagikan lagi.'});
  res.json(data);
});

app.post('/jalankan', (req,res)=>{
  let {code, bahasa} = req.body;
  if(!code || !code.trim()) return res.json({hasil:'Code masih kosong.', indo:''});
  let cmd = '';
  let fileTmp = '/tmp/kamu_' + Date.now() + '_' + Math.random().toString(36).slice(2,6);
  if(bahasa==='cpp'){ fs.writeFileSync(fileTmp+'.cpp', code); cmd = `g++ ${fileTmp}.cpp -o ${fileTmp} && ${fileTmp}`; }
  else if(bahasa==='java'){ fs.writeFileSync('/tmp/Main.java', code); cmd = 'javac /tmp/Main.java && java -cp /tmp Main'; }
  else if(bahasa==='php'){ fs.writeFileSync(fileTmp+'.php', code); cmd = `php ${fileTmp}.php`; }
  else if(bahasa==='sql'){ fs.writeFileSync(fileTmp+'.sql', code); cmd = `cat ${fileTmp}.sql && echo "\n--- Salin ke phpMyAdmin / Supabase ---"`; }
  else { return res.json({error:'Bahasa '+bahasa+' tidak dikenal.', indo:''}); }
  exec(cmd, {timeout:10000, maxBuffer: 1024*1024}, (err,stdout,stderr)=>{
    try{ if(fs.existsSync(fileTmp+'.cpp')) fs.unlinkSync(fileTmp+'.cpp'); if(fs.existsSync(fileTmp)) fs.unlinkSync(fileTmp); if(fs.existsSync(fileTmp+'.php')) fs.unlinkSync(fileTmp+'.php'); }catch(e){}
    if(err){ let pesanError = stderr || err.message || "Terjadi error"; return res.json({hasil: 'Error '+bahasa+':\n'+pesanError, indo: terjemahkanError(pesanError), error: pesanError}); }
    res.json({hasil: stdout || 'Berjalan. Tetapi tidak ada hasil.', indo: ''});
  });
});

const PORT = process.env.PORT || 10000;
app.listen(PORT, ()=>console.log('Berjalan '+PORT));
