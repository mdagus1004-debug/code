// Backend Koding Kamu - Bahasa Indonesia - Gemini 3.5, 3.6, 3.8, 4 + Bagikan Link + Jelaskan Bahasa Manusia
const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');
const fs = require('fs');
const app = express();
app.use(cors());
app.use(express.json({limit: '10mb'}));

const GEMINI_KEY = process.env.GEMINI_API_KEY;
const MODELS = ["gemini-3.5-flash-lite","gemini-3.8-flash","gemini-3.6-flash","gemini-4-hydrogen"];

// === SIMPANAN UNTUK BAGIKAN LINK ===
let SIMPANAN = {};

async function tanyaGemini(prompt){
  for(let model of MODELS){
    try{
      let res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_KEY}`,{
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({contents:[{parts:[{text:prompt}]}]})
      });
      let data = await res.json();
      if(data.error) continue;
      let hasil = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if(hasil) return {hasil, model};
    }catch(e){ continue; }
  }
  return {error:'Semua 4 model sudah habis limit! Tunggu sampai jam 4 sore besok!'};
}

app.get('/', (req,res)=>res.send('Hidup! Backend Bahasa Indonesia + Bagikan Link + Jelaskan Bahasa Manusia sudah berjalan!'));

app.post('/betulkan', async (req,res)=>{
  let r = await tanyaGemini(`Perbaiki kode ${req.body.mode} ini sampai bisa berjalan, berikan kode dalam \`\`\` dan penjelasan singkat dalam Bahasa Indonesia:\n\n${req.body.code}`);
  res.json(r);
});

app.post('/buat', async (req,res)=>{
  let r = await tanyaGemini(`Buatkan kode ${req.body.file} untuk: ${req.body.permintaan}. Berikan kode lengkap dalam \`\`\` dan penjelasan singkat dalam Bahasa Indonesia.`);
  res.json(r);
});

// === JELASKAN DENGAN BAHASA MANUSIA - BARU ===
app.post('/jelaskan', async (req,res)=>{
  let r = await tanyaGemini(`Kamu adalah guru yang baik hati. Jelaskan kode ${req.body.bahasa} ini dengan bahasa manusia, bahasa Indonesia yang sangat sederhana, seperti menjelaskan ke anak umur 10 tahun. Jangan pakai bahasa komputer yang susah. Jelaskan baris per baris, apa fungsinya, pakai contoh kotak, mainan, makanan, uang jajan. Kalau ada error, jelaskan kenapa error itu terjadi dengan bahasa manusia dan bagaimana cara memperbaikinya. Jangan berikan kode baru, hanya jelaskan. Kode-nya:\n\n${req.body.code}`);
  res.json(r);
});

// === BAGIKAN LINK ===
app.post('/simpan', (req,res)=>{
  let id = Math.random().toString(36).slice(2,8); // contoh: a1b2c3
  SIMPANAN[id] = { code: req.body.code, bahasa: req.body.bahasa, waktu: new Date().toISOString() };
  res.json({id: id});
});

app.get('/lihat/:id', (req,res)=>{
  let data = SIMPANAN[req.params.id];
  if(!data) return res.json({error:'Link tidak ketemu! Mungkin Render baru restart! Tekan BAGIKAN lagi untuk buat link baru!'});
  res.json(data);
});

// === JALANKAN C++, JAVA, PHP, SQL ===
app.post('/jalankan', (req,res)=>{
  let {code, bahasa} = req.body;
  let cmd = '';
  if(bahasa==='cpp'){ fs.writeFileSync('/tmp/kamu.cpp', code); cmd = 'g++ /tmp/kamu.cpp -o /tmp/kamu && /tmp/kamu'; }
  else if(bahasa==='java'){ fs.writeFileSync('/tmp/Main.java', code); cmd = 'javac /tmp/Main.java && java -cp /tmp Main'; }
  else if(bahasa==='php'){ fs.writeFileSync('/tmp/kamu.php', code); cmd = 'php /tmp/kamu.php'; }
  else if(bahasa==='sql'){ fs.writeFileSync('/tmp/kamu.sql', code); cmd = 'cat /tmp/kamu.sql && echo "\n--- SQL ini untuk Database kamu! Salin ini, tempel di phpMyAdmin / Supabase! ---"'; }
  else { return res.json({error:'Bahasa '+bahasa+' tidak dikenal!'}); }
  exec(cmd, {timeout:8000}, (err,stdout,stderr)=>{
    if(err) return res.json({hasil: '❌ Error '+bahasa+':\n'+(stderr||err.message)});
    res.json({hasil: stdout || 'Berjalan! Tetapi tidak ada hasil!'});
  });
});

const PORT = process.env.PORT || 10000;
app.listen(PORT, ()=>console.log('Berjalan '+PORT));
