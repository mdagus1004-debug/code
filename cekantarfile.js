// cekantarfile.js - cek sambungan antar file
// contoh: fungsi dipanggil di script.js tapi definisinya tidak ada di file manapun
// contoh: id="btnmulai" di index.html tapi dipanggil getelementbyid('btnmulaii') di script.js

// BARU - Rem 1: Buang komentar & teks, tapi jaga nomor barisnya tetap sama
// Jadi "remove()" di dalam "..." atau // tidak dikira kode
function buangKomentarDanTeks(kode){
  let hasil = "";
  let i = 0;
  while(i < kode.length){
    // komentar // sampai akhir baris
    if(kode[i] === "/" && kode[i+1] === "/"){
      while(i < kode.length && kode[i] !== "\n"){ hasil += " "; i++; }
      continue;
    }
    // komentar /* ... */
    if(kode[i] === "/" && kode[i+1] === "*"){
      hasil += "  "; i += 2;
      while(i < kode.length && !(kode[i] === "*" && kode[i+1] === "/")){
        hasil += (kode[i] === "\n" ? "\n" : " ");
        i++;
      }
      if(i < kode.length){ hasil += "  "; i += 2; }
      continue;
    }
    // teks "..." atau '...' atau `...`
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

function kumpuldefinisi(){
  let definisi = {}; // nama fungsi -> file tempat definisi
  let files = (typeof App !== "undefined" ? App.files : {}) || {};

  Object.keys(files).forEach(namafile => {
    let kode = files[namafile] || "";
    let list = [];

    // js / ts: function hitungtotal() | const hitung = () => | let hitung = function()
    let rejs = /(?:function\s+([A-Za-z_$][\w$]*)\s*\(|(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\(.*?\)|[A-Za-z_$][\w$]*)\s*=>|([A-Za-z_$][\w$]*)\s*:\s*function\s*\()/g;
    let m;
    while((m = rejs.exec(kode)) !== null){
      let nama = m[1] || m[2] || m[3];
      if(nama) list.push(nama);
    }

    // python: def hitung():
    let repy = /^\s*def\s+([A-Za-z_][\w]*)\s*\(/gm;
    while((m = repy.exec(kode)) !== null){
      if(m[1]) list.push(m[1]);
    }

    // php: function hitung()
    let rephp = /function\s+([A-Za-z_][\w]*)\s*\(/g;
    while((m = rephp.exec(kode)) !== null){
      if(m[1]) list.push(m[1]);
    }

    // go / java / c / c++ / rust / ruby: func hitung / void hitung() / fn hitung / def hitung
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
  let ids = {}; // id -> file html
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
  let definisi = kumpuldefinisi();
  let ids = kumpulidhtml();
  let errors = [];

  // 1. cek file yang dipanggil tapi hilang
  errors = errors.concat(kumpulfilecssjsyangdipanggil());

  // 2. cek fungsi yang dipanggil tapi tidak didefinisikan di file manapun
  // BARU - Rem 2: Daftar bawaan lengkap, biar Number(), remove(), dll tidak dianggap error lagi
  let katadilarang = ["if","for","while","switch","catch","function","return","console","alert","prompt","confirm","print","len","parseint","parsefloat","settimeout","setinterval","fetch","require","import","document","window","math","json","localstorage","getelementbyid","queryselector","queryselectorall","addeventlistener","createelement","appendchild",
  // bawaan JS
  "number","string","boolean","array","object","isnan","isfinite","encodeuricomponent","decodeuricomponent",
  // bawaan DOM / browser - yang ada titik di depannya
  "remove","append","prepend","before","after","replacewith","cloneNode","clonenode","removechild","insertbefore","setattribute","getattribute","removeattribute","classlist","innerhtml","textcontent",
  // array & string - yang ada titik di depannya
  "push","pop","shift","unshift","splice","slice","join","split","tostring","tolocalestring","tolowercase","touppercase","trim","trimstart","trimend","includes","indexof","lastindexof","foreach","map","filter","find","findindex","some","every","reduce","sort","reverse","concat","charat","substring","substr","replace","replaceall","match","search","padstart","padend","repeat","startswith","endswith","keys","values","entries","assign","freeze","parse","stringify",
  // console & lain-lain
  "log","warn","error","info","table","clear","time","timeend",
  // python bawaan
  "append","extend","insert","remove","pop","clear","copy","count","index","add","discard","update","get","items","keys","values","open","range","enumerate","zip","sorted","reversed","sum","min","max","abs","round","int","float","str","bool","list","dict","set","tuple"];

  Object.keys(files).forEach(namafile => {
    let kodeAsli = files[namafile] || "";
    if(!kodeAsli.trim()) return;
    if(namafile.endsWith(".html") || namafile.endsWith(".css") || namafile.endsWith(".json") || namafile.endsWith(".md")) return;

    // BARU - pakai kode yang sudah dibersihkan dari komentar & teks untuk cek fungsi
    let kode = buangKomentarDanTeks(kodeAsli);

    // cari pola: namafungsi(
    let repanggil = /([A-Za-z_$][\w$]*)\s*\(/g;
    let m;
    let sudahdilaporkan = {};
    while((m = repanggil.exec(kode)) !== null){
      let nama = m[1];
      if(katadilarang.includes(nama.toLowerCase())) continue;
      if(definisi[nama]) continue;

      // BARU - Rem 3: Kalau ada titik di depannya, itu method, bukan fungsi buatan kamu. Lewati.
      // Contoh: tombol.remove() -> sebelum "remove" ada ".", lewati
      // Contoh: li.appendChild(x) -> sebelum "appendChild" ada ".", lewati
      let sebelum = kode.slice(0, m.index).trimEnd();
      if(sebelum.endsWith(".")) continue;

      // Kalau definisi tidak ada di file manapun
      if(sudahdilaporkan[nama]) continue;
      sudahdilaporkan[nama] = true;

      // cari barisnya untuk info - tetap pakai file yang sama, jadi barisnya betul
      let posisi = kode.slice(0, m.index).split("\n").length;
      errors.push({
        jenis: "fungsi-hilang",
        file: namafile,
        baris: posisi,
        nama: nama,
        pesan: `fungsi "${nama}()" dipanggil di ${namafile} baris ${posisi}, tapi tidak ada definisinya di file manapun. cek ejaan atau buat fungsinya.`
      });
    }

    // 3. cek getelementbyid('xxx') yang id-nya tidak ada di html manapun
    // ini tetap pakai kode asli, karena id ada di dalam "..."
    let reid = /getelementbyid\s*\(\s*["']([^"']+)["']\s*\)/gi;
    while((m = reid.exec(kodeAsli)) !== null){
      let iddicari = m[1];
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

// fungsi bantu untuk dipanggil dari app.js / error.js
function tampilkanerrorantarfile(){
  let hasil = cekantarfile();
  if(hasil.aman) return true;
  let outputel = document.getElementById("output");
  let teks = "❌ tidak nyambung antar file:\n\n" + hasil.errors.map(e => "• " + e.pesan).join("\n");
  if(outputel) outputel.textContent = teks;
  if(typeof tampilLayar === "function") tampilLayar('hasil');
  return false;
}
