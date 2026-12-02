const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json({ limit: '1mb' }));

// API KEY AMBIL DARI RENDER - JANGAN TULIS TERUS KAT SINI!
const DEEPSEEK_KEY = process.env.DEEPSEEK_API_KEY;

// Untuk check Render dah jalan ke belum
// Bos buka link Render Bos, kalau keluar ni, maksudnya hidup!
app.get('/', (req, res) => {
  res.json({
    status: "Hidup Bos! Backend Coding Bos dah jalan!",
    deepseek: DEEPSEEK_KEY ? "API Key Ada ✅" : "API Key TAK ADA! ❌ Bos lupa letak kat Environment Variables Render!",
    masa: new Date().toISOString()
  });
});

// Ni yang DeepSeek betulkan code Bos
app.post('/betulkan', async (req, res) => {
  try {
    const { code, error, mode } = req.body;

    if (!DEEPSEEK_KEY) {
      return res.json({ error: "API Key DeepSeek tak ada kat Render! Bos lupa letak kat Environment Variables! Pergi Render > Environment > Tambah DEEPSEEK_API_KEY" });
    }

    if (!code || !code.trim()) {
      return res.json({ error: "Code kosong Bos! Tulis code dulu baru tekan BETULKAN!" });
    }

    // Pilih prompt ikut mode - JavaScript ke HTML?
    let systemPrompt = "";
    let userPrompt = "";

    if (mode === 'html') {
      systemPrompt = `Kamu adalah senior web developer pakar HTML, CSS, JavaScript. Kamu bercakap Bahasa Indonesia yang santai dan mudah faham.

Tugas kamu: Betulkan code HTML / Web App user yang error.

PERATURAN WAJIB:
1. Wajib bagi code yang dah betul 100% dalam 1 code block sahaja, macam ni:
\`\`\`html
... code yang dah betul ...
\`\`\`
2. Code tu mesti lengkap, boleh copy paste terus dan jalan, jangan potong-potong, jangan tulis "// ... code lain kat sini"
3. Jangan ubah design user terlalu banyak, betulkan yang error je
4. Lepas code block tu, bagi penjelasan pendek je, 2-3 baris: Kenapa error, apa yang kamu betulkan.
5. Jangan bagi 2 code block, bagi 1 je!`;

      userPrompt = `Tolong betulkan code HTML / Web App saya ni.

Code saya:
${code}

Error / masalah dia:
${error || "Tak tahu error dia apa, tapi tak jalan"}

Tolong bagi code yang dah betul lengkap dalam 1 code block html.`;
    } else {
      systemPrompt = `Kamu adalah senior developer pakar JavaScript dan Appwrite. Kamu bercakap Bahasa Indonesia yang santai dan mudah faham.

Tugas kamu: Betulkan code JavaScript user yang error.

PERATURAN WAJIB:
1. Wajib bagi code yang dah betul 100% dalam 1 code block sahaja, macam ni:
\`\`\`javascript
... code yang dah betul ...
\`\`\`
2. Code tu mesti lengkap, boleh copy paste terus dan jalan, jangan potong-potong
3. Jangan ubah logik user terlalu banyak, betulkan yang error je
4. Lepas code block tu, bagi penjelasan pendek je, 2-3 baris: Kenapa error, apa yang kamu betulkan.
5. Jangan bagi 2 code block, bagi 1 je!`;

      userPrompt = `Tolong betulkan code JavaScript saya ni.

Code saya:
${code}

Error dia:
${error || "Tak tahu error dia apa, tapi tak jalan"}

Tolong bagi code yang dah betul lengkap dalam 1 code block javascript.`;
    }

    const response = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + DEEPSEEK_KEY
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        temperature: 0.2, // Rendah supaya DeepSeek tak mengarut, dia bagi yang betul je
        max_tokens: 4000
      })
    });

    const data = await response.json();

    if (data.error) {
      return res.json({ error: "DeepSeek Error: " + data.error.message + " | Check API Key Bos ada duit ke tak, atau dah habis?" });
    }

    if (!data.choices || !data.choices[0]) {
      return res.json({ error: "DeepSeek tak bagi jawapan. Cuba lagi Bos!" });
    }

    const hasil = data.choices[0].message.content;

    // Hantar balik ke web Bos
    res.json({
      hasil: hasil,
      mode: mode || 'js'
    });

  } catch (e) {
    console.error("Server Error:", e);
    res.json({ error: "Server Error: " + e.message });
  }
});

const PORT = process.env.PORT || 10000;
app.listen(PORT, () => {
  console.log("Server jalan kat port " + PORT);
  console.log("DeepSeek Key ada ke tak? " + (DEEPSEEK_KEY ? "ADA ✅" : "TAK ADA ❌"));
});
