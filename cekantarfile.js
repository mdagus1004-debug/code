// ================= cekantarfile.js =================
// Job: cek yang hilang ANTAR file.
// Bukan betulkan typo. Itu job error.js.
// Bukan rapikan tampilan. Itu job rapikanKode.
// File ini HANYA pemakai. Pusat data ada di kamus.js.
// Pusat rem teks ada di error.js.

function ambilIdDariHtmlUntukCek(html){
  let hasil = new Set();
  let pola = /id\s*=\s*["']([^"']+)["']/g;
  let m;
  while((m = pola.exec(html)) !== null){
    if(m[1]) hasil.add(m[1]);
  }
  return hasil;
}
function cariBarisDariKataUntukCek(kode, kata){
  let baris = String(kode || "").split("\n");
  for(let i = 0; i < baris.length; i++){
    if(baris[i].includes(kata)) return i + 1;
  }
  return 1;
}
function pakaiRemCek(kode){
  if(typeof lindungiTeksDanKomentar === "function"){
    return lindungiTeksDanKomentar(kode);
  }
  if(typeof window !== "undefined" && typeof window.lindungiTeksDanKomentar === "function"){
    return window.lindungiTeksDanKomentar(kode);
  }
  let strings = [];
  let aman = String(kode || "").replace(/(["'])(?:\\.|(?!\1).)*\1/g, function(m){
    strings.push(m);
    return "___STR" + (strings.length - 1) + "___";
  });
  return { kode: aman, simpan: strings };
}
function buangKomentarUntukCek(kode){
  let hasilRem = pakaiRemCek(kode);
  let aman = hasilRem.kode || hasilRem.aman || "";
  aman = String(aman)
    .replace(/\/\/.*$/gm, "")
    .replace(/\/\*[\s\S]*?\*\//g, "");
  return aman;
}

// Fungsi utama untuk error.js dan app.js. Kembalikan data. Bukan tampilkan.
function cekantarfile(){
  if(typeof App === "undefined" || !App.files) return { aman: true, errors: [] };
  let semuaFile = App.files;
  let namaFiles = Object.keys(semuaFile);
  if(namaFiles.length === 0) return { aman: true, errors: [] };
  let errors = [];
  let definisiFungsi = new Set();
  let definisiId = new Set();
  let fileAda = new Set(namaFiles.map(n => n.toLowerCase()));
  let daftarKamus = [];
  if(typeof DAFTAR_ORANG_BAIK !== "undefined" && Array.isArray(DAFTAR_ORANG_BAIK)){
    daftarKamus = DAFTAR_ORANG_BAIK;
  } else if(typeof window !== "undefined" && Array.isArray(window.DAFTAR_ORANG_BAIK)){
    daftarKamus = window.DAFTAR_ORANG_BAIK;
  } else if(typeof KAMUS !== "undefined" && Array.isArray(KAMUS)){
    daftarKamus = KAMUS;
  }
  daftarKamus.forEach(function(n){ definisiFungsi.add(n); });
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
  for(let nama of namaFiles){
    let isi = semuaFile[nama] || "";
    let bersih = buangKomentarUntukCek(isi);
    let reFunc = /function\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/g;
    let m;
    while((m = reFunc.exec(bersih)) !== null) definisiFungsi.add(m[1]);
    let reArrow = /(?:const|let|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=\s*(?:async\s*)?(?:\(.*?\)\s*=>|function\s*\()/g;
    while((m = reArrow.exec(bersih)) !== null) definisiFungsi.add(m[1]);
    if(nama.toLowerCase().endsWith(".html")){
      let idSet = ambilIdDariHtmlUntukCek(isi);
      idSet.forEach(function(id){ definisiId.add(id); });
    }
  }
  for(let nama of namaFiles){
    let isi = semuaFile[nama] || "";
    let bersih = buangKomentarUntukCek(isi);
    let barisList = bersih.split("\n");
    if(nama.toLowerCase().endsWith(".js")){
      let rePanggil = /([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/g;
      for(let i = 0; i < barisList.length; i++){
        let baris = barisList[i];
        if(/^\s*function\s+/.test(baris)) continue;
        rePanggil.lastIndex = 0;
        let mm;
        while((mm = rePanggil.exec(baris)) !== null){
          let namaFungsi = mm[1];
          if(kataBahasa.has(namaFungsi)) continue;
          if(definisiFungsi.has(namaFungsi)) continue;
          if(["if", "for", "while", "switch", "return", "typeof", "catch", "new"].includes(namaFungsi)) continue;
          errors.push({
            file: nama,
            baris: i + 1,
            nama: namaFungsi,
            pesan: "Function " + namaFungsi + " dipanggil tapi tidak ada definisinya di file manapun. Mungkin salah ketik, atau belum dibuat."
          });
        }
      }
    }
    if(nama.toLowerCase().endsWith(".js") || nama.toLowerCase().endsWith(".html")){
      let reGetId = /getElementById\s*\(\s*["']([^"']+)["']\s*\)/g;
      let mm2;
      while((mm2 = reGetId.exec(isi)) !== null){
        let idDicari = mm2[1];
        if(!definisiId.has(idDicari)){
          errors.push({
            file: nama,
            baris: cariBarisDariKataUntukCek(isi, idDicari),
            nama: idDicari,
            pesan: "Id " + idDicari + " tidak ada di HTML. Di JS kamu pakai getElementById dengan id " + idDicari + ". Tapi di HTML tidak ada id " + idDicari + ". Cek hurufnya. Mungkin salah ketik satu huruf."
          });
        }
      }
      let reQuery = /querySelector\s*\(\s*["']#([^"'\s\.\#\:\[\]]+)["']\s*\)/g;
      let mmQ;
      while((mmQ = reQuery.exec(isi)) !== null){
        let idDicari = mmQ[1];
        if(!definisiId.has(idDicari)){
          errors.push({
            file: nama,
            baris: cariBarisDariKataUntukCek(isi, idDicari),
            nama: idDicari,
            pesan: "Id " + idDicari + " tidak ada di HTML. Di JS kamu pakai querySelector dengan id " + idDicari + ". Tapi di HTML tidak ada id itu."
          });
        }
      }
    }
    if(nama.toLowerCase().endsWith(".html")){
      let reOnclick = /on\w+\s*=\s*["']\s*([A-Za-z_][A-Za-z0-9_]*)\s*\(/g;
      let mmO;
      while((mmO = reOnclick.exec(isi)) !== null){
        let fn = mmO[1];
        if(!definisiFungsi.has(fn)){
          errors.push({
            file: nama,
            baris: cariBarisDariKataUntukCek(isi, fn),
            nama: fn,
            pesan: "Function " + fn + " tidak ada di JS. Di HTML kamu tulis onclick dengan nama " + fn + ". Tapi di JS tidak ada function " + fn + ". Cek hurufnya. Mungkin salah ketik."
          });
        }
      }
      let reSrc = /<script[^>]*src\s*=\s*["']([^"']+)["']/gi;
      let reHref = /<link[^>]*href\s*=\s*["']([^"']+)["']/gi;
      let mm3;
      while((mm3 = reSrc.exec(isi)) !== null){
        let f = mm3[1].trim();
        if(f.startsWith("http") || f.startsWith("//") || f.startsWith("data:")) continue;
        let namaBersih = f.split("/").pop().toLowerCase();
        if(!fileAda.has(namaBersih) && !fileAda.has(f.toLowerCase())){
          errors.push({
            file: nama,
            baris: cariBarisDariKataUntukCek(isi, f),
            nama: f,
            pesan: "File " + f + " tidak ada di proyek. Di HTML kamu tulis script src dengan nama " + f + ". Tapi file itu tidak ada. Cek namanya."
          });
        }
      }
      while((mm3 = reHref.exec(isi)) !== null){
        let f = mm3[1].trim();
        if(f.startsWith("http") || f.startsWith("//") || f.startsWith("data:")) continue;
        if(!f.endsWith(".css")) continue;
        let namaBersih = f.split("/").pop().toLowerCase();
        if(!fileAda.has(namaBersih) && !fileAda.has(f.toLowerCase())){
          errors.push({
            file: nama,
            baris: cariBarisDariKataUntukCek(isi, f),
            nama: f,
            pesan: "File " + f + " tidak ada di proyek. Di HTML kamu tulis link href dengan nama " + f + ". Tapi file itu tidak ada."
          });
        }
      }
    }
  }
  // Hapus duplikat
  let lihat = new Set();
  let bersihErrors = [];
  for(let e of errors){
    let kunci = e.file + "|" + e.baris + "|" + e.nama + "|" + e.pesan;
    if(!lihat.has(kunci)){
      lihat.add(kunci);
      bersihErrors.push(e);
    }
  }
  if(bersihErrors.length === 0) return { aman: true, errors: [] };
  return { aman: false, errors: bersihErrors };
}

// Fungsi untuk tombol. Tampilkan laporan ke output.
function cekAntarFile(){
  if(typeof simpanUndo === "function") simpanUndo();
  let outputEl = document.getElementById("output");
  function tulis(teks){
    if(outputEl) outputEl.textContent = teks;
    if(typeof tampilLayar === "function") tampilLayar('hasil');
  }
  let hasil = cekantarfile();
  let namaFiles = Object.keys(App.files || {});
  if(hasil.aman){
    tulis("✅ Cek antar file lolos.\n\nTotal file dicek: " + namaFiles.length + "\n\nTidak ada fungsi hilang, tidak ada id hilang, tidak ada file hilang.");
  } else {
    let teks = "⚠️ Ditemukan " + hasil.errors.length + " masalah antar file:\n\n";
    hasil.errors.forEach(function(e){
      teks += "❌ [" + e.file + " baris " + e.baris + "] " + e.pesan + "\n";
    });
    teks += "\n---\nTotal file dicek: " + namaFiles.length;
    tulis(teks);
  }
  if(typeof saveEditor === "function") saveEditor();
  if(typeof renderTabs === "function") renderTabs();
  if(typeof simpanDB === "function") simpanDB();
  return hasil;
}
function cekPeringatanIdTidakDipakai(){
  if(typeof App === "undefined" || !App.files) return [];
  let htmlNama = Object.keys(App.files).find(n => n.endsWith(".html") || n.endsWith(".htm"));
  if(!htmlNama) return [];
  let html = App.files[htmlNama] || "";
  let jsGabung = Object.keys(App.files).filter(n => n.endsWith(".js")).map(n => App.files[n] || "").join("\n");
  let cssGabung = Object.keys(App.files).filter(n => n.endsWith(".css")).map(n => App.files[n] || "").join("\n");
  let idHtml = ambilIdDariHtmlUntukCek(html);
  let idDipakai = new Set();
  let pola = /getElementById\s*\(\s*["']([^"']+)["']\s*\)/g;
  let m;
  while((m = pola.exec(jsGabung)) !== null){ if(m[1]) idDipakai.add(m[1]); }
  let peringatan = [];
  idHtml.forEach(function(id){
    if(!idDipakai.has(id) && !cssGabung.includes("#" + id)){
      peringatan.push("Id " + id + " ada di HTML tapi tidak dipakai di JS atau CSS. Tidak apa apa. Tapi kalau seharusnya dipakai. Mungkin kamu lupa tulis kodenya.");
    }
  });
  return peringatan;
}
if(typeof window !== "undefined"){
  window.cekAntarFile = cekAntarFile;
  window.cekantarfile = cekantarfile;
}
