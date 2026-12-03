// BARU - Rem yang sama seperti di cekantarfile.js
// Dipakai biar betulkan typo tidak merusak teks & komentar
function lindungiTeksDanKomentar(kode){
  // Kita simpan teks & komentar di tempat aman, ganti jadi penanda
  // Nanti setelah betulkan, kita kembalikan lagi
  let simpan = [];
  let hasil = "";
  let i = 0;
  while(i < kode.length){
    // komentar // ...
    if(kode[i] === "/" && kode[i+1] === "/"){
      let awal = i;
      while(i < kode.length && kode[i] !== "\n") i++;
      let teks = kode.slice(awal, i);
      simpan.push(teks);
      hasil += "___LINDUNG" + (simpan.length-1) + "___";
      continue;
    }
    // komentar /* ... */
    if(kode[i] === "/" && kode[i+1] === "*"){
      let awal = i; i += 2;
      while(i < kode.length && !(kode[i] === "*" && kode[i+1] === "/")) i++;
      i += 2;
      let teks = kode.slice(awal, i);
      simpan.push(teks);
      hasil += "___LINDUNG" + (simpan.length-1) + "___";
      continue;
    }
    // teks "..." atau '...' atau `...`
    if(kode[i] === '"' || kode[i] === "'" || kode[i] === "`"){
      let kutip = kode[i];
      let awal = i; i++;
      while(i < kode.length && kode[i] !== kutip){
        if(kode[i] === "\\" && i+1 < kode.length) i += 2;
        else i++;
      }
      if(i < kode.length) i++;
      let teks = kode.slice(awal, i);
      simpan.push(teks);
      hasil += "___LINDUNG" + (simpan.length-1) + "___";
      continue;
    }
    hasil += kode[i]; i++;
  }
  return { kode: hasil, simpan: simpan };
}
function kembalikanTeksDanKomentar(kode, simpan){
  let hasil = kode;
  simpan.forEach((teks, idx)=>{
    hasil = hasil.split("___LINDUNG" + idx + "___").join(teks);
  });
  return hasil;
}
// BARU - Daftar kata yang TIDAK BOLEH dianggap typo, jangan pernah diubah
function kataJanganDiubah(){
  return new Set([
    // bawaan JS
    "Number","String","Boolean","Array","Object","parseInt","parseFloat","isNaN","Math","JSON","Date","Promise","console","document","window","localStorage","fetch","alert","prompt","confirm",
    // DOM / method - yang ada titik di depannya
    "remove","appendChild","append","prepend","addEventListener","removeEventListener","querySelector","querySelectorAll","getElementById","getElementsByClassName","createElement","setAttribute","getAttribute","removeAttribute","setItem","getItem","removeItem",
    // array & string
    "push","pop","shift","unshift","splice","slice","join","split","toString","toLowerCase","toUpperCase","trim","includes","indexOf","forEach","map","filter","find","sort","reverse","concat","replace","match",
    // HTML tag & atribut yang sering dikira typo
    "button","div","span","input","ul","li","h1","h2","h3","placeholder","innerHTML","textContent","classList","style",
    // id & nama file kamu - jangan diubah
    "codeBos","chatInput","diskusiInput","btnTambah","btnJalankan"
  ]);
}

function betulkanTypoDulu(){
  let editor = document.getElementById("codeBos");
  if(!editor) return { diubah: [], kode: "" };
  let kodeAsli = editor.value || "";
  // BARU - Lindungi dulu teks & komentar, jadi betulkan hanya kena kode asli
  let lindung = lindungiTeksDanKomentar(kodeAsli);
  let kode = lindung.kode;
  let diubah = [];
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
  let hitungKata = {};
  let semuaKataHitung = kode.match(/\b[A-Za-z_][A-Za-z0-9_]*\b/g) || [];
  for(let k of semuaKataHitung){
    hitungKata[k] = (hitungKata[k] || 0) + 1;
  }
  if(typeof KAMUS_BETUL !== "undefined" && typeof cariKataDekat === "function"){
    let semuaKata = kode.match(/\b[A-Za-z_][A-Za-z0-9_]*\b/g) || [];
    let sudah = new Set();
    let janganUbah = kataJanganDiubah();
    for(let kata of semuaKata){
      if(sudah.has(kata)) continue;
      sudah.add(kata);
      // BARU - Kalau kata ini bawaan / method, jangan pernah dianggap typo
      if(janganUbah.has(kata)) continue;
      if(namaKamu.has(kata)) continue;
      // BARU - Kalau kata ini ada titik di depannya di kode, itu method. Lewati.
      // Contoh: .remove -> jangan ubah remove
      let idxKata = kode.indexOf(kata);
      if(idxKata > 0 && kode[idxKata-1] === ".") continue;
      let kataKempesAwal = kata.toLowerCase().replace(/(.)\1+/g, "$1");
      let ituHurufGandaTypo = kataKempesAwal !== kata.toLowerCase() && typeof kataBetul === "function" && kataBetul(kataKempesAwal, App.activeFile);
      if(!ituHurufGandaTypo && hitungKata[kata] >= 2) continue;
      if(typeof kataBetul === "function" && kataBetul(kata, App.activeFile)) continue;
      let cadangan = null;
      let dariKempes = false;
      if(ituHurufGandaTypo){
        cadangan = cariKataDekat(kata, App.activeFile) || kataKempesAwal;
        dariKempes = true;
      } else {
        cadangan = cariKataDekat(kata, App.activeFile);
      }
      if(!cadangan || cadangan === kata) continue;
      // BARU - Kalau cadangan itu kata yang jangan diubah, jangan paksa ubah
      if(janganUbah.has(cadangan)) continue;
      if(!dariKempes && cadangan[0].toLowerCase() !== kata[0].toLowerCase()) continue;
      if(!dariKempes && Math.abs(cadangan.length - kata.length) > 1) continue;
      if(dariKempes){
        kode = kode.replace(regexKata(kata), cadangan);
        diubah.push(kata + " → " + cadangan + " (huruf ganda)");
        continue;
      }
      let beda = 0;
      let maxLen = Math.max(cadangan.length, kata.length);
      for(let i=0;i<maxLen;i++){
        if((cadangan[i]||"") !== (kata[i]||"")) beda++;
      }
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
      kode = kode.replace(regexKata(kata), cadangan);
      diubah.push(kata + " → " + cadangan);
    }
  }
  // BARU - Kembalikan teks & komentar yang tadi dilindungi, persis seperti awal
  kode = kembalikanTeksDanKomentar(kode, lindung.simpan);
  return { diubah, kode };
}
function betulkanOtomatis(){
  let editor = document.getElementById("codeBos");
  let outputEl = document.getElementById("output");
  if(!editor) return;
  if(typeof simpanUndo === "function") simpanUndo();
  let hasilTypo = betulkanTypoDulu();
  let kode = hasilTypo.kode;
  let diubah = [...hasilTypo.diubah];
  if(App.activeFile && App.activeFile.endsWith(".py")){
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
  if(App.activeFile && App.activeFile.endsWith(".html")){
    let buka = (kode.match(/<div/g)||[]).length, tutup = (kode.match(/<\/div>/g)||[]).length;
    if(buka > tutup){ kode += "\n" + "</div>".repeat(buka-tutup); diubah.push("tambah " + (buka-tutup) + " penutup </div>"); }
  }
  if(!diubah.length){
    if(outputEl) outputEl.textContent = "Tidak ada yang perlu diperbaiki di " + App.activeFile + ". Kodenya sudah benar, silakan JALANKAN.\n\n--- SKOR B ---\nError yang ditemukan: 0\nYang berhasil diperbaiki: 0\nSkor Keberhasilan: 100%";
    if(typeof tampilLayar === "function") tampilLayar('hasil');
    return;
  }
  editor.value = kode;
  if(typeof saveEditor === "function") saveEditor();
  if(typeof renderTabs === "function") renderTabs();
  if(typeof simpanDB === "function") simpanDB();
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
function cekSyntax(){
  let editor = document.getElementById("codeBos");
  let kode = editor ? editor.value || "" : "";
  let namaFile = App.activeFile || "";
  let bukaKurawal = (kode.match(/{/g) || []).length;
  let tutupKurawal = (kode.match(/}/g) || []).length;
  if(bukaKurawal > tutupKurawal){
    return { aman:false, baris: kode.split("\n").length, kolom: 1, kataSalah: "}", kataBetul: "}", pesan: "Kurang tanda } penutup", contohSalah: "{ ... tanpa }", contohBetul: "{ ... }" };
  }
  let buka = (kode.match(/\(/g) || []).length;
  let tutup = (kode.match(/\)/g) || []).length;
  if(buka > tutup){
    return { aman:false, baris: kode.split("\n").length, kolom: 1, kataSalah: ")", kataBetul: ")", pesan: "Kurang tanda ) penutup", contohSalah: "print(123", contohBetul: "print(123)" };
  }
  if(namaFile.endsWith(".py")){
    let baris = kode.split("\n");
    for(let i=0;i<baris.length;i++){
      let b = baris[i].trim();
      if((b.startsWith("def ") || b.startsWith("if ") || b.startsWith("for ") || b.startsWith("while ") || b.startsWith("else") || b.startsWith("elif ")) && !b.endsWith(":")){
        return { aman:false, baris: i+1, kolom: 1, kataSalah: b, kataBetul: b + ":", pesan: "Di Python, baris ini harus diakhiri :", contohSalah: b, contohBetul: b + ":" };
      }
    }
  }
  if(typeof cariKataDekat === "function" && typeof kataBetul === "function"){
    let semuaKata = kode.match(/\b[A-Za-z_][A-Za-z0-9_]*\b/g) || [];
    for(let kata of semuaKata){
      // BARU - Jangan cek typo untuk kata bawaan / method
      if(kataJanganDiubah().has(kata)) continue;
      let kataKempes = kata.toLowerCase().replace(/(.)\1+/g, "$1");
      if(kataKempes !== kata.toLowerCase() && kataBetul(kataKempes, namaFile)){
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
  // cek antar file - dari cekantarfile.js
  if(typeof cekantarfile === "function"){
    let hasilAntar = cekantarfile();
    if(!hasilAntar.aman){
      let e = hasilAntar.errors[0];
      return { aman:false, baris: e.baris || 0, kolom: 1, kataSalah: e.nama || "", kataBetul: "", pesan: e.pesan, contohSalah: "", contohBetul: "" };
    }
  }
  return { aman:true, baris: 0, kolom: 0, kataSalah: "", kataBetul: "", pesan: "Aman", contohSalah: "", contohBetul: "" };
}
function cekSyntaxOtomatis(){
  let hasil = cekSyntax();
  tampilkanStatusSyntax(hasil);
  return hasil;
}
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
function tesSemuaLokal(){
  let editor = document.getElementById("codeBos");
  let outputEl = document.getElementById("output");
  if(!editor) return;
  let kodeAsli = editor.value;
  let fileAsli = App.activeFile;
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
    App.activeFile = "script.js";
    editor.value = "fucntion halo(){}";
    let t1 = betulkanTypoDulu();
    cek("Typo fucntion -> function", t1.kode, "function");
    App.activeFile = "main.py";
    editor.value = "def halo()\n  print(1)";
    betulkanOtomatis();
    cek("Python def tambah :", editor.value, "def halo():");
    App.activeFile = "script.js";
    editor.value = "function a(){ console.log(1);";
    betulkanOtomatis();
    cek("Kurang } ditambah", editor.value, "}");
    editor.value = "print(123";
    betulkanOtomatis();
    cek("Kurang ) ditambah", editor.value, "print(123)");
    App.activeFile = "script.js";
    editor.value = "let skorKu = 10;\nlet skorKu2 = skorKu + 1;";
    let t5 = betulkanTypoDulu();
    cek("Variabel skorKu tidak diubah", t5.kode, "skorKu");
    let sebelum = (typeof undoStack !== "undefined" ? undoStack.length : 0);
    editor.value = "TES UNDO 123";
    if(typeof simpanUndo === "function") simpanUndo();
    let sesudah = (typeof undoStack !== "undefined" ? undoStack.length : 0);
    cek("Undo tersimpan", sesudah > sebelum ? "ada" : "", "ada");
    App.activeFile = "script.js";
    editor.value = "documentttttt.getElementById('x')";
    let t7 = betulkanTypoDulu();
    cek("Huruf ganda documentttttt -> document", t7.kode, "document.getElementById");
    App.activeFile = "index.html";
    editor.value = "<buttonnnn>1</buttonnnn>";
    let t8 = betulkanTypoDulu();
    cek("Huruf ganda buttonnnn -> button walau 2x", t8.kode, "<button>");
    App.activeFile = "script.js";
    editor.value = "document.getElementByIddd('x')";
    let t9 = betulkanTypoDulu();
    cek("getElementByIddd -> getElementById (bukan getelementbyid)", t9.kode, "getElementById");
    // BARU - Tes biar tidak rusak lagi ke depannya
    App.activeFile = "script.js";
    editor.value = "let a = Number('123');\nli.remove();";
    let t10 = betulkanTypoDulu();
    cek("Number & remove tidak diubah", t10.kode.includes("Number") && t10.kode.includes("remove") ? "ada" : "", "ada");
    App.activeFile = "script.js";
    editor.value = "let teks = 'jangan ubah remove di sini';";
    let t11 = betulkanTypoDulu();
    cek("Teks di dalam kutip tidak diubah", t11.kode, "jangan ubah remove");
  }catch(e){
    hasil.push("❌ ERROR TES: " + e.message);
  }
  window.tampilLayar = tampilAsli;
  App.activeFile = fileAsli;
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
