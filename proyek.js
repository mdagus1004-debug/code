// ================= proyek.js =================
// File ini yang atur daftar proyek, simpan, buka, backup
// Semua sudah dibetulkan, komentar pakai Bahasa Indonesia

try { App.proyek = JSON.parse(localStorage.getItem("daftar_proyek") || "[]"); } catch(e){ App.proyek = []; }
App.idProyekAktif = localStorage.getItem("id_proyek_aktif") || "";
const MAX_PROYEK = 30;
const MAX_FILE = 20;

function simpanDaftarProyek(){
  try{
    localStorage.setItem("daftar_proyek", JSON.stringify(App.proyek));
    localStorage.setItem("id_proyek_aktif", App.idProyekAktif);
  }catch(e){ alert("Memori HP penuh, hapus 1 proyek lama dulu"); }
}

// Simpan proyek yang sedang dibuka ke dalam daftar
function simpanProyekAktif(){
  if(!App.idProyekAktif) return;
  let editor = document.getElementById("codeBos");
  if(editor && App.activeFile) App.files[App.activeFile] = editor.value;
  let p = App.proyek.find(x => x.id === App.idProyekAktif);
  // Ini sudah betul dari dulu: pakai fotokopi
  if(p){ p.files = JSON.parse(JSON.stringify(App.files)); p.fileAktif = App.activeFile; p.tanggal = new Date().toISOString(); simpanDaftarProyek(); }
}

// PERBAIKAN: Tolak nama proyek yang sama + pakai fotokopi
function buatProyekBaru(nama){
  if(!nama){ nama = prompt("Nama proyek baru, contoh: Toko Online, Game Ular"); if(!nama) return; nama = nama.trim(); }
  if(App.proyek.length >= MAX_PROYEK){ alert("Sudah "+MAX_PROYEK+" proyek, hapus 1 dulu"); return; }
  // PERBAIKAN BARU: kalau nama sudah ada, jangan buat lagi
  if(App.proyek.some(p => p.nama.toLowerCase() === nama.toLowerCase())){
    alert("Proyek " + nama + " sudah ada, ganti namanya dulu");
    return;
  }
  simpanProyekAktif();
  let id = "p_" + Date.now();
  let baru = { id: id, nama: nama, tanggal: new Date().toISOString(), files: { "index.html": "<h1>"+nama+"</h1>\n<p>Mulai buat dengan tombol Buatkan di bawah</p>", "style.css": "body{font-family:sans-serif;padding:20px;}", "script.js": "console.log('jalan');" }, fileAktif: "index.html" };
  App.proyek.push(baru); App.idProyekAktif = id;
  // PERBAIKAN BARU: fotokopi, bukan kertas yang sama
  // Dulu: App.files = baru.files -> 2 nama, 1 kertas, jadi ketimpa
  // Sekarang: fotokopi, jadi 2 kertas beda
  App.files = JSON.parse(JSON.stringify(baru.files));
  App.activeFile = "index.html";
  simpanDaftarProyek(); renderTabs(); renderDaftarProyek(); simpanDB();
  let outputEl = document.getElementById("output");
  if(outputEl) outputEl.textContent = "Proyek baru dibuat: " + nama;
  tampilLayar('hasil');
}

// PERBAIKAN: Buka proyek pakai fotokopi juga
function bukaProyek(id){
  if(id === App.idProyekAktif) return; simpanProyekAktif();
  let p = App.proyek.find(x => x.id === id); if(!p) return;
  App.idProyekAktif = id;
  App.files = JSON.parse(JSON.stringify(p.files));
  App.activeFile = p.fileAktif && p.files[p.fileAktif] ? p.fileAktif : Object.keys(App.files)[0];
  if(typeof diskusiHistory !== "undefined") diskusiHistory = [];
  let diskusiBox = document.getElementById("diskusiBox"); if(diskusiBox) diskusiBox.innerHTML = "";
  if(typeof updateDiskusiInfo === "function") updateDiskusiInfo();
  simpanDaftarProyek(); renderTabs(); renderDaftarProyek(); simpanDB(); jalankan();
  let outputEl = document.getElementById("output");
  if(outputEl) outputEl.textContent = "Dibuka: " + p.nama;
}

function renderDaftarProyek(){
  let box = document.getElementById("daftarProyek"); if(!box) return; box.innerHTML = "";
  App.proyek.forEach(p => {
    // PERBAIKAN: hitung total file, bukan cuma yang terisi, biar kelihatan jumlah sebenarnya
    let jml = Object.keys(p.files || {}).length;
    let jmlTerisi = Object.keys(p.files || {}).filter(k => p.files[k] && p.files[k].trim() !== "").length;
    let b = document.createElement("button");
    b.textContent = (p.id === App.idProyekAktif ? "● " : "") + p.nama + " (" + jmlTerisi + " terisi / " + jml + " file)";
    b.className = p.id === App.idProyekAktif ? "tab active" : "tab";
    b.addEventListener("click", () => bukaProyek(p.id));
    box.appendChild(b);
  });
  let tambah = document.createElement("button"); tambah.textContent = "+ Proyek Baru"; tambah.className = "tab add"; tambah.addEventListener("click", () => buatProyekBaru()); box.appendChild(tambah);
}

// ---------- Simpan ke HP (IndexedDB) ----------
let DB = null; let DB_JANJI = null;
function bukaDB(){ if(DB) return Promise.resolve(DB); if(DB_JANJI) return DB_JANJI; DB_JANJI = new Promise((res, rej)=>{ let req = indexedDB.open("KodingKamuDB", 1); req.onupgradeneeded = ()=>{ if(!req.result.objectStoreNames.contains("files")) req.result.createObjectStore("files"); }; req.onsuccess = ()=>{ DB = req.result; res(DB); }; req.onerror = ()=>rej(req.error); }); return DB_JANJI; }
async function simpanDB(){ try{ let editor = document.getElementById("codeBos"); if(editor && App.activeFile) App.files[App.activeFile] = editor.value; simpanProyekAktif(); let db = await bukaDB(); let tx = db.transaction("files","readwrite"); let store = tx.objectStore("files"); store.put(App.files, "proyek_terakhir"); store.put(App.activeFile, "file_aktif"); }catch(e){} }
async function muatDB(){ try{ let db = await bukaDB(); return await new Promise((res)=>{ let tx = db.transaction("files","readonly"); let req = tx.objectStore("files").get("proyek_terakhir"); req.onsuccess = ()=>res(req.result || null); req.onerror = ()=>res(null); }); }catch(e){ return null; } }
async function muatFileAktifDB(){ try{ let db = await bukaDB(); return await new Promise((res)=>{ let tx = db.transaction("files","readonly"); let req = tx.objectStore("files").get("file_aktif"); req.onsuccess = ()=>res(req.result || null); req.onerror = ()=>res(null); }); }catch(e){ return null; } }
async function hapusSimpanan(){ if(!confirm("Hapus semua simpanan di HP ini? Semua proyek akan hilang.")) return; try{ let db = await bukaDB(); let tx = db.transaction("files","readwrite"); tx.objectStore("files").clear(); }catch(e){} App.proyek = []; App.idProyekAktif = ""; simpanDaftarProyek(); App.files = { "index.html": "<h1>Halo</h1>", "style.css": "body{font-family:sans-serif;padding:20px;}", "script.js": "console.log('jalan');", "data.json": "{}", "README.md": "# Proyek Saya" }; App.activeFile = "index.html"; renderTabs(); renderDaftarProyek(); let outputEl = document.getElementById("output"); if(outputEl) outputEl.textContent = "Simpanan dihapus."; tampilLayar('hasil'); }
window.addEventListener("beforeunload", ()=>{ simpanDB(); });
document.addEventListener("visibilitychange", ()=>{ if(document.hidden) simpanDB(); });

// ---------- Backup ----------
function unduhBackup(){ let editor = document.getElementById("codeBos"); if(editor && App.activeFile) App.files[App.activeFile] = editor.value; simpanProyekAktif(); let data = { tanggal: new Date().toISOString(), proyekAktif: App.idProyekAktif, daftarProyek: App.proyek }; let blob = new Blob([JSON.stringify(data, null, 2)], {type:"application/json"}); let a = document.createElement("a"); a.href = URL.createObjectURL(blob); let t = new Date(); a.download = "backup-semua-proyek-" + t.getFullYear() + "-" + (t.getMonth()+1) + "-" + t.getDate() + ".json"; a.click(); let outputEl = document.getElementById("output"); if(outputEl) outputEl.textContent = "Backup " + App.proyek.length + " proyek diunduh."; tampilLayar('hasil'); }
function pulihkanBackup(file){
  if(!file) return; let reader = new FileReader(); reader.onload = function(){
    try{
      let data = JSON.parse(reader.result);
      if(data.daftarProyek){
        if(!confirm("Ganti semua proyek dengan backup ini? "+data.daftarProyek.length+" proyek")) return;
        App.proyek = data.daftarProyek; App.idProyekAktif = data.proyekAktif || App.proyek[0]?.id || "";
        let p = App.proyek.find(x=>x.id===App.idProyekAktif) || App.proyek[0];
        // PERBAIKAN: fotokopi juga di sini
        if(p){ App.files = JSON.parse(JSON.stringify(p.files)); App.activeFile = p.fileAktif; }
      } else if(data.files){
        if(!confirm("Ganti proyek ini dengan backup lama?")) return;
        App.files = data.files; App.activeFile = data.fileAktif && App.files[data.fileAktif] ? data.fileAktif : Object.keys(App.files)[0];
      } else throw new Error("bukan backup");
      simpanDaftarProyek(); renderTabs(); renderDaftarProyek(); simpanDB();
      let outputEl = document.getElementById("output"); if(outputEl) outputEl.textContent = "Dipulihkan dari backup " + (data.tanggal||""); tampilLayar('hasil');
    }catch(e){ alert("File backup rusak"); }
  }; reader.readAsText(file);
}
async function simpanBackupVersi(){ try{ let editor = document.getElementById("codeBos"); if(editor && App.activeFile) App.files[App.activeFile] = editor.value; simpanProyekAktif(); let db = await bukaDB(); let lama = await new Promise((res)=>{ let tx = db.transaction("files","readonly"); let req = tx.objectStore("files").get("backup_versi"); req.onsuccess = ()=>res(req.result || []); req.onerror = ()=>res([]); }); lama.push({ tanggal: new Date().toISOString(), fileAktif: App.activeFile, files: JSON.parse(JSON.stringify(App.files)) }); if(lama.length > 5) lama = lama.slice(-5); let tx2 = db.transaction("files","readwrite"); tx2.objectStore("files").put(lama, "backup_versi"); }catch(e){} }
async function pulihkanVersiTerakhir(){ try{ let db = await bukaDB(); let versi = await new Promise((res)=>{ let tx = db.transaction("files","readonly"); let req = tx.objectStore("files").get("backup_versi"); req.onsuccess = ()=>res(req.result || []); req.onerror = ()=>res([]); }); if(!versi.length){ alert("Belum ada backup versi"); return; } let terakhir = versi[versi.length-1]; if(!confirm("Pulihkan ke versi " + new Date(terakhir.tanggal).toLocaleString() + "?")) return; App.files = JSON.parse(JSON.stringify(terakhir.files)); App.activeFile = terakhir.fileAktif && App.files[terakhir.fileAktif] ? terakhir.fileAktif : Object.keys(App.files)[0]; renderTabs(); simpanDB(); }catch(e){ alert("Gagal pulihkan versi"); } }

// ---------- Simpan Otomatis ----------
// Cek tiap 5 menit, kalau isi berubah, simpan versi cadangan
setInterval(()=>{ let isiSekarang = JSON.stringify(App.files||{}); if(isiSekarang !== isiTerakhirBackup){ isiTerakhirBackup = isiSekarang; simpanBackupVersi(); } }, 5 * 60 * 1000);
// Simpan proyek aktif tiap 5 detik
setInterval(()=>{ simpanProyekAktif(); }, 5000);
