// === PROYEK.JS - CUMA URUS PROYEK + FILE + SIMPAN + BACKUP ===
// CATATAN: fileTerhapusTerakhir & isiTerakhirBackup sudah dibuat di app.js, jangan dibuat lagi di sini, nanti dobel dan error
let DAFTAR_PROYEK = [];
try { DAFTAR_PROYEK = JSON.parse(localStorage.getItem("daftar_proyek") || "[]"); } catch(e){ DAFTAR_PROYEK = []; }
let ID_PROYEK_AKTIF = localStorage.getItem("id_proyek_aktif") || "";
const MAX_PROYEK = 30;
const MAX_FILE = 20;

function simpanDaftarProyek(){
  try{
    localStorage.setItem("daftar_proyek", JSON.stringify(DAFTAR_PROYEK));
    localStorage.setItem("id_proyek_aktif", ID_PROYEK_AKTIF);
  }catch(e){ alert("Memori HP penuh, hapus 1 proyek lama dulu"); }
}
function simpanProyekAktif(){
  if(!ID_PROYEK_AKTIF) return;
  let editor = document.getElementById("codeBos");
  if(editor && window.activeFile) window.FILES[window.activeFile] = editor.value;
  let p = DAFTAR_PROYEK.find(x => x.id === ID_PROYEK_AKTIF);
  if(p){ p.files = JSON.parse(JSON.stringify(window.FILES)); p.fileAktif = window.activeFile; p.tanggal = new Date().toISOString(); simpanDaftarProyek(); }
}
function buatProyekBaru(nama){
  if(!nama){ nama = prompt("Nama proyek baru, contoh: Toko Online, Game Ular"); if(!nama) return; nama = nama.trim(); }
  if(DAFTAR_PROYEK.length >= MAX_PROYEK){ alert("Sudah "+MAX_PROYEK+" proyek, hapus 1 dulu"); return; }
  simpanProyekAktif();
  let id = "p_" + Date.now();
  let baru = { id: id, nama: nama, tanggal: new Date().toISOString(), files: { "index.html": "<h1>"+nama+"</h1>\n<p>Mulai buat dengan tombol Buatkan di bawah</p>", "style.css": "body{font-family:sans-serif;padding:20px;}", "script.js": "console.log('jalan');" }, fileAktif: "index.html" };
  DAFTAR_PROYEK.push(baru); ID_PROYEK_AKTIF = id; window.FILES = baru.files; window.activeFile = "index.html";
  simpanDaftarProyek(); renderTabs(); renderDaftarProyek(); simpanDB();
  let outputEl = document.getElementById("output");
  if(outputEl) outputEl.textContent = "Proyek baru dibuat: " + nama;
  tampilLayar('hasil');
}
function bukaProyek(id){
  if(id === ID_PROYEK_AKTIF) return; simpanProyekAktif();
  let p = DAFTAR_PROYEK.find(x => x.id === id); if(!p) return;
  ID_PROYEK_AKTIF = id; window.FILES = p.files; window.activeFile = p.fileAktif && p.files[p.fileAktif] ? p.fileAktif : Object.keys(window.FILES)[0];
  if(typeof diskusiHistory !== "undefined") diskusiHistory = [];
  let diskusiBox = document.getElementById("diskusiBox"); if(diskusiBox) diskusiBox.innerHTML = "";
  if(typeof updateDiskusiInfo === "function") updateDiskusiInfo();
  simpanDaftarProyek(); renderTabs(); renderDaftarProyek(); simpanDB(); jalankan();
  let outputEl = document.getElementById("output");
  if(outputEl) outputEl.textContent = "Dibuka: " + p.nama;
}
function renderDaftarProyek(){
  let box = document.getElementById("daftarProyek"); if(!box) return; box.innerHTML = "";
  DAFTAR_PROYEK.forEach(p => {
    let jml = Object.keys(p.files || {}).filter(k => p.files[k] && p.files[k].trim() !== "").length;
    let b = document.createElement("button"); b.textContent = (p.id === ID_PROYEK_AKTIF ? "● " : "") + p.nama + " (" + jml + " file)"; b.className = p.id === ID_PROYEK_AKTIF ? "tab active" : "tab"; b.onclick = () => bukaProyek(p.id);
    box.appendChild(b);
  });
  let tambah = document.createElement("button"); tambah.textContent = "+ Proyek Baru"; tambah.className = "tab add"; tambah.onclick = () => buatProyekBaru(); box.appendChild(tambah);
}
// --- DATABASE ---
let DB = null; let DB_JANJI = null;
function bukaDB(){ if(DB) return Promise.resolve(DB); if(DB_JANJI) return DB_JANJI; DB_JANJI = new Promise((res, rej)=>{ let req = indexedDB.open("KodingKamuDB", 1); req.onupgradeneeded = ()=>{ if(!req.result.objectStoreNames.contains("files")) req.result.createObjectStore("files"); }; req.onsuccess = ()=>{ DB = req.result; res(DB); }; req.onerror = ()=>rej(req.error); }); return DB_JANJI; }
async function simpanDB(){ try{ let editor = document.getElementById("codeBos"); if(editor && window.activeFile) window.FILES[window.activeFile] = editor.value; simpanProyekAktif(); let db = await bukaDB(); let tx = db.transaction("files","readwrite"); let store = tx.objectStore("files"); store.put(window.FILES, "proyek_terakhir"); store.put(window.activeFile, "file_aktif"); }catch(e){} }
async function muatDB(){ try{ let db = await bukaDB(); return await new Promise((res)=>{ let tx = db.transaction("files","readonly"); let req = tx.objectStore("files").get("proyek_terakhir"); req.onsuccess = ()=>res(req.result || null); req.onerror = ()=>res(null); }); }catch(e){ return null; } }
async function muatFileAktifDB(){ try{ let db = await bukaDB(); return await new Promise((res)=>{ let tx = db.transaction("files","readonly"); let req = tx.objectStore("files").get("file_aktif"); req.onsuccess = ()=>res(req.result || null); req.onerror = ()=>res(null); }); }catch(e){ return null; } }
async function hapusSimpanan(){ if(!confirm("Hapus semua simpanan di HP ini? Semua proyek akan hilang.")) return; try{ let db = await bukaDB(); let tx = db.transaction("files","readwrite"); tx.objectStore("files").clear(); }catch(e){} DAFTAR_PROYEK = []; ID_PROYEK_AKTIF = ""; simpanDaftarProyek(); window.FILES = { "index.html": "<h1>Halo</h1>", "style.css": "body{font-family:sans-serif;padding:20px;}", "script.js": "console.log('jalan');", "data.json": "{}", "README.md": "# Proyek Saya" }; window.activeFile = "index.html"; renderTabs(); renderDaftarProyek(); let outputEl = document.getElementById("output"); if(outputEl) outputEl.textContent = "Simpanan dihapus."; tampilLayar('hasil'); }
window.addEventListener("beforeunload", ()=>{ simpanDB(); });
document.addEventListener("visibilitychange", ()=>{ if(document.hidden) simpanDB(); });
// --- BACKUP ---
function unduhBackup(){ let editor = document.getElementById("codeBos"); if(editor && window.activeFile) window.FILES[window.activeFile] = editor.value; simpanProyekAktif(); let data = { tanggal: new Date().toISOString(), proyekAktif: ID_PROYEK_AKTIF, daftarProyek: DAFTAR_PROYEK }; let blob = new Blob([JSON.stringify(data, null, 2)], {type:"application/json"}); let a = document.createElement("a"); a.href = URL.createObjectURL(blob); let t = new Date(); a.download = "backup-semua-proyek-" + t.getFullYear() + "-" + (t.getMonth()+1) + "-" + t.getDate() + ".json"; a.click(); let outputEl = document.getElementById("output"); if(outputEl) outputEl.textContent = "Backup " + DAFTAR_PROYEK.length + " proyek diunduh."; tampilLayar('hasil'); }
function pulihkanBackup(file){ if(!file) return; let reader = new FileReader(); reader.onload = function(){ try{ let data = JSON.parse(reader.result); if(data.daftarProyek){ if(!confirm("Ganti semua proyek dengan backup ini? "+data.daftarProyek.length+" proyek")) return; DAFTAR_PROYEK = data.daftarProyek; ID_PROYEK_AKTIF = data.proyekAktif || DAFTAR_PROYEK[0]?.id || ""; let p = DAFTAR_PROYEK.find(x=>x.id===ID_PROYEK_AKTIF) || DAFTAR_PROYEK[0]; if(p){ window.FILES = p.files; window.activeFile = p.fileAktif; } } else if(data.files){ if(!confirm("Ganti proyek ini dengan backup lama?")) return; window.FILES = data.files; window.activeFile = data.fileAktif && window.FILES[data.fileAktif] ? data.fileAktif : Object.keys(window.FILES)[0]; } else throw new Error("bukan backup"); simpanDaftarProyek(); renderTabs(); renderDaftarProyek(); simpanDB(); let outputEl = document.getElementById("output"); if(outputEl) outputEl.textContent = "Dipulihkan dari backup " + (data.tanggal||""); tampilLayar('hasil'); }catch(e){ alert("File backup rusak"); } }; reader.readAsText(file); }
async function simpanBackupVersi(){ try{ let editor = document.getElementById("codeBos"); if(editor && window.activeFile) window.FILES[window.activeFile] = editor.value; simpanProyekAktif(); let db = await bukaDB(); let lama = await new Promise((res)=>{ let tx = db.transaction("files","readonly"); let req = tx.objectStore("files").get("backup_versi"); req.onsuccess = ()=>res(req.result || []); req.onerror = ()=>res([]); }); lama.push({ tanggal: new Date().toISOString(), fileAktif: window.activeFile, files: JSON.parse(JSON.stringify(window.FILES)) }); if(lama.length > 5) lama = lama.slice(-5); let tx2 = db.transaction("files","readwrite"); tx2.objectStore("files").put(lama, "backup_versi"); }catch(e){} }
async function pulihkanVersiTerakhir(){ try{ let db = await bukaDB(); let versi = await new Promise((res)=>{ let tx = db.transaction("files","readonly"); let req = tx.objectStore("files").get("backup_versi"); req.onsuccess = ()=>res(req.result || []); req.onerror = ()=>res([]); }); if(!versi.length){ alert("Belum ada backup versi"); return; } let terakhir = versi[versi.length-1]; if(!confirm("Pulihkan ke versi " + new Date(terakhir.tanggal).toLocaleString() + "?")) return; window.FILES = terakhir.files; window.activeFile = terakhir.fileAktif && window.FILES[terakhir.fileAktif] ? terakhir.fileAktif : Object.keys(window.FILES)[0]; renderTabs(); simpanDB(); }catch(e){ alert("Gagal pulihkan versi"); } }
setInterval(()=>{ let isiSekarang = JSON.stringify(window.FILES||{}); if(isiSekarang !== isiTerakhirBackup){ isiTerakhirBackup = isiSekarang; simpanBackupVersi(); } }, 5 * 60 * 1000);
setInterval(()=>{ simpanProyekAktif(); }, 5000);
