// cekantarfile.js
// Job: cek yang hilang ANTAR file.
// Bukan betulkan typo. Itu job error.js.
// Bukan rapikan tampilan. Itu job rapikanKode.
// File ini HANYA pemakai. Pusat data ada di kamus.js.
// Pusat rem teks ada di error.js.

function cekAntarFile() {
  if (typeof simpanUndo === "function") simpanUndo();

  let outputEl = document.getElementById("output");
  function tulis(teks) {
    if (outputEl) outputEl.textContent = teks;
    if (typeof tampilLayar === "function") tampilLayar('hasil');
  }

  // --- 1. AMBIL DAFTAR FILE ---
  // App.files diasumsikan: { "index.html": "...", "app.js": "...", ... }
  // Kalau struktur App kamu beda, sesuaikan di sini saja.
  let semuaFile = {};
  if (typeof App !== "undefined" && App.files) {
    semuaFile = App.files;
  } else if (typeof App !== "undefined" && App.activeFile) {
    // Fallback: kalau cuma ada 1 file aktif, cek file itu saja
    // terhadap daftar kamus.
    let isi = document.getElementById("codeBos");
    if (isi) semuaFile[App.activeFile] = isi.value || "";
  }

  let namaFiles = Object.keys(semuaFile);
  if (namaFiles.length === 0) {
    tulis("❌ Tidak ada file untuk dicek.");
    return;
  }

  // --- 2. PINJAM DAFTAR DARI kamus.js ---
  // PERBAIKAN 1: FUNGSI_APP sudah dihapus.
  // Jangan buat daftar baru di sini. Tanya ke kamus.js saja.
  // Kalau tambah fungsi baru, tambah di kamus.js saja.
  let daftarKamus = [];
  if (typeof DAFTAR_ORANG_BAIK !== "undefined" && Array.isArray(DAFTAR_ORANG_BAIK)) {
    daftarKamus = DAFTAR_ORANG_BAIK;
  } else if (typeof window !== "undefined" && Array.isArray(window.DAFTAR_ORANG_BAIK)) {
    daftarKamus = window.DAFTAR_ORANG_BAIK;
  } else if (typeof KAMUS !== "undefined" && Array.isArray(KAMUS)) {
    daftarKamus = KAMUS;
  }

  // Kata bawaan JS / browser yang tidak perlu dicek.
  // Ini BUKAN daftar fungsi aplikasi. Ini daftar bahasa.
  // Jadi boleh tetap di sini, karena bukan duplikat kamus.
  let kataBahasa = new Set([
    "console", "document", "window", "alert", "prompt", "confirm",
    "setTimeout", "setInterval", "clearTimeout", "clearInterval",
    "parseInt", "parseFloat", "Number", "String", "Array", "Object",
    "Math", "JSON", "localStorage", "sessionStorage", "fetch",
    "getElementById", "querySelector", "querySelectorAll",
    "addEventListener", "removeEventListener", "createElement",
    "appendChild", "textContent", "innerHTML", "value", "push",
    "split", "join", "replace", "test", "match", "trim", "includes",
    "forEach", "map", "filter", "length", "toString"
  ]);

  // --- 3. PINJAM REM DARI error.js ---
  // PERBAIKAN 2: buangKomentarDanTeks sudah dihapus.
  // Jangan buat rem baru di sini. Pinjam dari error.js.
  function pakaiRem(kode) {
    // Cara utama: pinjam rem asli dari error.js
    if (typeof lindungiTeksDanKomentar === "function") {
      return lindungiTeksDanKomentar(kode);
    }
    if (typeof window !== "undefined" && typeof window.lindungiTeksDanKomentar === "function") {
      return window.lindungiTeksDanKomentar(kode);
    }
    // Darurat: hanya jalan kalau error.js belum dimuat.
    // Ini bukan duplikat logika penuh, hanya pengaman biar tidak crash.
    // Begitu error.js dimuat, yang dipakai adalah rem asli.
    let strings = [];
    let aman = String(kode || "").replace(/(["'])(?:\\.|(?!\1).)*\1/g, function (m) {
      strings.push(m);
      return "___STR" + (strings.length - 1) + "___";
    });
    return { aman: aman, strings: strings, kembalikan: function (t) {
      return t.replace(/___STR(\d+)___/g, function (mm, n) { return strings[Number(n)] || mm; });
    }};
  }

  function buangKomentar(kode) {
    // Buang // dan /* */ tapi jangan sentuh yang di dalam string.
    // Kita pakai rem dulu, baru buang komentar.
    let hasilRem = pakaiRem(kode);
    let aman = hasilRem.aman || hasilRem;
    // Kalau rem asli mengembalikan {aman, strings, kembalikan}
    // kita pakai .aman. Kalau rem darurat, bentuknya sama.
    aman = String(aman)
      .replace(/\/\/.*$/gm, "")
      .replace(/\/\*[\s\S]*?\*\//g, "");
    return aman;
  }

  // --- 4. KUMPULKAN DEFINISI ---
  let definisiFungsi = new Set(daftarKamus); // Fungsi di kamus dianggap ada
  let definisiId = new Set(); // id="..." di HTML
  let fileAda = new Set(namaFiles.map(n => n.toLowerCase()));

  // Scan semua file untuk cari definisi
  for (let nama of namaFiles) {
    let isi = semuaFile[nama] || "";
    let bersih = buangKomentar(isi);

    // function namaFungsi(
    let reFunc = /function\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/g;
    let m;
    while ((m = reFunc.exec(bersih)) !== null) definisiFungsi.add(m[1]);

    // const nama = () => / let nama = function
    let reArrow = /(?:const|let|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=\s*(?:async\s*)?(?:\(.*?\)\s*=>|function\s*\()/g;
    while ((m = reArrow.exec(bersih)) !== null) definisiFungsi.add(m[1]);

    // id="..." di HTML
    if (nama.toLowerCase().endsWith(".html")) {
      let reId = /id\s*=\s*["']([^"']+)["']/g;
      while ((m = reId.exec(isi)) !== null) definisiId.add(m[1]);
    }
  }

  // --- 5. CEK PANGGILAN ---
  let masalah = [];
  let totalDipanggil = 0;

  for (let nama of namaFiles) {
    let isi = semuaFile[nama] || "";
    let bersih = buangKomentar(isi);
    let barisList = bersih.split("\n");

    // A. Cek fungsi yang dipanggil tapi tidak didefinisikan
    if (nama.toLowerCase().endsWith(".js")) {
      let rePanggil = /([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/g;
      let mm;
      // Kita cek per baris biar bisa lapor nomor baris
      for (let i = 0; i < barisList.length; i++) {
        let baris = barisList[i];
        // Lewati baris definisi function itu sendiri
        if (/^\s*function\s+/.test(baris)) continue;
        rePanggil.lastIndex = 0;
        while ((mm = rePanggil.exec(baris)) !== null) {
          let namaFungsi = mm[1];
          if (kataBahasa.has(namaFungsi)) continue;
          if (definisiFungsi.has(namaFungsi)) continue;
          // Abaikan kata kunci: if, for, while, switch, return, typeof
          if (["if", "for", "while", "switch", "return", "typeof", "catch", "new"].includes(namaFungsi)) continue;
          totalDipanggil++;
          masalah.push("❌ [" + nama + " baris " + (i + 1) + "] Fungsi '" + namaFungsi + "()' dipanggil tapi tidak ada definisinya di file manapun.");
        }
      }
    }

    // B. Cek getElementById yang id-nya tidak ada di HTML
    if (nama.toLowerCase().endsWith(".js") || nama.toLowerCase().endsWith(".html")) {
      let reGetId = /getElementById\s*\(\s*["']([^"']+)["']\s*\)/g;
      let mm2;
      while ((mm2 = reGetId.exec(isi)) !== null) {
        let idDicari = mm2[1];
        if (!definisiId.has(idDicari)) {
          masalah.push("❌ [" + nama + "] getElementById('" + idDicari + "') tapi id '" + idDicari + "' tidak ada di file HTML manapun.");
        }
      }
    }

    // C. Cek <script src> dan <link href> yang file-nya tidak ada
    if (nama.toLowerCase().endsWith(".html")) {
      let reSrc = /<script[^>]*src\s*=\s*["']([^"']+)["']/gi;
      let reHref = /<link[^>]*href\s*=\s*["']([^"']+)["']/gi;
      let mm3;
      while ((mm3 = reSrc.exec(isi)) !== null) {
        let f = mm3[1].trim();
        if (f.startsWith("http") || f.startsWith("//") || f.startsWith("data:")) continue;
        let namaBersih = f.split("/").pop().toLowerCase();
        if (!fileAda.has(namaBersih) && !fileAda.has(f.toLowerCase())) {
          masalah.push("❌ [" + nama + "] <script src='" + f + "'> tapi file '" + f + "' tidak ada di proyek.");
        }
      }
      while ((mm3 = reHref.exec(isi)) !== null) {
        let f = mm3[1].trim();
        if (f.startsWith("http") || f.startsWith("//") || f.startsWith("data:")) continue;
        if (!f.endsWith(".css")) continue;
        let namaBersih = f.split("/").pop().toLowerCase();
        if (!fileAda.has(namaBersih) && !fileAda.has(f.toLowerCase())) {
          masalah.push("❌ [" + nama + "] <link href='" + f + "'> tapi file '" + f + "' tidak ada di proyek.");
        }
      }
    }
  }

  // --- 6. LAPORAN ---
  // Hapus duplikat pesan yang sama
  masalah = [...new Set(masalah)];

  if (masalah.length === 0) {
    tulis("✅ Cek antar file lolos.\n\nTotal file dicek: " + namaFiles.length + "\nTotal fungsi dikenal (kamus + definisi): " + definisiFungsi.size + "\nTotal id HTML dikenal: " + definisiId.size + "\n\nTidak ada fungsi hilang, tidak ada id hilang, tidak ada file hilang.");
  } else {
    tulis("⚠️ Ditemukan " + masalah.length + " masalah antar file:\n\n" + masalah.join("\n") + "\n\n---\nTotal file dicek: " + namaFiles.length);
  }

  if (typeof saveEditor === "function") saveEditor();
  if (typeof renderTabs === "function") renderTabs();
  if (typeof simpanDB === "function") simpanDB();
}

// Biar bisa dipanggil dari tombol / menu
if (typeof window !== "undefined") {
  window.cekAntarFile = cekAntarFile;
}
