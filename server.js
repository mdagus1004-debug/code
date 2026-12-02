// Backend Koding Kamu - Sudah Diperbaiki - 12 Titik Temu
// Bahasa Indonesia + HEMAT / CEPAT / PINTAR + Fallback Antar Grup + Bagikan Link + Jelaskan + Error Indonesia
const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');
const fs = require('fs');
const app = express();
app.use(cors());
app.use(express.json({limit: '10mb'}));

const GEMINI_KEY = process.env.GEMINI_API_KEY;

// === PILIHAN MODEL 3 TOMBOL - TANPA ICON ===
const GRUP_MODEL = {
  hemat: ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-2.5-flash-lite"],
  cepat: ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-3-flash"],
  pintar: ["gemini-4-hydrogen", "gemini-3.8-flash", "gemini-3.6-flash"]
};

// === PERBAIKAN (c) : URUTAN FALLBACK ANTAR GRUP ===
const URUTAN_FALLBACK = {
  pintar: ["pintar", "cepat", "hemat"],
  cepat: ["cepat", "hemat", "pintar"],
  hemat: ["hemat", "cepat", "pintar"]
};

// === SIMPANAN UNTUK BAGIKAN LINK ===
let SIMPANAN = {};

// === 11. KAMUS ERROR BAHASA INDONESIA - DARI SERVER ===
function terjemahkanError(teks){
  let e = (teks||"").toLowerCase();
  if(e.includes("syntaxerror") || e.includes("invalid syntax") || e.includes("syntax error")) return "Ada yang salah ketik. Coba cek titik dua (:), kurung, atau koma. Mungkin ada yang kurang atau salah tempat.";
  if(e.includes("nameerror") || e.includes("is not defined") || e.includes("not defined")) return "Ada nama yang kamu pakai tapi belum dibuat. Buat dulu variabelnya baru dipakai. Cek juga huruf besar kecilnya harus sama.";
  if(e.includes("indentationerror")) return "Spasi di depan baris tidak rapi. Di Python, spasi di depan itu penting. Samakan spasinya.";
  if(e.includes("zerodivision") || e.includes("division by zero")) return "Tidak bisa bagi dengan nol. Coba cek angka pembaginya.";
  if(e.includes("typeerror") || e.includes("cannot convert")) return "Tipe datanya tidak cocok. Misal angka ditambah teks. Coba cek tipe datanya.";
  if(e.includes("indexerror") || e.includes("index out of")) return "Kamu mengambil data di luar jumlah yang ada. Misal list ada 3, kamu minta yang ke-10.";
  if(e.includes("keyerror")) return "Kunci yang kamu cari tidak ada di data.";
  if(e.includes("valueerror")) return "Nilainya tidak sesuai. Coba cek isi variabelnya.";
  if(e.includes("referenceerror")) return "Ada nama yang belum dibuat. Coba cek ejaan namanya, huruf besar kecilnya harus sama.";
  if(e.includes("unexpected token") || e.includes("expected")) return "Ada simbol yang salah tempat. Coba cek kurung kurawal { } dan titik koma ;";
  if(e.includes("cannot read") || e.includes("cannot find")) return "Kamu mencoba membaca sesuatu yang belum ada. Coba cek dulu apakah datanya sudah ada.";
  if(e.includes("filenotfound") || e.includes("no such file")) return "File tidak ketemu. Coba cek nama file dan huruf besar kecilnya.";
  if(e.includes("modulenotfound") || e.includes("cannot find module")) return "Modul belum ada. Coba cek nama modulnya, mungkin salah ketik.";
  if(e.includes("timeout") || e.includes("timed out")) return "Code berjalan terlalu lama, lebih dari 10 detik. Mungkin ada perulangan yang tidak berhenti. Coba cek loop kamu.";
  if(e.includes("segmentation") || e.includes("segfault")) return "Program berhenti tiba-tiba. Mungkin ada memori yang salah dipakai. Coba cek array dan pointer kamu.";
  return "";
}

async function tanyaGemini(prompt, kategori){
  let grupAwal = GRUP_MODEL[kategori] ? kategori : "hemat";
  let urutanGrup = URUTAN_FALLBACK[grupAwal];
  let sudahDicoba = new Set();
  for(let namaGrup of urutanGrup){
    for(let model of GRUP_MODEL[namaGrup]){
      if(sudahDicoba.has(model)) continue;
      sudahDicoba.add(model);
      try{
        let res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_KEY}`,{
          method:'POST', headers:{'Content-Type':'application/json'},
          body: JSON.stringify({contents:[{parts:[{text:prompt}]}]})
        });
        let data = await res.json();
        if(data.error) continue;
        let hasil = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if(hasil) return {hasil, model, grupDipakai: namaGrup};
      }catch(e){ continue; }
    }
  }
  return {error:'Semua 7 model sudah habis limit! Tunggu sampai jam 4 sore besok!'};
}

app.get('/', (req,res)=>res.send('Hidup! Backend Bahasa Indonesia + Bagikan Link + Jelaskan Bahasa Manusia sudah berjalan!'));

app.post('/betulkan', async (req,res)=>{
  let r = await tanyaGemini(`Perbaiki kode ${req.body.mode} ini sampai bisa berjalan, berikan kode dalam \`\`\` dan penjelasan singkat dalam Bahasa Indonesia. Jelaskan apa yang salah dengan bahasa yang gampang dimengerti:\n\n${req.body.code}`, req.body.model);
  res.json(r);
});

app.post('/buat', async (req,res)=>{
  let r = await tanyaGemini(`Buatkan kode ${req.body.file} untuk: ${req.body.permintaan}. Berikan kode lengkap dalam \`\`\` dan penjelasan singkat dalam Bahasa Indonesia.`, req.body.model);
  res.json(r);
});

// === JELASKAN DENGAN BAHASA MANUSIA ===
app.post('/jelaskan', async (req,res)=>{
  let r = await tanyaGemini(`Kamu adalah guru yang baik hati. Jelaskan kode ${req.body.bahasa} ini dengan bahasa manusia, bahasa Indonesia yang sangat sederhana, seperti menjelaskan ke anak umur 10 tahun. Jangan pakai bahasa komputer yang susah. Jelaskan baris per baris, apa fungsinya, pakai contoh kotak, mainan, makanan, uang jajan. Kalau ada error, jelaskan kenapa error itu terjadi dengan bahasa manusia dan bagaimana cara memperbaikinya. Jangan berikan kode baru, hanya jelaskan. Kode-nya:\n\n${req.body.code}`, req.body.model);
  res.json(r);
});

// === BAGIKAN LINK ===
app.post('/simpan', (req,res)=>{
  let id = Math.random().toString(36).slice(2,8);
  SIMPANAN[id] = { code: req.body.code, bahasa: req.body.bahasa, waktu: new Date().toISOString() };
  res.json({id: id});
});

app.get('/lihat/:id', (req,res)=>{
  let data = SIMPANAN[req.params.id];
  if(!data) return res.json({error:'Link tidak ketemu! Mungkin Render baru restart! Tekan BAGIKAN lagi untuk buat link baru!'});
  res.json(data);
});

// === JALANKAN C++, JAVA, PHP, SQL - SUDAH DIPERBAIKI ===
app.post('/jalankan', (req,res)=>{
  let {code, bahasa} = req.body;
  if(!code || !code.trim()) return res.json({hasil:'Code masih kosong. Tulis dulu code nya.', indo:''});

  let cmd = '';
  let fileTmp = '/tmp/kamu_' + Date.now() + '_' + Math.random().toString(36).slice(2,6);

  if(bahasa==='cpp'){ fs.writeFileSync(fileTmp+'.cpp', code); cmd = `g++ ${fileTmp}.cpp -o ${fileTmp} && ${fileTmp}`; }
  else if(bahasa==='java'){ 
    // Java harus nama file Main.java
    fs.writeFileSync('/tmp/Main.java', code); 
    cmd = 'javac /tmp/Main.java && java -cp /tmp Main'; 
  }
  else if(bahasa==='php'){ fs.writeFileSync(fileTmp+'.php', code); cmd = `php ${fileTmp}.php`; }
  else if(bahasa==='sql'){ 
    fs.writeFileSync(fileTmp+'.sql', code); 
    cmd = `cat ${fileTmp}.sql && echo "\n--- SQL ini untuk Database kamu! Salin ini, tempel di phpMyAdmin / Supabase! ---"`; 
  }
  else { return res.json({error:'Bahasa '+bahasa+' tidak dikenal!', indo:''}); }

  exec(cmd, {timeout:10000, maxBuffer: 1024*1024}, (err,stdout,stderr)=>{
    // Bersihkan file sementara
    try{ if(fs.existsSync(fileTmp+'.cpp')) fs.unlinkSync(fileTmp+'.cpp'); if(fs.existsSync(fileTmp)) fs.unlinkSync(fileTmp); if(fs.existsSync(fileTmp+'.php')) fs.unlinkSync(fileTmp+'.php'); }catch(e){}

    if(err){
      let pesanError = stderr || err.message || "Terjadi error";
      let indo = terjemahkanError(pesanError);
      // Kirim 2 hal: hasil asli + penjelasan Indonesia
      return res.json({hasil: '❌ Error '+bahasa+':\n'+pesanError, indo: indo, error: pesanError});
    }
    res.json({hasil: stdout || 'Berjalan! Tetapi tidak ada hasil!', indo: ''});
  });
});

const PORT = process.env.PORT || 10000;
app.listen(PORT, ()=>console.log('Berjalan '+PORT));
