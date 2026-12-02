// Backend Coding Bos - SEMUA BAHASA! Gemini 3.5, 3.6, 3.8, 4
const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');
const fs = require('fs');
const app = express();
app.use(cors());
app.use(express.json());

const GEMINI_KEY = process.env.GEMINI_API_KEY;
const MODELS = ["gemini-3.5-flash-lite","gemini-3.8-flash","gemini-3.6-flash","gemini-4-hydrogen"];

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
  return {error:'Semua 4 model habis limit! Tunggu sampai 4 petang esok!'};
}

app.get('/', (req,res)=>res.send('Hidup Bos! Backend SEMUA BAHASA dah jalan!'));

app.post('/betulkan', async (req,res)=>{
  let r = await tanyaGemini(`Betulkan code ${req.body.mode} ini sampai boleh jalan, bagi code dalam \`\`\` dan penjelasan pendek Bahasa Indonesia:\n\n${req.body.code}`);
  res.json(r);
});
app.post('/buat', async (req,res)=>{
  let r = await tanyaGemini(`Buatkan code ${req.body.file} untuk: ${req.body.permintaan}. Bagi code lengkap dalam \`\`\` dan penjelasan pendek Bahasa Indonesia.`);
  res.json(r);
});

// NI YANG JALANKAN C++ / JAVA / PHP / SQL KAT RENDER!
app.post('/jalankan', (req,res)=>{
  let {code, bahasa} = req.body;
  let cmd = '';
  if(bahasa==='cpp'){ fs.writeFileSync('/tmp/bos.cpp', code); cmd = 'g++ /tmp/bos.cpp -o /tmp/bos && /tmp/bos'; }
  else if(bahasa==='java'){ fs.writeFileSync('/tmp/Main.java', code); cmd = 'javac /tmp/Main.java && java -cp /tmp Main'; }
  else if(bahasa==='php'){ fs.writeFileSync('/tmp/bos.php', code); cmd = 'php /tmp/bos.php'; }
  else if(bahasa==='sql'){ fs.writeFileSync('/tmp/bos.sql', code); cmd = 'cat /tmp/bos.sql && echo "\n--- SQL ni untuk Database Bos! Copy ni, paste kat phpMyAdmin / Supabase! ---"'; }
  else { return res.json({error:'Bahasa '+bahasa+' tak kenal!'}); }

  exec(cmd, {timeout:8000}, (err,stdout,stderr)=>{
    if(err) return res.json({hasil: '❌ Error '+bahasa+':\n'+(stderr||err.message)});
    res.json({hasil: stdout || 'Jalan! Tapi tak ada output! Cek ada print / echo ke tak!'});
  });
});

const PORT = process.env.PORT || 10000;
app.listen(PORT, ()=>console.log('Jalan '+PORT));
