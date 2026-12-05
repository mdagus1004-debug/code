// TEST.JS v10 - Ngikutin server.js abang
function jalankanTes() {
  // ... TES LOKAL abang yang lama, biarin aja, jangan diubah ...
  return tesSemuaLokal();
}
function tesSemuaLokal() { return jalankanTes(); }

async function tesSemua() {
  let hasil = [];
  let gagal = 0;
  let renderInput = document.getElementById("renderUrl");
  let base = renderInput ? renderInput.value.trim() : "https://code-5kb0.onrender.com";
  base = base.replace(/\/$/, "");

  let outEl = document.getElementById("output");
  if (outEl) outEl.textContent = "⏳ Lagi tes server...\nRender: " + base + "\nTunggu 30-50 detik kalau Render baru bangun.";
  if (typeof tampilLayar === "function") tampilLayar('hasil');

  // 1. Render hidup?
  try {
    let r = await fetch(base + "/health");
    let t = await r.text();
    if (r.ok) { hasil.push("1. Render /health: HIDUP ✅ " + t.slice(0,100)); }
    else { hasil.push("1. Render /health: GAGAL ❌ " + r.status); gagal++; }
  } catch(e) { hasil.push("1. Render /health: TIDAK NYAMBUNG ❌ " + e.message); gagal++; }

  // 2. 13 Mesin - PAKAI JALUR ASLI ABANG: /api/analyze
  try {
    let r2 = await fetch(base + "/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fileAktif: "test.js", code: "console.log('tes');" })
    });
    let t2 = await r2.text();
    if (r2.ok && t2.includes("ok")) {
      hasil.push("2. 13 Mesin /api/analyze: JALAN ✅");
      hasil.push("   Balasan: " + t2.slice(0,200));
    } else {
      hasil.push("2. 13 Mesin /api/analyze: GAGAL ❌ " + r2.status + " " + t2.slice(0,200));
      gagal++;
    }
  } catch(e) { hasil.push("2. 13 Mesin: ERROR ❌ " + e.message); gagal++; }

  // 3. AI Chat - PAKAI JALUR ASLI ABANG: /buat
  try {
    let r3 = await fetch(base + "/buat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ permintaan: "jawab dengan kata: ok", files: {}, model: "cepat" })
    });
    let t3 = await r3.text();
    if (r3.ok) { hasil.push("3. AI Chat /buat: JALAN ✅"); }
    else { hasil.push("3. AI Chat /buat: GAGAL ❌ " + r3.status + " " + t3.slice(0,200)); gagal++; }
  } catch(e) { hasil.push("3. AI Chat: ERROR ❌ " + e.message); gagal++; }

  let teks = gagal === 0
    ? "✅ TES SERVER LULUS - Render + UppCoder AKTIF\n\n" + hasil.join("\n")
    : "❌ TES SERVER GAGAL - " + gagal + " gagal\n\n" + hasil.join("\n");
  if (outEl) outEl.textContent = teks;
  let status = document.getElementById("statusSyntax");
  if (status) { status.textContent = teks.split("\n")[0]; status.className = gagal===0?"ok":"err"; }
  alert(teks);
  return teks;
}
