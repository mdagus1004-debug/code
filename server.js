// Backend Coding Bos - Gemini 4 Hydrogen - FREE!
const express = require('express');
const cors = require('cors');
const app = express();
app.use(cors());
app.use(express.json());

const GEMINI_KEY = process.env.GEMINI_API_KEY; // Bos letak kat Render -> Environment -> GEMINI_API_KEY
const MODEL = "gemini-4-hydrogen"; // Yang FREE, yang paling baru!

app.get('/', (req,res)=>{ res.send('Hidup Bos! Backend Gemini dah jalan!'); });

app.post('/betulkan', async (req,res)=>{
  const { code, mode } = req.body;
  try{
    const prompt = `Kamu adalah programmer yang hebat. Betulkan code ${mode} ini sampai boleh jalan, jangan bagi penerangan panjang, bagi code yang dah betul dalam \`\`\` dan penjelasan pendek dalam Bahasa Indonesia:\n\n${code}`;
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${GEMINI_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
    });
    const data = await response.json();
    const hasil = data.candidates?.[0]?.content?.parts?.[0]?.text || "Maaf Bos, Gemini tak dapat jawab.";
    res.json({ hasil: hasil, model: MODEL });
  }catch(e){
    res.json({ error: e.message });
  }
});

const PORT = process.env.PORT || 10000;
app.listen(PORT, ()=>{ console.log('Jalan kat port '+PORT); });
