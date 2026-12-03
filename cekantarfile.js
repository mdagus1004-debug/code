// cekantarfile.js - cek sambungan antar file
// contoh: fungsi dipanggil di script.js tapi definisinya tidak ada di file manapun
// contoh: id="btnmulai" di index.html tapi dipanggil getelementbyid('btnmulaii') di script.js

// BARU - Rem 1: Buang komentar & teks, tapi jaga nomor barisnya tetap sama
// Jadi "remove()" di dalam "..." atau // tidak dikira kode
function buangKomentarDanTeks(kode){
  let hasil = "";
  let i = 0;
  while(i < kode.length){
    if(kode[i] === "/" && kode[i+1] === "/"){
      while(i < kode.length && kode[i] !== "\n"){ hasil += " "; i++; }
      continue;
    }
    if(kode[i] === "/" && kode[i+1] === "*"){
      hasil += "  "; i += 2;
      while(i < kode.length && !(kode[i] === "*" && kode[i+1] === "/")){
        hasil += (kode[i] === "\n" ? "\n" : " ");
        i++;
      }
      if(i < kode.length){ hasil += "  "; i += 2; }
      continue;
    }
    if(kode[i] === '"' || kode[i] === "'" || kode[i] === "`"){
      let kutip = kode[i];
      hasil += " "; i++;
      while(i < kode.length && kode[i] !== kutip){
        if(kode[i] === "\\" && i+1 < kode.length){ hasil += "  "; i += 2; continue; }
        hasil += (kode[i] === "\n" ? "\n" : " ");
        i++;
      }
      if(i < kode.length){ hasil += " "; i++; }
      continue;
    }
    hasil += kode[i]; i++;
  }
  return hasil;
}

// BARU - Fungsi bawaan aplikasi Koding Kamu, JANGAN dilaporkan hilang
// Ini yang bikin </> Perbaiki Syntax & ✨ Perbaiki Kode tidak kena fitnah
const FUNGSI_APP = new Set([
  // Baru: 2 tombol perbaiki
  "perbaikiSyntax", "perbaikiKode", "perbaikiKodeAI", "perbaikiKodeDenganAI", "mintaPerbaikiKodeAI",
  // Lama: biar tidak error
  "betulkanOtomatis", "betulkan", "betulkanPerFile", "betulkanSemua", "betulkanTypoDulu",
  // Cek & syntax
  "cekSyntax", "cekSyntaxOtomatis", "cekSyntaxManual", "cekantarfile", "tampilkanerrorantarfile",
  "tampilkanStatusSyntax", "tampilkanHasilAI", "tampilkanError",
  // Editor & simpan
  "saveEditor", "simpanDB", "renderTabs", "simpanUndo", "undoEditor", "redoEditor",
  "updateNomorBaris", "onKetik", "autoTutupKurung",
  // Layar & menu
  "tampilLayar", "toggleMenu", "toggleBawah", "tutupKeyboard", "pasangSemuaTombol",
  "pasangEnter", "pasangDiskusiPintar", "scrollDiskusiPintar",
  // AI & diskusi
  "chatAI", "jelaskanKode", "jelaskanError", "tanyaDiskusiError", "kirimDiskusi", "kirimDiskusiJelaskan",
  "kirimDiskusiBuatKode", "kirimDiskusiDenganMode", "tambahBubble", "tambahRiwayat", "baruDiskusi",
  "updateDiskusiInfo", "pilihModel", "stopAI", "panggilBackend", "getBackend", "getJatah", "tambahJatah",
  "perintahTukang", "ambilKodeDariTeks", "pakaiHasilAI", "salinHasilAI",
  // Terjemah & jalan
  "terjemahkanKe", "terjemahkanDariDropdown", "terjemahkan", "jalankan", "jalankanDiHP",
  "jalankanDiRender", "jalankanKodeHP", "jalankanPythonHP", "tesSemua", "tesSemuaLokal", "tesSemuaLokal",
  // File & proyek
  "gantiProyek", "buatProyekBaru", "salinKode", "salinSemuaFile", "bersihkan", "cariDiFile",
  "kembalikanFileTerhapus", "bagikan", "salinLink", "unduhBackup", "pulihkanBackup",
  "download", "pulihkanVersiTerakhir", "hapusSimpanan", "gantiMode", "ubahUkuran",
  "layarPenuh", "installPWA", "rapikanKode", "pakaiTemplate5",
  // Gambar
  "pilihGambar", "hapusGambar",
  // Kamus & lindung
  "kataOrangBaik", "kataBetul", "cariKataDekat", "lindungiTeksDanKomentar", "kembalikanTeksDanKomentar",
  "ituOrangBaik", "buangKomentarDanTeks", "kumpuldefinisi", "kumpulidhtml", "kumpulfilecssjsyangdipanggil",
  "regexKata", "hitungKurung"
]);

function kumpuldefinisi(){
  let definisi = {};
  let files = (typeof App !== "undefined" ? App.files : {}) || {};
  Object.keys(files).forEach(namafile => {
    let kode = files[namafile] || "";
    let list = [];
    let rejs = /(?:function\s+([A-Za-z_$][\w$]*)\s*\(|(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\(.*?\)|[A-Za-z_$][\w$]*)\s*=>|([A-Za-z_$][\w$]*)\s*:\s*function\s*\()/g;
    let m;
    while((m = rejs.exec(kode)) !== null){
      let nama = m[1] || m[2] || m[3];
      if(nama) list.push(nama);
    }
    let repy = /^\s*def\s+([A-Za-z_][\w]*)\s*\(/gm;
    while((m = repy.exec(kode)) !== null){
      if(m[1]) list.push(m[1]);
    }
    let rephp = /function\s+([A-Za-z_][\w]*)\s*\(/g;
    while((m = rephp.exec(kode)) !== null){
      if(m[1]) list.push(m[1]);
    }
    let relain = /(?:func\s+([A-Za-z_][\w]*)\s*\(|(?:void|int|String|public|private|static)\s+([A-Za-z_][\w]*)\s*\(|fn\s+([A-Za-z_][\w]*)\s*\(|def\s+([A-Za-z_][\w]*)\s*[\(\;])/g;
    while((m = relain.exec(kode)) !== null){
      let nama = m[1] || m[2] || m[3] || m[4];
      if(nama) list.push(nama);
    }
    list.forEach(n => { if(!definisi[n]) definisi[n] = namafile; });
  });
  return definisi;
}

function kumpulidhtml(){
  let ids = {};
  let files = (typeof App !== "undefined" ? App.files : {}) || {};
  Object.keys(files).forEach(namafile => {
    if(!namafile.endsWith(".html")) return;
    let kode = files[namafile] || "";
    let re = /id\s*=\s*["']([^"']+)["']/g;
    let m;
    while((m = re.exec(kode)) !== null){
      if(m[1]) ids[m[1]] = namafile;
    }
  });
  return ids;
}

function kumpulfilecssjsyangdipanggil(){
  let error = [];
  let files = (typeof App !== "undefined" ? App.files : {}) || {};
  Object.keys(files).forEach(namafile => {
    if(!namafile.endsWith(".html")) return;
    let kode = files[namafile] || "";
    let re = /(?:href|src)\s*=\s*["']([^"':]+)["']/g;
    let m;
    while((m = re.exec(kode)) !== null){
      let panggil = m[1].trim();
      if(!panggil) continue;
      if(panggil.startsWith("http") || panggil.startsWith("//") || panggil.startsWith("data:") || panggil.startsWith("#")) continue;
      panggil = panggil.split("?")[0].split("#")[0];
      if(!panggil) continue;
      if(!/\.(css|js|json|png|jpg|jpeg|svg|webp)$/.test(panggil)) continue;
      if(!files[panggil] && !files[panggil.split("/").pop()]){
        error.push({
          jenis: "file-hilang",
          file: namafile,
          pesan: `file "${panggil}" dipanggil di ${namafile} tapi tidak ada di proyek. buat file itu atau betulkan namanya.`
        });
      }
    }
  });
  return error;
}

function cekantarfile(){
  let files = (typeof App !== "undefined" ? App.files : {}) || {};
  // BARU - Sinkronkan dulu isi editor yang sedang dibuka, biar cek pakai kode terbaru
  try{
    let ed = document.getElementById("codeBos");
    if(ed && typeof App !== "undefined" && App.activeFile && files[App.activeFile] !== undefined){
      files[App.activeFile] = ed.value;
    }
  }catch(e){}
  let definisi = kumpuldefinisi();
  let ids = kumpulidhtml();
  let errors = [];
  errors = errors.concat(kumpulfilecssjsyangdipanggil());
  Object.keys(files).forEach(namafile => {
    let kodeAsli = files[namafile] || "";
    if(!kodeAsli.trim()) return;
    if(namafile.endsWith(".html") || namafile.endsWith(".css") || namafile.endsWith(".json") || namafile.endsWith(".md")) return;
    let kode = buangKomentarDanTeks(kodeAsli);
    let repanggil = /([A-Za-z_$][\w$]*)\s*\(/g;
    let m;
    let sudahdilaporkan = {};
    while((m = repanggil.exec(kode)) !== null){
      let nama = m[1];
      if(typeof kataOrangBaik === "function" && kataOrangBaik(nama)) continue;
      // BARU - Kalau fungsi bawaan aplikasi, lewati. Jangan dilaporkan hilang.
      if(FUNGSI_APP.has(nama)) continue;
      if(definisi[nama]) continue;
      let sebelum = kode.slice(0, m.index).trimEnd();
      if(sebelum.endsWith(".")) continue;
      if(sudahdilaporkan[nama]) continue;
      sudahdilaporkan[nama] = true;
      let posisi = kode.slice(0, m.index).split("\n").length;
      errors.push({
        jenis: "fungsi-hilang",
        file: namafile,
        baris: posisi,
        nama: nama,
        pesan: `fungsi "${nama}()" dipanggil di ${namafile} baris ${posisi}, tapi tidak ada definisinya di file manapun. cek ejaan atau buat fungsinya.`
      });
    }
    let reid = /getelementbyid\s*\(\s*["']([^"']+)["']\s*\)/gi;
    while((m = reid.exec(kodeAsli)) !== null){
      let iddicari = m[1];
      // BARU - ID bawaan aplikasi (tombol Perbaiki dll) jangan dilaporkan hilang
      if(["btnPerbaikiSyntax","btnPerbaikiKode","btnPerbaikiSyntaxMenu","btnPerbaikiKodeMenu","btnPerbaikiSyntaxHasil","btnPerbaikiKodeHasil","btnBetulkan","btnBetulkanMenu","btnBetulkanHasil","codeBos","output","diskusiBox","diskusiInput","chatInput"].includes(iddicari)) continue;
      if(ids[iddicari]) continue;
      if(Object.keys(ids).length === 0) continue;
      let posisi = kodeAsli.slice(0, m.index).split("\n").length;
      errors.push({
        jenis: "id-hilang",
        file: namafile,
        baris: posisi,
        nama: iddicari,
        pesan: `id "${iddicari}" dicari di ${namafile} baris ${posisi}, tapi tidak ada id="${iddicari}" di file html manapun. cek ejaan id-nya.`
      });
    }
  });
  return { aman: errors.length === 0, errors: errors };
}

function tampilkanerrorantarfile(){
  let hasil = cekantarfile();
  if(hasil.aman) return true;
  let outputel = document.getElementById("output");
  let teks = "❌ tidak nyambung antar file:\n\n" + hasil.errors.map(e => "• " + e.pesan).join("\n");
  if(outputel) outputel.textContent = teks;
  if(typeof tampilLayar === "function") tampilLayar('hasil');
  return false;
}
