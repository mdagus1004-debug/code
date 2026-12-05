// ================================
// TEST.JS - TES OTOMATIS ALA GITHUB
// TES LOKAL = cek fungsi di HP
// TES SERVER = cek Render + UppCoder beneran
// ================================

function jalankanTes() {
  let hasil = [];
  let gagal = 0;

  function cekNama(nama) {
    try {
      if (typeof window[nama] === "function") {
        hasil.push(nama + ": ADA ✅");
      } else {
        hasil.push(nama + ": TIDAK ADA ❌");
        gagal++;
      }
    } catch(e) {
      hasil.push(nama + " ERROR: " + e.message);
      gagal++;
    }
  }

  cekNama("rapikanKode");
  cekNama("cekSyntax");
  cekNama("cekSyntaxManual");
  cekNama("perbaikiSyntax");
  cekNama("betulkanOtomatis");
  cekNama("perbaikiKodeAI");
  cekNama("buatProyekBaru");
  cekNama("gantiProyek");
  cekNama("jalankan");
  cekNama("salinKode");
  cekNama("salinSemuaFile");
  cekNama("bagikan");
  cekNama("unduhBackup");
  cekNama("pulihkanBackup");
  cekNama("gantiMode");
  cekNama("tampilLayar");

  try {
    if (typeof cekSyntax === "function") {
      let c = cekSyntax();
      if (c && typeof c === "object") {
        hasil.push("cekSyntax jalan: YA ✅ aman=" + c.aman);
      } else {
        hasil.push("cekSyntax jalan: YA ✅");
      }
    }
  } catch(e) {
    hasil.push("cekSyntax jalan ERROR: " + e.message);
    gagal++;
  }

  try {
    let codeBos = document.getElementById("codeBos");
    if (codeBos) {
      hasil.push("codeBos ketemu: YA ✅ panjang=" + codeBos.value.length + " huruf");
    } else {
      hasil.push("codeBos ketemu: TIDAK ❌");
      gagal++;
    }
  } catch(e) {
    hasil.push("codeBos ERROR: " + e.message);
    gagal++;
  }

  try {
    let out = document.getElementById("output");
    if (out) {
      hasil.push("output ketemu: YA ✅");
    } else {
      hasil.push("output ketemu: TIDAK ❌");
      gagal++;
    }
  } catch(e) {
    hasil.push("output ERROR: " + e.message);
    gagal++;
  }

  let teks = "";
  if (gagal === 0) {
    teks = "✅ TES LOKAL LULUS - " + hasil.length + " cek, 0 gagal\n\n" + hasil.join("\n");
  } else {
    teks = "❌ TES LOKAL GAGAL - " + gagal + " gagal dari " + hasil.length + " cek\n\n" + hasil.join("\n");
  }

  console.log(teks);
  let outEl = document.getElementById("output");
  if (outEl) outEl.textContent = teks;
  let status = document.getElementById("statusSyntax");
  if (status) {
    if (gagal === 0) {
      status.textContent = "✅ TES OTOMATIS LULUS - Semua fungsi aman";
      status.className = "ok";
    } else {
      status.textContent = "❌ TES OTOMATIS GAGAL - " + gagal + " fungsi bermasalah";
      status.className = "err";
    }
  }
  if (typeof tampilLayar === "function") tampilLayar('hasil');
  alert(teks);
  return teks;
}

function tesSemuaLokal() {
  return jalankanTes();
}

// ================================
// TES SERVER - BENERAN NEMBAK RENDER
// ================================
async function tesSemua() {
  let hasil = [];
  let gagal = 0;
  let renderInput = document.getElementById("renderUrl");
  let base = renderInput ? renderInput.value.trim() : "";
  if (!base) base = "https://code-5kb0.onrender.com";
  base = base.replace(/\/$/, "");

  let outEl = document.getElementById("output");
  if (outEl) outEl.textContent = "⏳ Lagi tes server...\nRender: " + base + "\n\nMohon tunggu, Render kalau tidur butuh 30-50 detik buat bangun.";
  if (typeof tampilLayar === "function") tampilLayar('hasil');

  // 1. Tes Render hidup atau tidak
  try {
    let r = await fetch(base + "/health", { method: "GET" });
    let t = await r.text();
    if (r.ok) {
      hasil.push("1. Render /health: HIDUP ✅ (" + r.status + ")");
      hasil.push("   Balasan: " + t.slice(0, 120));
    } else {
      hasil.push("1. Render /health: GAGAL ❌ status=" + r.status + " " + t.slice(0,120));
      gagal++;
    }
  } catch(e) {
    hasil.push("1. Render /health: TIDAK BISA NYAMBUNG ❌ " + e.message);
    hasil.push("   Cek: Render udah Live belum? URL di Pengaturan bener?");
    gagal++;
  }

  // 2. Tes 13 Mesin lewat Render
  try {
    let r2 = await fetch(base + "/api/13mesin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: "console.log('tes');", filename: "test.js" })
    });
    let t2 = await r2.text();
    if (r2.ok) {
      hasil.push("2. 13 Mesin via Render: JALAN ✅ (" + r2.status + ")");
      hasil.push("   Balasan awal: " + t2.slice(0, 200));
    } else {
      hasil.push("2. 13 Mesin via Render: GAGAL ❌ status=" + r2.status);
      hasil.push("   Balasan: " + t2.slice(0, 300));
      gagal++;
    }
  } catch(e) {
    hasil.push("2. 13 Mesin via Render: ERROR ❌ " + e.message);
    gagal++;
  }

  // 3. Tes AI biasa (Groq) lewat Render
  try {
    let r3 = await fetch(base + "/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "jawab dengan kata: ok", model: "cepat" })
    });
    let t3 = await r3.text();
    if (r3.ok) {
      hasil.push("3. AI Chat via Render: JALAN ✅ (" + r3.status + ")");
    } else {
      hasil.push("3. AI Chat via Render: GAGAL ❌ status=" + r3.status + " " + t3.slice(0,200));
      gagal++;
    }
  } catch(e) {
    hasil.push("3. AI Chat via Render: ERROR ❌ " + e.message);
    gagal++;
  }

  let teks = "";
  if (gagal === 0) {
    teks = "✅ TES SERVER LULUS - Render + UppCoder AKTIF\n\n" + hasil.join("\n");
  } else {
    teks = "❌ TES SERVER GAGAL - " + gagal + " gagal\n\n" + hasil.join("\n") + "\n\nKalau no 1 gagal = Render belum Live / URL salah.\nKalau no 2 gagal = UppCoder / Gate Code bermasalah.\nKalau no 3 gagal = GROQ_API_KEY di Render belum kepasang.";
  }

  if (outEl) outEl.textContent = teks;
  let status = document.getElementById("statusSyntax");
  if (status) {
    status.textContent = gagal === 0 ? "✅ TES SERVER LULUS - Render + UppCoder AKTIF" : "❌ TES SERVER GAGAL - " + gagal + " gagal";
    status.className = gagal === 0 ? "ok" : "err";
  }
  alert(teks);
  return teks;
}

window.addEventListener("load", () => {
  if (location.search.includes("test=1")) {
    setTimeout(jalankanTes, 1000);
  }
});
