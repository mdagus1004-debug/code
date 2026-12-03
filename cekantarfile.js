// cekantarfile.js - cek sambungan antar file
// contoh: fungsi dipanggil di script.js tapi definisinya tidak ada di file manapun
// contoh: id="btnmulai" di index.html tapi dipanggil getelementbyid('btnmulaii') di script.js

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
  // cek di index.html: <link href="style.css"> dan <script src="script.js">
  // kalau file itu dipanggil tapi tidak ada di app.files -> tidak nyambung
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
      // buang ?v=123
      panggil = panggil.split("?")[0].split("#")[0];
      if(!panggil) continue;
      // cuma cek file lokal: .css .js .json .png .jpg
      if(!/\.(css|js|json|png|jpg|jpeg|svg|webp)$/.test(panggil)) continue;
      // kalau file tidak ada di proyek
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
  let katadilarang = ["if","for","while","switch","catch","function","return","console","alert","prompt","confirm","print","len","parseint","parsefloat","settimeout","setinterval","fetch","require","import","document","window","math","json","localstorage","getelementbyid","queryselector","addeventlistener","createelement","appendchild"];

  Object.keys(files).forEach(namafile => {
    let kode = files[namafile] || "";
    if(!kode.trim()) return;
    if(namafile.endsWith(".html") || namafile.endsWith(".css") || namafile.endsWith(".json") || namafile.endsWith(".md")) return;

    // cari pola: namafungsi(
    let repanggil = /([A-Za-z_$][\w$]*)\s*\(/g;
    let m;
    let sudahdilaporkan = {};
    while((m = repanggil.exec(kode)) !== null){
      let nama = m[1];
      if(katadilarang.includes(nama.toLowerCase())) continue;
      if(definisi[nama]) continue;
      // kalau definisi tidak ada di file manapun
      if(sudahdilaporkan[nama]) continue;
      sudahdilaporkan[nama] = true;

      // cari barisnya untuk info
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
    let reid = /getelementbyid\s*\(\s*["']([^"']+)["']\s*\)/gi;
    while((m = reid.exec(kode)) !== null){
      let iddicari = m[1];
      if(ids[iddicari]) continue;
      // kalau tidak ada html sama sekali, jangan ribut - mungkin file js murni
      if(Object.keys(ids).length === 0) continue;
      let posisi = kode.slice(0, m.index).split("\n").length;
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
