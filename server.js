// Backend Coding Bos - 4 MODEL JE! 3.5, 3.6, 3.8, 4
const express = require('express');
const cors = require('cors');
const app = express();
app.use(cors());
app.use(express.json());

const GEMINI_KEY = process.env.GEMINI_API_KEY;

// 4 MODEL BOS JE! Tak ada yang lain!
const MODELS = [
  "gemini-3.5-flash-lite", // 500 kali - UTAMA!
  "gemini-3.8-flash",      // 20 kali - BACKUP 1!
  "gemini-3.6-flash",      // 20 kali - BACKUP 2!
  "gemini-4-hydrogen"      // 20 kali - PALING PINTAR!
];

app.get('/', (req,res)=>{ res.send('Hidup Bos! Backend Gemini 4 model dah jalan!'); });

app.post('/betulkan', async (req,res)=>{
  const { code, mode } = req.body;
  const prompt = `Kamu adalah programmer yang hebat. Betulkan code ${mode} ini sampai boleh jalan, bagi code yang dah betul dalam \`\`\` dan penjelasan pendek dalam Bahasa Indonesia:\n\n${code}`;

  for(let model of MODELS){
    try{
      console.log('Cuba model: ' + model);
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      });
      const data = await response.json();

      if(data.error){
        console.log(model + ' habis: ' + data.error.message);
        continue;
      }

      const hasil = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if(hasil){
        console.log('Berjaya pakai: ' + model);
        return res.json({ hasil: hasil, model: model });
      }
    }catch(e){
      console.log(model + ' gagal: ' + e.message);
      continue;
    }
  }

  res.json({ error: 'Semua 4 model Gemini dah habis limit hari ni Bos! Tunggu sampai 4 petang esok!' });
});

const PORT = process.env.PORT || 10000;
app.listen(PORT, ()=>{ console.log('Jalan kat port '+PORT); });
