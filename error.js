function lindungiTeksDanKomentar(kode){
  let simpan = [];
  let hasil = "";
  let i = 0;
  while(i < kode.length){
    if(kode[i] === "/" && kode[i+1] === "/"){
      let awal = i;
      while(i < kode.length && kode[i] !== "\n") i++;
      let teks = kode.slice(awal, i);
      simpan.push(teks);
      hasil += "___LINDUNG" + (simpan.length-1) + "___";
      continue;
    }
    if(kode[i] === "/" && kode[i+1] === "*"){
      let awal = i; i += 2;
      while(i < kode.length && !(kode[i] === "*" && kode[i+1] === "/")) i++;
      i += 2;
      let teks = kode.slice(awal, i);
      simpan.push(teks);
      hasil += "___LINDUNG" + (simpan.length-1) + "___";
      continue;
    }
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
function ituOrangBaik(nama){
  if(typeof kataOrangBaik === "function") return kataOrangBaik(nama);
  return false;
}
let offsetBarisFunction = null;
function ukurOffsetBaris(){
  if(offsetBarisFunction !== null) return offsetBarisFunction;
  try{ new Function("!!!SALAH!!!"); }catch(e){
    let s = String(e.stack || "");
    let m = s.match(/:(\d+):\d+/);
    if(m){
      let lapor = parseInt(m[1], 10);
      offsetBarisFunction = lapor - 1;
      if(offsetBarisFunction < 0) offsetBarisFunction = 0;
      if(offsetBarisFunction > 5) offsetBarisFunction = 2;
      return offsetBarisFunction;
    }
  }
  offsetBarisFunction = 2;
  return offsetBarisFunction;
}
function cariBarisDenganPotong(kode, pesan){
  let barisKode = kode.split("\n");
  let mToken = String(pesan || "").match(/['"]([^'"]+)['"]/);
  if(mToken){
    let token = mToken[1];
    for(let i = barisKode.length - 1; i >= 0; i--){
      if(barisKode[i].includes(token)) return i + 1;
    }
  }
  for(let i = 1; i <= barisKode.length; i++){
    let potong = barisKode.slice(0, i).join("\n");
    try{ new Function(potong); }catch(e){
      if(String(e.message || "") === String(pesan || "")) return i;
    }
  }
  return 1;
}
function terjemahkanPesanError(pesanAsli, kode, baris){
  let pesan = String(pesanAsli || "");
  let rendah = pesan.toLowerCase();
  let token = "";
  let mToken = pesan.match(/['"]([^'"]+)['"]/);
  if(mToken) token = mToken[1];
  if(rendah.includes("unexpected token") && token){
    if(token === "}") return "Ada tanda } yang kelebihan di Baris " + baris + ". Mungkin kurung kurawal sebelumnya sudah ditutup, atau kurang kurung buka.";
    if(token === ")") return "Ada tanda ) yang kelebihan di Baris " + baris + ". Mungkin kurung biasa sebelumnya sudah ditutup.";
    if(token === "]") return "Ada tanda ] yang kelebihan di Baris " + baris + ". Mungkin kurung siku sebelumnya sudah ditutup.";
    return "Ada tanda " + token + " yang tidak diduga di Baris " + baris + ". Coba cek baris itu, mungkin ada tanda yang salah ketik atau kurang pasangan.";
  }
  if(rendah.includes("unexpected end of input") || rendah.includes("unexpected end")){
    return "Kode belum selesai di Baris " + baris + ". Mungkin kurang tanda } atau kurang tanda ) atau kurang tanda kutip penutup.";
  }
  if(rendah.includes("missing") && rendah.includes(")")){
    return "Kurang tanda ) penutup di Baris " + baris + ".";
  }
  if(rendah.includes("missing") && rendah.includes("}")){
    return "Kurang tanda } penutup di Baris " + baris + ".";
  }
  if(rendah.includes("unterminated string") || rendah.includes("unterminated string constant")){
    return "Kutip tidak ditutup di Baris " + baris + ". Ada tanda kutip buka tapi tidak ada kutip tutup.";
  }
  if(rendah.includes("invalid or unexpected token")){
    return "Ada tanda yang tidak dikenal di Baris " + baris + ". Mungkin ada karakter aneh atau kutip yang salah.";
  }
  if(rendah.includes("is not defined")){
    let nama = token || "nama itu";
    return "Nama " + nama + " belum dikenal di Baris " + baris + ". Mungkin belum dibuat, atau salah ketik namanya.";
  }
  if(rendah.includes("cannot read properties") || rendah.includes("cannot read property")){
    return "Di Baris " + baris + " ada yang belum ada tapi sudah dipakai. Mungkin elemen HTML nya belum ada, atau id nya salah.";
  }
  if(rendah.includes("unexpected identifier")){
    return "Ada kata yang tidak pada tempatnya di Baris " + baris + ". Mungkin kurang tanda koma atau kurang tanda titik koma sebelumnya.";
  }
  if(rendah.includes("unexpected keyword")){
    return "Ada kata kunci yang tidak pada tempatnya di Baris " + baris + ". Mungkin kurang kurung atau kurang titik dua.";
  }
  if(rendah.includes("return outside") || rendah.includes("illegal return")){
    return "Ada return di luar function di Baris " + baris + ". Return hanya boleh di dalam function.";
  }
  if(rendah.includes("await") && rendah.includes("async")){
    return "Ada await tapi tidak di dalam function async di Baris " + baris + ".";
  }
  if(rendah.includes("duplicate declaration") || rendah.includes("has already been declared")){
    return "Ada nama yang dibuat dua kali di Baris " + baris + ". Ganti salah satu namanya.";
  }
  if(rendah.includes("assignment to constant")){
    return "Kamu ubah nilai const di Baris " + baris + ". Const tidak boleh diubah. Pakai let kalau mau diubah.";
  }
  if(pesan) return pesan + " (Baris " + baris + ")";
  return "Ada yang salah di Baris " + baris + ".";
}
function cekDenganParserBrowser(kode, namaFile){
  if(namaFile.endsWith(".js") || namaFile.endsWith(".mjs")){
    let coba = function(k){
      try{ new Function(k); return null; }catch(e){ return e; }
    };
    let err = coba(kode);
    if(!err) return { aman: true, baris: 0, pesan: "Aman" };
    let pesan = String(err.message || "");
    let ituBukanSalahKamu = pesan.includes("return") || pesan.includes("import") || pesan.includes("await") || pesan.includes("Unexpected token 'export'");
    if(ituBukanSalahKamu){
      let bungkus = "async function __cek__(){\n" + kode.replace(/^import[^;]*;?/gm, "") + "\n}";
      let err2 = coba(bungkus);
      if(!err2) return { aman: true, baris: 0, pesan: "Aman" };
      err = err2;
      pesan = String(err.message || "");
    }
    let baris = 0;
    let kolom = 1;
    let m = pesan.match(/line (\d+)/i);
    if(m) baris = parseInt(m[1], 10);
    if(!baris && err.stack){
      let s = String(err.stack);
      let semua = [...s.matchAll(/:(\d+):(\d+)/g)];
      for(let satu of semua){
        let b = parseInt(satu[1], 10);
        let k = parseInt(satu[2], 10);
        let offset = ukurOffsetBaris();
        let bAsli = b - offset;
        if(bAsli >= 1 && bAsli <= kode.split("\n").length){
          baris = bAsli;
          kolom = k;
          break;
        }
      }
    }
    if(!baris){
      baris = cariBarisDenganPotong(kode, pesan);
    }
    if(!baris) baris = 1;
    if(baris > kode.split("\n").length) baris = kode.split("\n").length;
    pesan = terjemahkanPesanError(pesan, kode, baris);
    return { aman: false, baris: baris, kolom: kolom, pesan: pesan || "Syntax JS salah" };
  }
  if(namaFile.endsWith(".html") || namaFile.endsWith(".htm")){
    try{
      let doc = new DOMParser().parseFromString(kode, "text/html");
      let err = doc.querySelector("parsererror");
      if(err) return { aman: false, baris: 1, pesan: "HTML tidak bisa dibaca browser" };
      let lindung = lindungiTeksDanKomentar(kode).kode;
      let tagPenting = ["div","button","p","span","h1","h2","h3","ul","li","table","form","section","article"];
      for(let tag of tagPenting){
        let buka = (lindung.match(new RegExp("<" + tag + "(\\s|>)", "g")) || []).length;
        let tutup = (lindung.match(new RegExp("</" + tag + ">", "g")) || []).length;
        if(buka > tutup) return { aman: false, baris: kode.split("\n").length, pesan: "Kurang penutup </" + tag + ">" };
      }
      return { aman: true, baris: 0, pesan: "Aman" };
    }catch(e){
      return { aman: false, baris: 1, pesan: e.message || "HTML salah" };
    }
  }
  if(namaFile.endsWith(".css")){
    try{
      if(typeof CSSStyleSheet !== "undefined"){
        let sheet = new CSSStyleSheet();
        sheet.replaceSync(kode);
      }
      return { aman: true, baris: 0, pesan: "Aman" };
    }catch(e){
      if(String(e.message || "").includes("CSSStyleSheet")) return { aman: true, baris: 0, pesan: "Aman" };
      return { aman: false, baris: 1, pesan: e.message || "CSS salah" };
    }
  }
  return null;
}
function cariPeringatanTypo(kode, namaFile){
  if(typeof cariKataDekat !== "function" || typeof kataBetul !== "function") return null;
  let semuaKata = kode.match(/\b[A-Za-z_][A-Za-z0-9_]*\b/g) || [];
  for(let kata of semuaKata){
    if(ituOrangBaik(kata)) continue;
    if(kataBetul(kata, namaFile)) continue;
    let betul = cariKataDekat(kata, namaFile);
    if(betul && betul !== kata){
      let nomorBaris = 1;
      let barisKode = kode.split("\n");
      for(let i=0;i<barisKode.length;i++){
        if(barisKode[i].includes(kata)){ nomorBaris = i+1; break; }
      }
      return { baris: nomorBaris, kataSalah: kata, kataBetul: betul, pesan: "Kemungkinan typo, maksud kamu " + betul + "?" };
    }
  }
  return null;
}
function betulkanTypoDulu(){
  let editor = document.getElementById("codeBos");
  if(!editor) return { diubah: [], kode: "" };
  let kodeAsli = editor.value || "";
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
    for(let kata of semuaKata){
      if(sudah.has(kata)) continue;
      sudah.add(kata);
      if(ituOrangBaik(kata)) continue;
      if(namaKamu.has(kata)) continue;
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
      if(ituOrangBaik(cadangan)) continue;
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
  kode = kembalikanTeksDanKomentar(kode, lindung.simpan);
  return { diubah, kode };
}
function perbaikiSyntax(){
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
  if(App.activeFile && (App.activeFile.endsWith(".js") || App.activeFile.endsWith(".mjs"))){
    let kodeLindung = lindungiTeksDanKomentar(kode).kode;
    let kurangKurung = hitungKurung(kodeLindung,"{","}");
    if(kurangKurung > 0){
      let cobaKode = kode + "\n" + "}".repeat(kurangKurung);
      let hasilCoba = cekDenganParserBrowser(cobaKode, App.activeFile);
      if(hasilCoba && hasilCoba.aman){
        kode = cobaKode;
        diubah.push("tambah " + kurangKurung + " tanda }");
      }
    }
    let kodeLindung2 = lindungiTeksDanKomentar(kode).kode;
    let kurangBuka = hitungKurung(kodeLindung2,"(",")");
    if(kurangBuka > 0){
      let cobaKode2 = kode + ")".repeat(kurangBuka);
      let hasilCoba2 = cekDenganParserBrowser(cobaKode2, App.activeFile);
      if(hasilCoba2 && hasilCoba2.aman){
        kode = cobaKode2;
        diubah.push("tambah " + kurangBuka + " tanda )");
      }
    }
  } else {
    let kodeLindung = lindungiTeksDanKomentar(kode).kode;
    let kurangKurung = hitungKurung(kodeLindung,"{","}");
    if(kurangKurung > 0){ kode += "\n" + "}".repeat(kurangKurung); diubah.push("tambah " + kurangKurung + " tanda }"); }
    let kurangBuka = hitungKurung(kodeLindung,"(",")");
    if(kurangBuka > 0){ kode += ")".repeat(kurangBuka); diubah.push("tambah " + kurangBuka + " tanda )"); }
  }
  if(App.activeFile && App.activeFile.endsWith(".html")){
    let lindungHtml = lindungiTeksDanKomentar(kode).kode;
    let tagPenting = ["div","button","p","span","h1","h2","h3","ul","li","table","form","section","article"];
    for(let tag of tagPenting){
      let buka = (lindungHtml.match(new RegExp("<" + tag + "(\\s|>)", "g")) || []).length;
      let tutup = (lindungHtml.match(new RegExp("</" + tag + ">", "g")) || []).length;
      if(buka > tutup){ kode += "\n" + ("</" + tag + ">").repeat(buka - tutup); diubah.push("tambah " + (buka - tutup) + " penutup </" + tag + ">"); }
    }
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
    if(outputEl) outputEl.textContent = "Sudah diperbaiki ini:\n" + diubah.join("\n") + teksSkor + "\n\nTapi masih ada error lain di Baris " + hasilBaru.baris + ": " + hasilBaru.pesan + "\nIni bukan typo gampang, coba ✨ Perbaiki Kode.";
  }
  if(typeof tampilLayar === "function") tampilLayar('hasil');
}
function betulkanOtomatis(){ return perbaikiSyntax(); }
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
  let hasilParser = cekDenganParserBrowser(kode, namaFile);
  if(hasilParser){
    if(!hasilParser.aman){
      return { aman:false, baris: hasilParser.baris, kolom: 1, kataSalah: "", kataBetul: "", pesan: hasilParser.pesan, contohSalah: "", contohBetul: "", sumber: "parser-browser" };
    }
    let peringatan = cariPeringatanTypo(kode, namaFile);
    if(peringatan){
      return { aman:true, baris: peringatan.baris, kolom: 1, kataSalah: peringatan.kataSalah, kataBetul: peringatan.kataBetul, pesan: "Aman, tapi " + peringatan.pesan, contohSalah: peringatan.kataSalah, contohBetul: peringatan.kataBetul, sumber: "peringatan-typo" };
    }
    if(typeof cekantarfile === "function"){
      let hasilAntar = cekantarfile();
      if(!hasilAntar.aman){
        let e = hasilAntar.errors[0];
        return { aman:false, baris: e.baris || 0, kolom: 1, kataSalah: e.nama || "", kataBetul: "", pesan: e.pesan, contohSalah: "", contohBetul: "", sumber: "antar-file" };
      }
    }
    return { aman:true, baris: 0, kolom: 0, kataSalah: "", kataBetul: "", pesan: "Aman", contohSalah: "", contohBetul: "", sumber: "parser-browser" };
  }
  let kodeLindung = lindungiTeksDanKomentar(kode).kode;
  let bukaKurawal = (kodeLindung.match(/{/g) || []).length;
  let tutupKurawal = (kodeLindung.match(/}/g) || []).length;
  if(bukaKurawal > tutupKurawal){
    return { aman:false, baris: kode.split("\n").length, kolom: 1, kataSalah: "}", kataBetul: "}", pesan: "Kurang tanda } penutup", contohSalah: "{ ... tanpa }", contohBetul: "{ ... }" };
  }
  let buka = (kodeLindung.match(/\(/g) || []).length;
  let tutup = (kodeLindung.match(/\)/g) || []).length;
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
      if(ituOrangBaik(kata)) continue;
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
    if(hasil.sumber === "peringatan-typo"){
      el.textContent = "⚠️ Baris " + hasil.baris + ": " + hasil.pesan;
      el.classList.remove("ok");
      el.classList.add("err");
    } else {
      el.textContent = "✅ Aman";
      el.classList.remove("err");
      el.classList.add("ok");
    }
  } else {
    el.textContent = "❌ Baris " + hasil.baris + ": " + hasil.pesan;
    el.classList.remove("ok");
    el.classList.add("err");
  }
}
function cekSemuaFileSebelumJalan(){
  if(typeof App === "undefined" || !App.files) return { aman: true, file: "", baris: 0, pesan: "Aman" };
  let daftar = Object.keys(App.files);
  for(let nama of daftar){
    if(!nama.endsWith(".js") && !nama.endsWith(".mjs") && !nama.endsWith(".html") && !nama.endsWith(".htm") && !nama.endsWith(".css") && !nama.endsWith(".py")) continue;
    let kode = App.files[nama] || "";
    if(!kode.trim()) continue;
    let hasil = cekDenganParserBrowser(kode, nama);
    if(hasil && !hasil.aman){
      return { aman: false, file: nama, baris: hasil.baris, pesan: hasil.pesan };
    }
    if(typeof cekantarfile === "function"){
      let fileLama = App.activeFile;
      App.activeFile = nama;
      let hasilAntar = cekantarfile();
      App.activeFile = fileLama;
      if(hasilAntar && !hasilAntar.aman){
        let e = hasilAntar.errors[0];
        return { aman: false, file: e.file || nama, baris: e.baris || 0, pesan: e.pesan || "Salah antar file" };
      }
    }
  }
  return { aman: true, file: "", baris: 0, pesan: "Aman" };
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
    App.activeFile = "script.js";
    editor.value = "let a = Number('123');\nli.remove();";
    let t10 = betulkanTypoDulu();
    cek("Number & remove tidak diubah", t10.kode.includes("Number") && t10.kode.includes("remove") ? "ada" : "", "ada");
    App.activeFile = "script.js";
    editor.value = "let teks = 'jangan ubah remove di sini';";
    let t11 = betulkanTypoDulu();
    cek("Teks di dalam kutip tidak diubah", t11.kode, "jangan ubah remove");
    App.activeFile = "script.js";
    editor.value = "function a(){ console.log(1);";
    let p1 = cekSyntax();
    cek("Parser browser tangkap kurang }", String(p1.aman), "false");
    App.activeFile = "script.js";
    editor.value = "let x = 1;";
    let p2 = cekSyntax();
    cek("Parser browser lolos kode benar", String(p2.aman), "true");
    App.activeFile = "script.js";
    editor.value = "return 5;";
    let p3 = cekSyntax();
    cek("Parser browser lolos return di luar", String(p3.aman), "true");
    App.activeFile = "index.html";
    editor.value = "<div><p>Halo";
    let p4 = cekSyntax();
    cek("Parser browser tangkap div kurang tutup", String(p4.aman), "false");
    App.activeFile = "script.js";
    editor.value = "function a(){ console.log(1);";
    let p5 = cekSyntax();
    cek("Pesan error Indonesia, bukan Unexpected", String(p5.pesan).includes("Unexpected") ? "masih Inggris" : "Indonesia", "Indonesia");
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
