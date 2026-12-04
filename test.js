// ================================
// TEST.JS - TES OTOMATIS ALA GITHUB
// Jalan sendiri kalau buka pakai ?test=1
// Jalan kalau pencet tombol 🧪 TES LOKAL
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

  // 1. Cek fungsi penting ada atau tidak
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

  // 2. Cek fungsi beneran jalan, bukan cuma ada namanya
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

  // 3. Cek kode di editor bisa dibaca atau tidak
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

  // 4. Cek output bisa ditampilkan atau tidak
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

  // 5. Hasil akhir
  let teks = "";
  if (gagal === 0) {
    teks = "✅ TES LULUS - " + hasil.length + " cek, 0 gagal\n\n" + hasil.join("\n");
  } else {
    teks = "❌ TES GAGAL - " + gagal + " gagal dari " + hasil.length + " cek\n\n" + hasil.join("\n");
  }

  console.log(teks);

  // Tampilkan di layar Hasil
  let outEl = document.getElementById("output");
  if (outEl) outEl.textContent = teks;

  // Tampilkan di atas editor, seperti status GitHub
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

  // Pindah ke layar Hasil biar kelihatan
  if (typeof tampilLayar === "function") tampilLayar('hasil');

  alert(teks);
  return teks;
}

// Penyambung tombol 🧪 TES LOKAL di index.html
function tesSemuaLokal() {
  return jalankanTes();
}

// Penyambung tombol ☁️ TES SERVER - untuk sekarang pakai tes lokal dulu
function tesSemua() {
  return jalankanTes();
}

// TES OTOMATIS ALA GITHUB - Jalan sendiri tanpa pencet tombol
window.addEventListener("load", () => {
  // Kalau buka pakai ?test=1, langsung jalan
  if (location.search.includes("test=1")) {
    setTimeout(jalankanTes, 1000);
  }
});
