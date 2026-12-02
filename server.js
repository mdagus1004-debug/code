// Backend Koding Kamu - Diskusi 5 Chat + Tenang
// Bahasa Indonesia + Hemat / Cepat / Pintar + Fallback Antar Grup + Bagikan Link + Jelaskan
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
  if(e.includes("syntaxerror") || e.includes("invalid syntax") || e.includes("syntax error")) return "Ada yang salah ketik. Cek titik dua (:), kurung, atau koma.";
  if(e.includes("nameerror") || e.includes("is not defined") || e.includes("not defined")) return "Ada nama yang dipakai tapi belum dibuat. Buat dulu variabelnya. Cek huruf besar kecilnya.";
  if(e.includes("indentationerror")) return "Spasi di depan baris tidak rapi. Di Python, spasi di depan itu penting.";
  if(e.includes("zerodivision") || e.includes("division by zero")) return "Tidak bisa bagi dengan nol.";
  if(e.includes("typeerror") || e.includes("cannot convert")) return "Tipe datanya tidak cocok. Misal angka ditambah teks.";
  if(e.includes("indexerror") || e.includes("index out of")) return "Kamu mengambil data di luar jumlah yang ada.";
  if(e.includes("keyerror")) return "Kunci yang kamu cari tidak ada.";
  if(e.includes("valueerror")) return "Nilainya tidak sesuai.";
  if(e.includes("referenceerror")) return "Ada nama yang belum dibuat. Cek ejaannya.";
  if(e.includes("unexpected token") || e.includes("expected")) return "Ada simbol yang salah tempat. Cek kurung dan titik koma.";
  if(e.includes("cannot read") || e.includes("cannot find")) return "Kamu membaca sesuatu yang belum ada.";
  if(e.includes("filenotfound") || e.includes("no such file")) return "File tidak ketemu. Cek nama file.";
  if(e.includes("modulenotfound") || e.includes("cannot find module")) return "Modul belum ada. Cek nama modulnya.";
  if(e.includes("timeout") || e.includes("timed out")) return "Code berjalan terlalu lama, lebih dari 10 detik. Mungkin ada loop yang tidak berhenti.";
  if(e.includes("segmentation") || e.includes("segfault")) return "Program berhenti tiba-tiba. Cek array dan pointer.";
  return "";
}

// === BARU: Bisa kirim history + prompt biasa ===
// contents = array Gemini: [{role:"user", parts:[{text:"..."}]}, {role:"model", parts:[{text:"..."}]}]
async function tanyaGemini(prompt, kategori, history = null){
  let grupAwal = GRUP_MODEL[kategori] ? kategori : "hemat";
  let urutanGrup = URUTAN_FALLBACK[grupAwal];
  let sudahDicoba = new Set();

  // Bangun contents: kalau ada history, pakai history. Kalau tidak, pakai prompt saja.
  let contents;
  if(history && Array.isArray(history) && history.length > 0){
    // History dari frontend sudah dalam format {role, text}
    // Ambil 5 terakhir saja, biar hemat jatah
    let h = history.slice(-5).map(x => ({
      role: x.role === 'model' ? 'model' : 'user',
      parts: [{text: String(x.text || "").slice(0, 2000)}]
    }));
    // Pastikan history tidak diakhiri model, dan prompt terakhir sudah ada di history
    // Kalau prompt belum ada di history, tambahkan
    contents = h;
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

function buatHistoryDiskusi(history, code, file, pertanyaanBaru){
  // Ubah history frontend jadi format Gemini + tambahkan konteks code
  let h = [];
  if(history && Array.isArray(history)){
    h = history.slice(-5).map(x => ({
      role: x.role === 'model' ? 'model' : 'user',
      text: String(x.text || "").slice(0, 1500)
    }));
  }
  // Tambahkan konteks di awal sebagai pesan user pertama, biar Gemini ingat code
  let konteks = `Kamu sedang membantu diskusi code. Bahasa yang dipakai sekarang: ${file}. Code terakhir di editor:\n\n${String(code || "").slice(0, 3000)}\n\nJawab dengan Bahasa Indonesia sederhana. Jangan buat code baru kecuali diminta. Kalau ditanya tentang code, jelaskan dari code di atas.`;
  // Kalau history kosong, konteks jadi pesan pertama
  // Kalau history ada, sisipkan konteks di depan
  let contents = [{role:"user", text: konteks}];
  // Masukkan history lama, tapi buang duplikat pertanyaan baru kalau sudah ada
  for(let item of h){
    // Lewati kalau isinya sama persis dengan pertanyaan baru dan sudah di akhir
    contents.push(item);
  }
  // Pastikan pertanyaan baru ada di akhir
  let terakhir = contents[contents.length-1];
  if(!terakhir || terakhir.text !== pertanyaanBaru){
    contents.push({role:"user", text: String(pertanyaanBaru).slice(0,2000)});
  }
  return contents;
}

app.get('/', (req,res)=>res.send('Hidup. Backend Koding Kamu berjalan.'));

app.post('/betulkan', async (req,res)=>{
  let r = await tanyaGemini(`Perbaiki kode ${req.body.mode} ini sampai bisa berjalan, berikan kode dalam \`\`\` dan penjelasan singkat dalam Bahasa Indonesia. Jelaskan apa yang salah dengan bahasa yang gampang dimengerti:\n\n${req.body.code}`, req.body.model);
  res.json(r);
});

app.post('/buat', async (req,res)=>{
  // === MODE DISKUSI: dari kotak Diskusi ===
  if(req.body.modeDiskusi){
    let historyDiskusi = buatHistoryDiskusi(req.body.history, req.body.code, req.body.file, req.body.permintaan);
    let r = await tanyaGemini("", req.body.model, historyDiskusi);
    return res.json(r);
  }

  // === MODE BIASA: dari tombol Buatkan + ada history + code ===
  // Kalau ada history, pakai history biar nyambung
  if(req.body.history && Array.isArray(req.body.history) && req.body.history.length > 0){
    let h = buatHistoryDiskusi(req.body.history, req.body.code, req.body.file, req.body.permintaan);
    // Tambahkan instruksi buat code di akhir
    h.push({role:"user", text:`Buatkan kode ${req.body.file} untuk permintaan di atas. Berikan kode lengkap dalam \`\`\` dan penjelasan singkat dalam Bahasa Indonesia.`});
    let r = await tanyaGemini("", req.body.model, h);
    return res.json(r);
  }

  let promptDasar = `Buatkan kode ${req.body.file} untuk: ${req.body.permintaan}. Berikan kode lengkap dalam \`\`\` dan penjelasan singkat dalam Bahasa Indonesia.`;
  if(req.body.code){
    promptDasar += `\n\nCode terakhir di editor (kalau berkaitan, lanjutkan dari code ini):\n\n${String(req.body.code).slice(0,3000)}`;
  }
  let r = await tanyaGemini(promptDasar, req.body.model);
  res.json(r);
});

app.post('/jelaskan', async (req,res)=>{
  let r = await tanyaGemini(`Kamu adalah guru yang baik hati. Jelaskan kode ${req.body.bahasa} ini dengan bahasa manusia, bahasa Indonesia yang sangat sederhana, seperti menjelaskan ke anak umur 10 tahun. Jangan pakai bahasa komputer yang susah. Jelaskan baris per baris, apa fungsinya, pakai contoh kotak, mainan, makanan, uang jajan. Kalau ada error, jelaskan kenapa error itu terjadi dan bagaimana cara memperbaikinya. Jangan berikan kode baru, hanya jelaskan. Kode-nya:\n\n${req.body.code}`, req.body.model);
  res.json(r);
});

app.post('/simpan', (req,res)=>{
  let id = Math.random().toString(36).slice(2,8);
  SIMPANAN[id] = { code: req.body.code, bahasa: req.body.bahasa, waktu: new Date().toISOString() };
  res.json({id: id});
});

app.get('/lihat/:id', (req,res)=>{
  let data = SIMPANAN[req.params.id];
  if(!data) return res.json({error:'Link tidak ketemu. Mungkin Render baru restart. Tekan Bagikan lagi untuk buat link baru.'});
  res.json(data);
});

app.post('/jalankan', (req,res)=>{
  let {code, bahasa} = req.body;
  if(!code || !code.trim()) return res.json({hasil:'Code masih kosong. Tulis dulu.', indo:''});
  let cmd = '';
  let fileTmp = '/tmp/kamu_' + Date.now() + '_' + Math.random().toString(36).slice(2,6);
  if(bahasa==='cpp'){ fs.writeFileSync(fileTmp+'.cpp', code); cmd = `g++ ${fileTmp}.cpp -o ${fileTmp} && ${fileTmp}`; }
  else if(bahasa==='java'){
    fs.writeFileSync('/tmp/Main.java', code);
    cmd = 'javac /tmp/Main.java && java -cp /tmp Main';
  }
  else if(bahasa==='php'){ fs.writeFileSync(fileTmp+'.php', code); cmd = `php ${fileTmp}.php`; }
  else if(bahasa==='sql'){
    fs.writeFileSync(fileTmp+'.sql', code);
    cmd = `cat ${fileTmp}.sql && echo "\n--- SQL ini untuk Database kamu. Salin, tempel di phpMyAdmin / Supabase. ---"`;
  }
  else { return res.json({error:'Bahasa '+bahasa+' tidak dikenal.', indo:''}); }
  exec(cmd, {timeout:10000, maxBuffer: 1024*1024}, (err,stdout,stderr)=>{
    try{ if(fs.existsSync(fileTmp+'.cpp')) fs.unlinkSync(fileTmp+'.cpp'); if(fs.existsSync(fileTmp)) fs.unlinkSync(fileTmp); if(fs.existsSync(fileTmp+'.php')) fs.unlinkSync(fileTmp+'.php'); }catch(e){}
    if(err){
      let pesanError = stderr || err.message || "Terjadi error";
      let indo = terjemahkanError(pesanError);
      return res.json({hasil: 'Error '+bahasa+':\n'+pesanError, indo: indo, error: pesanError});
    }
    res.json({hasil: stdout || 'Berjalan. Tetapi tidak ada hasil.', indo: ''});
  });
});

const PORT = process.env.PORT || 10000;
app.listen(PORT, ()=>console.log('Berjalan '+PORT));
