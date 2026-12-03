// === ERROR.JS - LENGKAP, HANYA PAKAI KAMUS.JS SAJA ===

// === PERBAIKI TYPO DULU - PAKAI KAMUS.JS + PERATURAN KE-4 + KE-5 ===
function betulkanTypoDulu(){
  let editor = document.getElementById("codeBos");
  if(!editor) return { diubah: [], kode: "" };
  let kode = editor.value || "";
  let diubah = [];

  // KUMPUL DULU NAMA VARIABEL KAMU - JANGAN SENTUH INI
  let namaKamu = new Set();
  let polaNama = /(?:let|const|var|def|function|func|fn|class)\s+([A-Za-z_][A-Za-z0-9_]*)/g;
  let mNama;
  while((mNama = polaNama.exec(kode)) !== null){
    namaKamu.add(mNama[1]);
  }
  let kataKunci = new Set(["if","for","while","else","elif","return","def","function","func","class","import","from","let","const","var"]);
  let polaSama = /([A-Za-z_][A-Za-z0-9_]*)\s*=/g;
  while((mNama = polaSama.exec(kode)) !== null){
    if(!kataKunci.has(mNama[1])) namaKamu.add(mNama[1]);
  }

  // HITUNG BERAPA KALI KATA MUNCUL - PELINDUNG VARIABEL MIRIP
  let hitungKata = {};
  let semuaKataHitung = kode.match(/\b[A-Za-z_][A-Za-z0-9_]*\b/g) || [];
  for(let k of semuaKataHitung){
    hitungKata[k] = (hitungKata[k] || 0) + 1;
  }

  // Perbaiki pakai KAMUS.JS - ikut 4 peraturan keras + peraturan 5 huruf ganda
  if(typeof KAMUS_BETUL !== "undefined" && typeof cariKataDekat === "function"){
    let semuaKata = kode.match(/\b[A-Za-z_][A-Za-z0-9_]*\b/g) || [];
    let sudah = new Set();

    for(let kata of semuaKata){
      if(sudah.has(kata)) continue;
      sudah.add(kata);

      // Peraturan 3: Kalau ini nama variabel kamu, LEWATI. Jangan sentuh.
      if(namaKamu.has(kata)) continue;

      // PELINDUNG VARIABEL MIRIP: Kalau muncul 2x atau lebih, LEWATI.
      // KECUALI kalau itu huruf ganda, contoh: documentttttt -> document
      let kataKempesAwal = kata.toLowerCase().replace(/(.)\1+/g, "$1");
      let ituHurufGandaTypo = kataKempesAwal !== kata.toLowerCase() && typeof kataBetul === "function" && kataBetul(kataKempesAwal, window.activeFile);
      if(!ituHurufGandaTypo && hitungKata[kata] >= 2) continue;

      // Kalau kata ini sudah benar di kamus, LEWATI
      if(typeof kataBetul === "function" && kataBetul(kata, window.activeFile)) continue;

      // === PERATURAN 5: Kalau dikempeskan jadi kata benar, langsung pakai itu ===
      let cadangan = null;
      let dariKempes = false;
      if(ituHurufGandaTypo){
        // PERBAIKAN CASING: jangan pakai kataKempesAwal (sudah huruf kecil semua)
        // Ambil dari kamus lewat cariKataDekat, biar dapat getElementById, bukan getelementbyid
        cadangan = cariKataDekat(kata, window.activeFile) || kataKempesAwal;
        dariKempes = true;
      } else {
        cadangan = cariKataDekat(kata, window.activeFile);
      }
      if(!cadangan || cadangan === kata) continue;

      // Peraturan 1: Huruf pertama HARUS SAMA (kecuali dari kempes, sudah pasti sama setelah dikempeskan)
      if(!dariKempes && cadangan[0].toLowerCase() !== kata[0].toLowerCase()) continue;

      // Peraturan 2: Panjang HARUS beda maksimal 1 saja
      // KECUALI huruf ganda, boleh beda jauh
      if(!dariKempes && Math.abs(cadangan.length - kata.length) > 1) continue;

      // Kalau dari kempes, langsung lolos, tidak usah hitung beda huruf lagi
      if(dariKempes){
        kode = kode.replace(regexKata(kata), cadangan);
        diubah.push(kata + " → " + cadangan + " (huruf ganda)");
        continue;
      }

      // Hitung beda huruf
      let beda = 0;
      let maxLen = Math.max(cadangan.length, kata.length);
      for(let i=0;i<maxLen;i++){
        if((cadangan[i]||"") !== (kata[i]||"")) beda++;
      }

      // === PERATURAN KE-4: HURUF TERTUKAR / HURUF HILANG ===
      if(beda > 2){
        let lolos = false;
        let urutKata = kata.toLowerCase().split("").sort().join("");
        let urutCadangan = cadangan.toLowerCase().split("").sort().join("");
        if(urutKata === urutCadangan){
          lolos = true;
        }
        if(!lolos){
          let panjang = cadangan.length > kata.length ? cadangan : kata;
          let pendek = cadangan.length > kata.length ? kata : cadangan;
          for(let i=0;i<panjang.length;i++){
            let buangSatu = panjang.slice(0,i) + panjang.slice(i+1);
            if(buangSatu.toLowerCase() === pendek.toLowerCase()){
              lolos = true;
              break;
            }
          }
        }
        if(!lolos) continue;
      }

      // LULUS 4 PERATURAN, BARU PERBAIKI
      kode = kode.replace(regexKata(kata), cadangan);
      diubah.push(kata + " → " + cadangan);
    }
  }

  return { diubah, kode };
}

function betulkanOtomatis(){
  let editor = document.getElementById("codeBos");
  let outputEl = document.getElementById("output");
  if(!editor) return;
  if(typeof simpanUndo === "function") simpanUndo();

  // LANGKAH 1: PERBAIKI TYPO DULU - PAKAI KAMUS.JS
  let hasilTypo = betulkanTypoDulu();
  let kode = hasilTypo.kode;
  let diubah = [...hasilTypo.diubah];

  // LANGKAH 2: BARU PERBAIKI YANG LAIN (tambah : , tambah } , tambah ) )
  if(window.activeFile && window.activeFile.endsWith(".py")){
    let lines = kode.split("\n");
    let baru = lines.map(l=>{
      if(l.trim().startsWith("def ") && !l.trim().endsWith(":")) { diubah.push("tambah : di def"); return l + ":"; }
      if(l.trim().startsWith("if ") && !l.trim().endsWith(":")) { diubah.push("tambah : di if"); return l + ":"; }
      if(l.trim().startsWith("for ") && !l.trim().endsWith(":")) { diubah.push("tambah : di for"); return l + ":"; }
      return l;
    });
    kode = baru.join("\n");
  }
  let kurangKurung = hitungKurung(kode,"{","}");
  if(kurangKurung > 0){ kode += "\n" + "}".repeat(kurangKurung); diubah.push("tambah " + kurangKurung + " tanda }"); }
  let kurangBuka = hitungKurung(kode,"(",")");
  if(kurangBuka > 0){ kode += ")".repeat(kurangBuka); diubah.push("tambah " + kurangBuka + " tanda )"); }
  if(window.activeFile && window.activeFile.endsWith(".html")){
    let buka = (kode.match(/<div/g)||[]).length, tutup = (kode.match(/<\/div>/g)||[]).length;
    if(buka > tutup){ kode += "\n" + "</div>".repeat(buka-tutup); diubah.push("tambah " + (buka-tutup) + " penutup </div>"); }
  }

  if(!diubah.length){
    if(outputEl) outputEl.textContent = "Tidak ada yang perlu diperbaiki di " + window.activeFile + ". Kodenya sudah benar, silakan JALANKAN.\n\n--- SKOR B ---\nError yang ditemukan: 0\nYang berhasil diperbaiki: 0\nSkor Keberhasilan: 100%";
    if(typeof tampilLayar === "function") tampilLayar('hasil');
    return;
  }

  editor.value = kode;
  if(typeof saveEditor === "function") saveEditor();
  if(typeof renderTabs === "function") renderTabs();
  if(typeof simpanDB === "function") simpanDB();

  // === HITUNG SKOR - CARA B ===
  let jumlahTypo = hasilTypo.diubah.length;
  let jumlahTotalPerbaikan = diubah.length;
  let hasilBaru = cekSyntaxOtomatis();
  let sisaError = hasilBaru.aman ? 0 : 1;
  let totalDitemukan = jumlahTotalPerbaikan + sisaError;
  let skor = 100;
  if(totalDitemukan > 0){
    skor = Math.round((jumlahTotalPerbaikan / totalDitemukan) * 100);
  }
  let teksSkor = "\n\n--- SKOR B ---\n" +
    "Error yang ditemukan: " + totalDitemukan + "\n" +
    "Yang berhasil diperbaiki: " + jumlahTotalPerbaikan + " (typo: " + jumlahTypo + ")\n" +
    "Yang masih tersisa: " + sisaError + "\n" +
    "Skor Keberhasilan: " + skor + "%";

  if(hasilBaru.aman){
    if(outputEl) outputEl.textContent = "✅ Berhasil diperbaiki beneran (tanpa AI, tanpa makan jatah):\n" + diubah.join("\n") + teksSkor + "\n\nSilakan JALANKAN lagi.";
  } else {
    if(outputEl) outputEl.textContent = "Sudah diperbaiki ini:\n" + diubah.join("\n") + teksSkor + "\n\nTapi masih ada error lain di Baris " + hasilBaru.baris + ": " + hasilBaru.pesan + "\nIni bukan typo gampang, coba Perbaiki File Ini di menu Lainnya.";
  }
  if(typeof tampilLayar === "function") tampilLayar('hasil');
}

// === BANTUAN ===
function regexKata(kata){
  return new RegExp("\\b" + kata.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "g");
}

function hitungKurung(kode, buka, tutup){
  let b = 0, t = 0;
  for(let c of kode){
    if(c === buka) b++;
    if(c === tutup) t++;
  }
  return b - t;
}

// === CEK SYNTAX ===
function cekSyntax(){
  let editor = document.getElementById("codeBos");
  let kode = editor ? editor.value || "" : "";
  let namaFile = window.activeFile || "";

  // 1. Cek kurung { } kurang
  let bukaKurawal = (kode.match(/{/g) || []).length;
  let tutupKurawal = (kode.match(/}/g) || []).length;
  if(bukaKurawal > tutupKurawal){
    return { aman:false, baris: kode.split("\n").length, kolom: 1, kataSalah: "}", kataBetul: "}", pesan: "Kurang tanda } penutup", contohSalah: "{ ... tanpa }", contohBetul: "{ ... }" };
  }

  // 2. Cek kurung ( ) kurang
  let buka = (kode.match(/\(/g) || []).length;
  let tutup = (kode.match(/\)/g) || []).length;
  if(buka > tutup){
    return { aman:false, baris: kode.split("\n").length, kolom: 1, kataSalah: ")", kataBetul: ")", pesan: "Kurang tanda ) penutup", contohSalah: "print(123", contohBetul: "print(123)" };
  }

  // 3. Cek Python lupa :
  if(namaFile.endsWith(".py")){
    let baris = kode.split("\n");
    for(let i=0;i<baris.length;i++){
      let b = baris[i].trim();
      if((b.startsWith("def ") || b.startsWith("if ") || b.startsWith("for ") || b.startsWith("while ") || b.startsWith("else") || b.startsWith("elif ")) && !b.endsWith(":")){
        return { aman:false, baris: i+1, kolom: 1, kataSalah: b, kataBetul: b + ":", pesan: "Di Python, baris ini harus diakhiri :", contohSalah: b, contohBetul: b + ":" };
      }
    }
  }

  // 4. Cek typo pakai kamus
  if(typeof cariKataDekat === "function" && typeof kataBetul === "function"){
    let semuaKata = kode.match(/\b[A-Za-z_][A-Za-z0-9_]*\b/g) || [];
    for(let kata of semuaKata){
      // Cek huruf ganda dulu: buttonnnn -> button, documentttttt -> document
      let kataKempes = kata.toLowerCase().replace(/(.)\1+/g, "$1");
      if(kataKempes !== kata.toLowerCase() && kataBetul(kataKempes, namaFile)){
        // PERBAIKAN CASING DI SINI JUGA
        let betulKempes = cariKataDekat(kata, namaFile) || kataKempes;
        let nomorBaris = 1;
        let barisKode = kode.split("\n");
        for(let i=0;i<barisKode.length;i++){
          if(barisKode[i].includes(kata)){ nomorBaris = i+1; break; }
        }
        return { aman:false, baris: nomorBaris, kolom: 1, kataSalah: kata, kataBetul: betulKempes, pesan: "Huruf ganda, maksud kamu " + betulKempes + "?", contohSalah: kata, contohBetul: betulKempes };
      }
      if(kataBetul(kata, namaFile)) continue;
      let betul = cariKataDekat(kata, namaFile);
      if(betul && betul !== kata){
        let nomorBaris = 1;
        let barisKode = kode.split("\n");
        for(let i=0;i<barisKode.length;i++){
          if(barisKode[i].includes(kata)){ nomorBaris = i+1; break; }
        }
        return { aman:false, baris: nomorBaris, kolom: 1, kataSalah: kata, kataBetul: betul, pesan: "Kemungkinan typo, maksud kamu " + betul + "?", contohSalah: kata, contohBetul: betul };
      }
    }
  }

  return { aman:true, baris: 0, kolom: 0, kataSalah: "", kataBetul: "", pesan: "Aman", contohSalah: "", contohBetul: "" };
}

// Cek cepat, dipakai waktu ketik dan waktu Betulkan / Rapikan
function cekSyntaxOtomatis(){
  let hasil = cekSyntax();
  tampilkanStatusSyntax(hasil);
  return hasil;
}

// Tampilkan status kecil di bawah editor
function tampilkanStatusSyntax(hasil){
  let el = document.getElementById("statusSyntax");
  if(!el) return;
  if(hasil.aman){
    el.textContent = "✅ Aman";
    el.classList.remove("err");
    el.classList.add("ok");
  } else {
    el.textContent = "❌ Baris " + hasil.baris + ": " + hasil.pesan;
    el.classList.remove("ok");
    el.classList.add("err");
  }
}

// === TES LOKAL ===
function tesSemuaLokal(){
  let editor = document.getElementById("codeBos");
  let outputEl = document.getElementById("output");
  if(!editor) return;

  let kodeAsli = editor.value;
  let fileAsli = window.activeFile;
  let hasil = [];
  let lulus = 0;

  function cek(nama, dapat, harusAda){
    let ok = String(dapat||"").includes(harusAda);
    if(ok) lulus++;
    hasil.push((ok ? "✅ " : "❌ ") + nama);
  }

  let tampilAsli = window.tampilLayar;
  window.tampilLayar = function(){};

  try{
    // TES 1: Typo
    window.activeFile = "script.js";
    editor.value = "fucntion halo(){}";
    let t1 = betulkanTypoDulu();
    cek("Typo fucntion -> function", t1.kode, "function");

    // TES 2: Python lupa :
    window.activeFile = "main.py";
    editor.value = "def halo()\n  print(1)";
    betulkanOtomatis();
    cek("Python def tambah :", editor.value, "def halo():");

    // TES 3: Kurang }
    window.activeFile = "script.js";
    editor.value = "function a(){ console.log(1);";
    betulkanOtomatis();
    cek("Kurang } ditambah", editor.value, "}");

    // TES 4: Kurang )
    editor.value = "print(123";
    betulkanOtomatis();
    cek("Kurang ) ditambah", editor.value, "print(123)");

    // TES 5: Variabel tidak diubah
    window.activeFile = "script.js";
    editor.value = "let skorKu = 10;\nlet skorKu2 = skorKu + 1;";
    let t5 = betulkanTypoDulu();
    cek("Variabel skorKu tidak diubah", t5.kode, "skorKu");

    // TES 6: Undo tersimpan
    let sebelum = (typeof undoStack !== "undefined" ? undoStack.length : 0);
    editor.value = "TES UNDO 123";
    if(typeof simpanUndo === "function") simpanUndo();
    let sesudah = (typeof undoStack !== "undefined" ? undoStack.length : 0);
    cek("Undo tersimpan", sesudah > sebelum ? "ada" : "", "ada");

    // TES 7: Huruf ganda documentttttt
    window.activeFile = "script.js";
    editor.value = "documentttttt.getElementById('x')";
    let t7 = betulkanTypoDulu();
    cek("Huruf ganda documentttttt -> document", t7.kode, "document.getElementById");

    // TES 8: Huruf ganda buttonnnn + muncul 2x
    window.activeFile = "index.html";
    editor.value = "<buttonnnn>1</buttonnnn>";
    let t8 = betulkanTypoDulu();
    cek("Huruf ganda buttonnnn -> button walau 2x", t8.kode, "<button>");

    // TES 9: Huruf ganda camelCase JANGAN jadi huruf kecil semua
    window.activeFile = "script.js";
    editor.value = "document.getElementByIddd('x')";
    let t9 = betulkanTypoDulu();
    cek("getElementByIddd -> getElementById (bukan getelementbyid)", t9.kode, "getElementById");

  }catch(e){
    hasil.push("❌ ERROR TES: " + e.message);
  }

  window.tampilLayar = tampilAsli;
  window.activeFile = fileAsli;
  editor.value = kodeAsli;
  if(typeof saveEditor === "function") saveEditor();
  if(typeof renderTabs === "function") renderTabs();
  if(typeof cekSyntaxOtomatis === "function") cekSyntaxOtomatis();

  let teks = "=== HASIL TES LOKAL (Script, Tanpa AI) ===\n"
    + hasil.join("\n")
    + "\n\nLULUS: " + lulus + " / " + hasil.length
    + (lulus === hasil.length ? "\n🎉 Semua aman!" : "\n⚠️ Ada yang gagal, jangan upload dulu.");

  if(outputEl) outputEl.textContent = teks;
  if(typeof tampilLayar === "function") tampilLayar('hasil');
}

// === PENGHUBUNG TOMBOL CEK DI INDEX.HTML ===
function cekSyntaxManual(){
  let hasil = cekSyntaxOtomatis();
  let out = document.getElementById("output");
  if(hasil.aman){
    if(out) out.textContent = "✅ Aman — belum ada error.\nSilakan JALANKAN.";
  } else {
    if(out) out.textContent = "❌ Baris " + hasil.baris + ": " + hasil.pesan + "\nKata salah: " + hasil.kataSalah + "\nSeharusnya: " + hasil.kataBetul;
    if(typeof tampilLayar === "function") tampilLayar('hasil');
  }
  return hasil;
}
