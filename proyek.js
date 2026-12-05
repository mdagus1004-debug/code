// ================= proyek.js - FIXED 1-4 + FIX MACET + BAHASA + FIX DOBEL + FIX 13 MESIN =================
// FIX 13 MESIN: fileDefault cuma 3 file, biar raport bersih. simpanProyekAktif jaga App.files = proyek aktif saja.
try { App.proyek = JSON.parse(localStorage.getItem("daftar_proyek") || "[]"); } catch(e){ App.proyek = []; }
try { App.sampah = JSON.parse(localStorage.getItem("tong_sampah") || "[]"); } catch(e){ App.sampah = []; }
try { App.sampahFile = JSON.parse(localStorage.getItem("tong_sampah_file") || "[]"); } catch(e){ App.sampahFile = []; }
try { App.commitList = JSON.parse(localStorage.getItem("mavix_commit") || "[]"); } catch(e){ App.commitList = []; }
try { App.catatanList = JSON.parse(localStorage.getItem("mavix_catatan") || "[]"); } catch(e){ App.catatanList = []; }
App.idProyekAktif = localStorage.getItem("id_proyek_aktif") || "";
var MAX_PROYEK = 30;
var MAX_FILE = 20;
var HARI_SAMPAH = 30;
var FILE_KUNCI = "index.html";
var DB_NAMA_BARU = "MavixDB";
var DB_NAMA_LAMA = "KodingKamuDB";
var isiTerakhirBackup = "";
try{ isiTerakhirBackup = JSON.stringify(App.files || {}); }catch(e){ isiTerakhirBackup = ""; }
var sedangSimpan = false;
var sedangModePintar = false;
function fileDefault(nama){
  return {
    "index.html": "<h1>"+nama+"</h1>\n<p>Mulai buat dengan tombol Buatkan di bawah</p>\n<link rel=\"stylesheet\" href=\"style.css\">\n<script src=\"script.js\"></script>",
    "style.css": "body{font-family:sans-serif;padding:20px;}",
    "script.js": "console.log('jalan');"
  };
}
// === BAHASA PROYEK - hitung dari total huruf, kayak GitHub ===
function bahasaDariFile(namaFile){
  var n = String(namaFile||"").toLowerCase();
  if(n.endsWith(".js") || n.endsWith(".mjs") || n.endsWith(".cjs")) return "JavaScript";
  if(n.endsWith(".html") || n.endsWith(".htm")) return "HTML";
  if(n.endsWith(".css")) return "CSS";
  if(n.endsWith(".json")) return "JSON";
  if(n.endsWith(".md")) return "Markdown";
  if(n.endsWith(".py")) return "Python";
  if(n.endsWith(".php")) return "PHP";
  if(n.endsWith(".java")) return "Java";
  if(n.endsWith(".cpp") || n.endsWith(".c") || n.endsWith(".h")) return "C/C++";
  if(n.endsWith(".go")) return "Go";
  if(n.endsWith(".rb")) return "Ruby";
  if(n.endsWith(".lua")) return "Lua";
  if(n.endsWith(".ts")) return "TypeScript";
  if(n.endsWith(".txt")) return "Text";
  return "Lainnya";
}
function warnaBahasa(bahasa){
  var w = {"JavaScript":"#f1e05a","HTML":"#e34c26","CSS":"#563d7c","JSON":"#8a8a8a","Markdown":"#083fa1","Python":"#3572A5","PHP":"#4F5D95","Java":"#b07219","C/C++":"#f34b7d","Go":"#00ADD8","Ruby":"#701516","Lua":"#000080","TypeScript":"#2b7489","Text":"#cccccc","Lainnya":"#999999"};
  return w[bahasa] || "#999999";
}
function hitungBahasaProyek(files){
  var total = 0; var perBahasa = {};
  Object.keys(files||{}).forEach(function(k){
    var isi = files[k] || "";
    var b = bahasaDariFile(k);
    perBahasa[b] = (perBahasa[b] || 0) + isi.length;
    total += isi.length;
  });
  if(!total) return [];
  return Object.keys(perBahasa).map(function(b){
    return { bahasa: b, warna: warnaBahasa(b), persen: Math.round(perBahasa[b]/total*100), huruf: perBahasa[b] };
  }).sort(function(a,b){ return b.persen - a.persen; });
}
function htmlBarBahasa(files){
  var data = hitungBahasaProyek(files);
  if(!data.length) return "<div style='font-size:12px;color:#888'>Belum ada file</div>";
  var bar = data.map(function(d){ return "<div style='width:"+d.persen+"%;background:"+d.warna+";height:100%'></div>"; }).join("");
  var label = data.map(function(d){ return "<span style='font-size:12px;display:inline-flex;align-items:center;gap:5px;margin:0 10px 4px 0'><span style='width:10px;height:10px;border-radius:50%;background:"+d.warna+";display:inline-block'></span>"+d.bahasa+" <b>"+d.persen+"%</b></span>"; }).join("");
  return "<div style='display:flex;height:10px;border-radius:99px;overflow:hidden;background:#eee;margin:8px 0'>"+bar+"</div><div style='display:flex;flex-wrap:wrap'>"+label+"</div>";
}
function simpanDaftarProyek(){
  try{
    localStorage.setItem("daftar_proyek", JSON.stringify(App.proyek));
    localStorage.setItem("id_proyek_aktif", App.idProyekAktif);
    localStorage.setItem("tong_sampah", JSON.stringify(App.sampah || []));
    localStorage.setItem("tong_sampah_file", JSON.stringify(App.sampahFile || []));
    localStorage.setItem("mavix_commit", JSON.stringify(App.commitList || []));
    localStorage.setItem("mavix_catatan", JSON.stringify(App.catatanList || []));
  }catch(e){ alert("Memori penuh, hapus 1 proyek dulu"); }
}
function bersihkanSampahLama(){
  let sekarang = Date.now();
  let batas = HARI_SAMPAH * 24 * 60 * 60 * 1000;
  if(App.sampah) App.sampah = App.sampah.filter(s => sekarang - new Date(s.tanggalHapus).getTime() < batas);
  if(App.sampahFile) App.sampahFile = App.sampahFile.filter(s => sekarang - new Date(s.tanggalHapus).getTime() < batas);
  simpanDaftarProyek();
}
bersihkanSampahLama();
function simpanProyekAktif(){
  if(!App || !App.files) return;
  if(!App.idProyekAktif) return;
  if(sedangSimpan) return;
  sedangSimpan = true;
  try{
    let editor = document.getElementById("codeBos");
    if(editor && App.activeFile) App.files[App.activeFile] = editor.value;
    let p = App.proyek.find(x => x.id === App.idProyekAktif);
    if(p){ p.files = JSON.parse(JSON.stringify(App.files)); p.fileAktif = App.activeFile; p.tanggal = new Date().toISOString(); simpanDaftarProyek(); }
  }finally{ sedangSimpan = false; }
}
// FIX 13 MESIN: pastikan App.files = proyek aktif sebelum dikirim ke 13 Mesin
function siapkanProyekUntuk13Mesin(){
  simpanProyekAktif();
  return JSON.parse(JSON.stringify(App.files || {}));
}
function cekBatasFile(){
  let jml = Object.keys(App.files || {}).length;
  if(jml >= MAX_FILE){ alert("Sudah "+MAX_FILE+" file, hapus 1 file dulu"); return false; }
  return true;
}
function bisaTambahFile(){ return cekBatasFile(); }
function bisaHapusFile(namaFile){ return namaFile !== FILE_KUNCI; }
function gantiNamaProyek(id){
  if(!id) id = App.idProyekAktif;
  let p = App.proyek.find(x => x.id === id); if(!p) return;
  let baru = prompt("Nama baru untuk proyek "+p.nama, p.nama);
  if(!baru) return; baru = baru.trim(); if(!baru) return;
  if(App.proyek.some(x => x.id !== id && x.nama.toLowerCase() === baru.toLowerCase())){ alert("Nama "+baru+" sudah ada"); return; }
  p.nama = baru;
  simpanDaftarProyek(); renderTabs(); renderDaftarProyek();
  let o = document.getElementById("output");
  if(o) o.textContent = "Proyek diganti jadi: " + baru;
}
function gantiNamaFile(namaLama){
  if(!namaLama) namaLama = App.activeFile;
  if(!App.files[namaLama]) return;
  let baru = prompt("Nama baru untuk "+namaLama, namaLama);
  if(!baru) return; baru = baru.trim();
  if(!baru || !baru.includes(".")){ alert("Harus ada titiknya, contoh: main.js"); return; }
  if(baru in App.files){ alert("Nama "+baru+" sudah dipakai"); return; }
  if(namaLama === FILE_KUNCI && baru !== FILE_KUNCI){
    if(!confirm("Kamu yakin ganti index.html jadi "+baru+"?\nNanti Preview tidak jalan kalau tidak ada index.html.")) return;
  }
  let editor = document.getElementById("codeBos");
  if(editor && App.activeFile) App.files[App.activeFile] = editor.value;
  App.files[baru] = App.files[namaLama];
  delete App.files[namaLama];
  if(App.activeFile === namaLama) App.activeFile = baru;
  isiTerakhirBackup = JSON.stringify(App.files);
  simpanProyekAktif(); simpanDaftarProyek(); renderTabs(); renderDaftarProyek(); simpanDB();
}
function buatProyekBaru(nama){
  if(!nama){ nama = prompt("Nama proyek baru"); if(!nama) return; nama = nama.trim(); }
  if(App.proyek.length >= MAX_PROYEK){ alert("Sudah "+MAX_PROYEK+" proyek, hapus 1 dulu"); return; }
  if(App.proyek.some(p => p.nama.toLowerCase() === nama.toLowerCase())){ alert("Proyek "+nama+" sudah ada"); return; }
  simpanProyekAktif();
  let id = "p_" + Date.now();
  let baru = { id: id, nama: nama, tanggal: new Date().toISOString(), files: fileDefault(nama), fileAktif: "index.html" };
  App.proyek.push(baru); App.idProyekAktif = id;
  App.files = JSON.parse(JSON.stringify(baru.files));
  App.activeFile = "index.html";
  isiTerakhirBackup = JSON.stringify(App.files);
  simpanDaftarProyek(); renderTabs(); renderDaftarProyek(); simpanDB();
  let outputEl = document.getElementById("output");
  if(outputEl) outputEl.textContent = "Proyek baru: " + nama;
  tampilLayar('hasil');
}
function bukaProyek(id){
  if(id === App.idProyekAktif){
    try{
      let p = App.proyek.find(x => x.id === id);
      if(p){
        App.files = JSON.parse(JSON.stringify(p.files || {}));
        App.activeFile = p.fileAktif && App.files[p.fileAktif] ? p.fileAktif : Object.keys(App.files)[0];
      }
      if(typeof renderTabs === "function") renderTabs();
      if(typeof tampilLayar === "function") tampilLayar('kode');
    }catch(e){}
    return;
  }
  simpanProyekAktif();
  let p = App.proyek.find(x => x.id === id); if(!p) return;
  App.idProyekAktif = id;
  App.files = JSON.parse(JSON.stringify(p.files));
  App.activeFile = p.fileAktif && p.files[p.fileAktif] ? p.fileAktif : Object.keys(App.files)[0];
  isiTerakhirBackup = JSON.stringify(App.files);
  if(typeof diskusiHistory !== "undefined") diskusiHistory = [];
  let diskusiBox = document.getElementById("diskusiBox"); if(diskusiBox) diskusiBox.innerHTML = "";
  if(typeof updateDiskusiInfo === "function") updateDiskusiInfo();
  simpanDaftarProyek(); renderTabs(); renderDaftarProyek(); simpanDB();
  let outputEl = document.getElementById("output");
  if(outputEl) outputEl.textContent = "Dibuka: " + p.nama;
  tampilLayar('kode');
  setTimeout(function(){ modePintarDariFile(App.activeFile); }, 300);
}
function pindahProyek(id){ bukaProyek(id); }
function simpanCommit(){
  let editor = document.getElementById("codeBos");
  if(editor && App.activeFile) App.files[App.activeFile] = editor.value;
  let pesan = prompt("Apa yang kamu ubah? Contoh: Tambah tombol diskon");
  if(!pesan) return; pesan = pesan.trim(); if(!pesan) return;
  App.commitList = App.commitList || [];
  App.commitList.push({ id: "c_" + Date.now(), proyekId: App.idProyekAktif, proyekNama: (App.proyek.find(x => x.id === App.idProyekAktif) || {}).nama || "Proyek", pesan: pesan, tanggal: new Date().toISOString(), fileAktif: App.activeFile, files: JSON.parse(JSON.stringify(App.files)) });
  if(App.commitList.length > 50) App.commitList = App.commitList.slice(-50);
  isiTerakhirBackup = JSON.stringify(App.files);
  simpanProyekAktif(); simpanDaftarProyek(); simpanDB();
  let o = document.getElementById("output");
  if(o) o.textContent = "✅ Tersimpan: " + pesan;
  tampilLayar('hasil');
}
function commitUntukProyek(id){ return (App.commitList || []).filter(c => c.proyekId === id).slice().reverse(); }
function lihatRiwayatCommit(){
  tutupRiwayatCommit();
  let list = commitUntukProyek(App.idProyekAktif);
  let nama = (App.proyek.find(x => x.id === App.idProyekAktif) || {}).nama || "Proyek";
  let isi = "";
  if(!list.length) isi = "<div style='text-align:center;padding:20px;color:#888;font-size:13px'>Belum ada versi tersimpan.<br>Pencet 💾 Simpan Versi dulu.</div>";
  else isi = list.map(c => "<div style='border:1px solid #E8E0D5;border-radius:12px;padding:10px;margin-bottom:8px'><b>💾 "+c.pesan.replace(/</g,"&lt;")+"</b><div style='font-size:11px;color:#888;margin:4px 0'>"+new Date(c.tanggal).toLocaleString()+" • "+Object.keys(c.files||{}).length+" file</div><div style='display:flex;gap:6px'><button data-lihat='"+c.id+"' style='flex:1;background:#FDFBF7;border:1px solid #E0D9CE;padding:9px;border-radius:99px;font-weight:700'>👀 Lihat Isi</button><button data-pulih='"+c.id+"' style='flex:1;background:#8A9A7B;color:#fff;border:none;padding:9px;border-radius:99px;font-weight:700'>↩ Pulihkan</button></div></div>").join("");
  let m = document.createElement("div");
  m.id = "riwayatModal";
  m.style.cssText = "position:fixed;inset:0;z-index:999;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center;padding:12px";
  m.innerHTML = "<div style='background:#FDFBF7;width:100%;max-width:500px;max-height:85vh;overflow-y:auto;border-radius:16px;padding:16px'><div style='display:flex;justify-content:space-between'><b>🕒 Riwayat: "+nama+" ("+list.length+")</b><button id='btnTutupRiwayat' style='border:none;background:#EDE9E1;padding:8px 12px;border-radius:99px'>✕</button></div>"+isi+"</div>";
  document.body.appendChild(m);
  m.addEventListener("click", function(e){ if(e.target === m) tutupRiwayatCommit(); });
  document.getElementById("btnTutupRiwayat").addEventListener("click", tutupRiwayatCommit);
  m.querySelectorAll("[data-lihat]").forEach(b => b.addEventListener("click", ()=> lihatIsiCommit(b.getAttribute("data-lihat"))));
  m.querySelectorAll("[data-pulih]").forEach(b => b.addEventListener("click", ()=> pulihkanCommit(b.getAttribute("data-pulih"))));
}
function tutupRiwayatCommit(){ let m = document.getElementById("riwayatModal"); if(m) m.remove(); }
function lihatIsiCommit(id){
  let c = (App.commitList || []).find(x => x.id === id); if(!c) return;
  let isiFile = Object.keys(c.files || {}).map(k => "<div style='border:1px solid #E8E0D5;border-radius:10px;padding:8px;margin-bottom:8px'><b>📄 "+k+"</b><pre style='white-space:pre-wrap;word-break:break-word;font-size:12px;background:#fff;padding:8px;border-radius:8px;max-height:200px;overflow-y:auto'>"+(c.files[k]||"").replace(/</g,"&lt;")+"</pre></div>").join("");
  let m = document.createElement("div");
  m.id = "isiCommitModal";
  m.style.cssText = "position:fixed;inset:0;z-index:1000;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center;padding:12px";
  m.innerHTML = "<div style='background:#FDFBF7;width:100%;max-width:500px;max-height:85vh;overflow-y:auto;border-radius:16px;padding:16px'><div style='display:flex;justify-content:space-between'><b>👀 "+c.pesan.replace(/</g,"&lt;")+"</b><button id='btnTutupIsiCommit' style='border:none;background:#EDE9E1;padding:8px 12px;border-radius:99px'>✕</button></div><div style='font-size:11px;color:#888;margin:8px 0'>"+new Date(c.tanggal).toLocaleString()+" • Ini cuma lihat saja, kode sekarang tidak berubah.</div>"+isiFile+"<button id='btnPulihDariLihat' style='width:100%;background:#8A9A7B;color:#fff;border:none;padding:12px;border-radius:99px;font-weight:700;margin-top:8px'>↩ Pulihkan Versi Ini</button></div>";
  document.body.appendChild(m);
  m.addEventListener("click", function(e){ if(e.target === m) m.remove(); });
  document.getElementById("btnTutupIsiCommit").addEventListener("click", ()=> m.remove());
  document.getElementById("btnPulihDariLihat").addEventListener("click", ()=>{ m.remove(); pulihkanCommit(id); });
}
function pulihkanCommit(id){
  let c = (App.commitList || []).find(x => x.id === id); if(!c) return;
  if(!confirm("Pulihkan ke versi:\n"+c.pesan+"?\nKode sekarang akan terganti.")) return;
  App.files = JSON.parse(JSON.stringify(c.files));
  App.activeFile = c.fileAktif && App.files[c.fileAktif] ? c.fileAktif : Object.keys(App.files)[0];
  isiTerakhirBackup = JSON.stringify(App.files);
  simpanProyekAktif(); simpanDaftarProyek(); renderTabs(); renderDaftarProyek(); simpanDB(); tutupRiwayatCommit();
  let o = document.getElementById("output");
  if(o) o.textContent = "Dipulihkan: " + c.pesan;
  tampilLayar('kode');
}
function catatanUntukProyek(id){ return (App.catatanList || []).filter(x => x.proyekId === id); }
function lihatCatatan(){
  tutupCatatan();
  let nama = (App.proyek.find(x => x.id === App.idProyekAktif) || {}).nama || "Proyek";
  let list = catatanUntukProyek(App.idProyekAktif);
  let isi = "";
  if(!list.length) isi = "<div style='text-align:center;padding:20px;color:#888;font-size:13px'>Belum ada catatan.<br>Tulis apa yang mau diperbaiki.</div>";
  else isi = list.map(n => "<div style='border:1px solid #E8E0D5;border-radius:12px;padding:10px;margin-bottom:8px;display:flex;gap:8px;align-items:center'><input type='checkbox' "+(n.selesai?"checked":"")+" data-centang='"+n.id+"' style='width:20px;height:20px'><span style='flex:1;font-size:13px;"+(n.selesai?"text-decoration:line-through;color:#888":"")+"'>"+n.teks.replace(/</g,"&lt;")+"</span><button data-hapuscat='"+n.id+"' style='border:none;background:#fff;color:#8A4A3A;padding:6px 10px;border-radius:99px'>🗑</button></div>").join("");
  let m = document.createElement("div");
  m.id = "catatanModal";
  m.style.cssText = "position:fixed;inset:0;z-index:999;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center;padding:12px";
  m.innerHTML = "<div style='background:#FDFBF7;width:100%;max-width:500px;max-height:85vh;overflow-y:auto;border-radius:16px;padding:16px'><div style='display:flex;justify-content:space-between'><b>📝 Catatan: "+nama+" ("+list.length+")</b><button id='btnTutupCatatan' style='border:none;background:#EDE9E1;padding:8px 12px;border-radius:99px'>✕</button></div><div style='display:flex;gap:6px;margin:12px 0'><input id='inputCatatanBaru' placeholder='Contoh: Tombol tambah belum jalan' style='flex:1;border:1px solid #E0D9CE;border-radius:99px;padding:10px'><button id='btnTambahCatatan' style='background:#8A9A7B;color:#fff;border:none;padding:10px 14px;border-radius:99px;font-weight:700'>+ Tambah</button></div>"+isi+"</div>";
  document.body.appendChild(m);
  m.addEventListener("click", function(e){ if(e.target === m) tutupCatatan(); });
  document.getElementById("btnTutupCatatan").addEventListener("click", tutupCatatan);
  document.getElementById("btnTambahCatatan").addEventListener("click", ()=>{
    let inp = document.getElementById("inputCatatanBaru");
    let t = inp.value.trim(); if(!t) return;
    App.catatanList.push({ id: "n_"+Date.now(), proyekId: App.idProyekAktif, teks: t, selesai: false, tanggal: new Date().toISOString() });
    simpanDaftarProyek(); tutupCatatan(); lihatCatatan();
  });
  m.querySelectorAll("[data-centang]").forEach(cb => cb.addEventListener("change", ()=>{
    let n = App.catatanList.find(x => x.id === cb.getAttribute("data-centang"));
    if(n) n.selesai = cb.checked;
    simpanDaftarProyek(); tutupCatatan(); lihatCatatan();
  }));
  m.querySelectorAll("[data-hapuscat]").forEach(b => b.addEventListener("click", ()=>{
    if(!confirm("Hapus catatan ini?")) return;
    App.catatanList = App.catatanList.filter(x => x.id !== b.getAttribute("data-hapuscat"));
    simpanDaftarProyek(); tutupCatatan(); lihatCatatan();
  }));
}
function tutupCatatan(){ let m = document.getElementById("catatanModal"); if(m) m.remove(); }
function hapusFile(namaFile){
  if(!namaFile) namaFile = App.activeFile;
  if(!namaFile) return;
  if(namaFile === FILE_KUNCI){ alert("index.html tidak bisa dihapus"); return; }
  if(!App.files[namaFile]) return;
  let editor = document.getElementById("codeBos");
  if(editor && App.activeFile) App.files[App.activeFile] = editor.value;
  App.sampahFile = App.sampahFile || [];
  App.sampahFile.push({ id: "f_" + Date.now(), nama: namaFile, proyekId: App.idProyekAktif, proyekNama: (App.proyek.find(x=>x.id===App.idProyekAktif)||{}).nama || "Proyek", tanggalHapus: new Date().toISOString(), isi: App.files[namaFile] || "" });
  delete App.files[namaFile];
  if(App.activeFile === namaFile){ App.activeFile = FILE_KUNCI; if(editor) editor.value = App.files[FILE_KUNCI] || ""; }
  isiTerakhirBackup = JSON.stringify(App.files);
  simpanProyekAktif(); simpanDaftarProyek(); renderTabs(); renderDaftarProyek(); simpanDB();
  let outputEl = document.getElementById("output");
  if(outputEl) outputEl.textContent = namaFile+" masuk Sampah.";
}
function pulihkanFileDariSampah(id){
  let s = (App.sampahFile || []).find(x => x.id === id); if(!s) return;
  if(s.proyekId !== App.idProyekAktif){ if(!confirm("File ini dari proyek "+s.proyekNama+".\nPulihkan ke proyek yang sedang dibuka?")) return; }
  if(App.files[s.nama]){ alert(s.nama+" sudah ada"); return; }
  if(!cekBatasFile()) return;
  App.sampahFile = App.sampahFile.filter(x => x.id !== id);
  App.files[s.nama] = s.isi;
  App.activeFile = s.nama;
  let editor = document.getElementById("codeBos");
  if(editor) editor.value = s.isi;
  isiTerakhirBackup = JSON.stringify(App.files);
  simpanProyekAktif(); simpanDaftarProyek(); renderTabs(); renderDaftarProyek(); simpanDB(); tutupTongSampahFile();
  let outputEl = document.getElementById("output");
  if(outputEl) outputEl.textContent = "Dipulihkan: "+s.nama;
  tampilLayar('kode');
}
function hapusPermanenFile(id){
  let s = (App.sampahFile || []).find(x => x.id === id); if(!s) return;
  if(!confirm("Hapus permanen "+s.nama+"?\nTidak bisa dibatalkan.")) return;
  if(!confirm("Yakin hapus selamanya?")) return;
  App.sampahFile = App.sampahFile.filter(x => x.id !== id);
  simpanDaftarProyek(); renderDaftarProyek();
  let m = document.getElementById("tongSampahFileModal");
  if(m){ tutupTongSampahFile(); lihatTongSampahFile(); }
  let outputEl = document.getElementById("output");
  if(outputEl) outputEl.textContent = "Dihapus permanen: "+s.nama;
}
function lihatTongSampahFile(){
  tutupTongSampahFile(); tutupTongSampah(); tutupStory(); tutupRiwayatCommit(); tutupCatatan();
  bersihkanSampahLama();
  let modal = document.createElement("div");
  modal.id = "tongSampahFileModal";
  modal.style.cssText = "position:fixed;inset:0;z-index:999;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center;padding:12px";
  let isi = "";
  if(!App.sampahFile || !App.sampahFile.length){
    isi = "<div style='text-align:center;padding:20px;color:#888;font-size:13px'>Tong Sampah File kosong.</div>";
  } else {
    isi = App.sampahFile.map(s => {
      let sisa = HARI_SAMPAH - Math.floor((Date.now() - new Date(s.tanggalHapus).getTime()) / (24*60*60*1000));
      if(sisa < 0) sisa = 0;
      return "<div style='border:1px solid #E8E0D5;border-radius:12px;padding:10px;margin-bottom:8px'><div style='display:flex;justify-content:space-between'><b>📄 "+s.nama+"</b><span style='font-size:11px;color:#888'>Sisa "+sisa+" hari</span></div><div style='font-size:11px;color:#888;margin:4px 0'>Dari: "+s.proyekNama+" • Dihapus: "+new Date(s.tanggalHapus).toLocaleString()+"</div><div style='display:flex;gap:6px'><button data-pulih='"+s.id+"' style='flex:1;background:#8A9A7B;color:#fff;border:none;padding:9px;border-radius:99px;font-weight:700'>↩ Pulihkan</button><button data-hapus='"+s.id+"' style='flex:1;background:#fff;color:#8A4A3A;border:1px solid #E0D9CE;padding:9px;border-radius:99px'>🗑 Permanen</button></div></div>";
    }).join("");
  }
  modal.innerHTML = "<div style='background:#FDFBF7;width:100%;max-width:500px;max-height:85vh;overflow-y:auto;border-radius:16px;padding:16px'><div style='display:flex;justify-content:space-between'><b>🗑 Tong Sampah File ("+(App.sampahFile||[]).length+")</b><button id='btnTutupSampahFile' style='border:none;background:#EDE9E1;padding:8px 12px;border-radius:99px'>✕</button></div><div style='font-size:11px;color:#888;margin:8px 0'>File dihapus masuk sini 30 hari.</div>" + isi + "</div>";
  document.body.appendChild(modal);
  modal.addEventListener("click", function(e){ if(e.target === modal) tutupTongSampahFile(); });
  document.getElementById("btnTutupSampahFile").addEventListener("click", tutupTongSampahFile);
  modal.querySelectorAll("[data-pulih]").forEach(b => b.addEventListener("click", ()=> pulihkanFileDariSampah(b.getAttribute("data-pulih"))));
  modal.querySelectorAll("[data-hapus]").forEach(b => b.addEventListener("click", ()=> hapusPermanenFile(b.getAttribute("data-hapus"))));
}
function tutupTongSampahFile(){ let m = document.getElementById("tongSampahFileModal"); if(m) m.remove(); }
function hapusProyek(id){
  let p = App.proyek.find(x => x.id === id); if(!p) return;
  if(id === App.idProyekAktif){
    let editor = document.getElementById("codeBos");
    if(editor && App.activeFile) App.files[App.activeFile] = editor.value;
    p.files = JSON.parse(JSON.stringify(App.files));
  }
  App.sampah = App.sampah || [];
  App.sampah.push({ id: p.id, nama: p.nama, tanggal: p.tanggal, tanggalHapus: new Date().toISOString(), files: JSON.parse(JSON.stringify(p.files)), fileAktif: p.fileAktif });
  App.proyek = App.proyek.filter(x => x.id !== id);
  if(App.idProyekAktif === id){
    if(App.proyek.length > 0){
      let ganti = App.proyek[0];
      App.idProyekAktif = ganti.id;
      App.files = JSON.parse(JSON.stringify(ganti.files));
      App.activeFile = ganti.fileAktif || Object.keys(App.files)[0];
    } else {
      App.idProyekAktif = "";
      App.files = fileDefault("Proyek Saya");
      App.activeFile = "index.html";
    }
    isiTerakhirBackup = JSON.stringify(App.files);
  }
  simpanDaftarProyek(); renderTabs(); renderDaftarProyek(); simpanDB(); tutupStory(); tutupTongSampah();
  let outputEl = document.getElementById("output");
  if(outputEl) outputEl.textContent = p.nama+" masuk Sampah.";
  tampilLayar('hasil');
}
function pulihkanDariSampah(id){
  let s = (App.sampah || []).find(x => x.id === id); if(!s) return;
  if(App.proyek.some(p => p.nama.toLowerCase() === s.nama.toLowerCase())){
    let namaBaru = prompt("Nama "+s.nama+" sudah dipakai. Ganti nama:", s.nama + " (Pulihkan)");
    if(!namaBaru) return; s.nama = namaBaru.trim();
  }
  if(App.proyek.length >= MAX_PROYEK){ alert("Proyek penuh ("+MAX_PROYEK+")"); return; }
  App.sampah = App.sampah.filter(x => x.id !== id);
  let baru = { id: s.id, nama: s.nama, tanggal: s.tanggal, files: JSON.parse(JSON.stringify(s.files)), fileAktif: s.fileAktif };
  App.proyek.push(baru);
  App.idProyekAktif = baru.id;
  App.files = JSON.parse(JSON.stringify(baru.files));
  App.activeFile = baru.fileAktif || Object.keys(App.files)[0];
  isiTerakhirBackup = JSON.stringify(App.files);
  simpanDaftarProyek(); renderTabs(); renderDaftarProyek(); simpanDB(); tutupTongSampah();
  let outputEl = document.getElementById("output");
  if(outputEl) outputEl.textContent = "Dipulihkan: " + baru.nama;
  tampilLayar('kode');
}
function hapusPermanenDariSampah(id){
  let s = (App.sampah || []).find(x => x.id === id); if(!s) return;
  if(!confirm("Hapus permanen "+s.nama+"?\nTidak bisa dibatalkan.")) return;
  if(!confirm("Yakin hapus selamanya?")) return;
  App.sampah = App.sampah.filter(x => x.id !== id);
  App.commitList = (App.commitList || []).filter(c => c.proyekId !== id);
  App.catatanList = (App.catatanList || []).filter(n => n.proyekId !== id);
  simpanDaftarProyek(); renderDaftarProyek();
  let m = document.getElementById("tongSampahModal");
  if(m){ tutupTongSampah(); lihatTongSampah(); }
  let outputEl = document.getElementById("output");
  if(outputEl) outputEl.textContent = "Dihapus permanen: "+s.nama;
}
function kosongkanSampah(){
  if(!App.sampah || !App.sampah.length){ alert("Tong Sampah sudah kosong"); return; }
  if(!confirm("Kosongkan Tong Sampah?\n"+App.sampah.length+" proyek hilang permanen.")) return;
  if(!confirm("Yakin hapus selamanya?")) return;
  let ids = App.sampah.map(s => s.id);
  App.sampah = [];
  App.commitList = (App.commitList || []).filter(c => !ids.includes(c.proyekId));
  App.catatanList = (App.catatanList || []).filter(n => !ids.includes(n.proyekId));
  simpanDaftarProyek(); renderDaftarProyek(); tutupTongSampah();
  let outputEl = document.getElementById("output");
  if(outputEl) outputEl.textContent = "Tong Sampah dikosongkan.";
  tampilLayar('hasil');
}
function lihatTongSampah(){
  tutupTongSampah(); tutupTongSampahFile(); tutupStory(); tutupRiwayatCommit(); tutupCatatan();
  bersihkanSampahLama();
  let modal = document.createElement("div");
  modal.id = "tongSampahModal";
  modal.style.cssText = "position:fixed;inset:0;z-index:999;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center;padding:12px";
  let isi = "";
  if(!App.sampah || !App.sampah.length){
    isi = "<div style='text-align:center;padding:20px;color:#888;font-size:13px'>Tong Sampah kosong.</div>";
  } else {
    isi = App.sampah.map(s => {
      let sisa = HARI_SAMPAH - Math.floor((Date.now() - new Date(s.tanggalHapus).getTime()) / (24*60*60*1000));
      if(sisa < 0) sisa = 0;
      return "<div style='border:1px solid #E8E0D5;border-radius:12px;padding:10px;margin-bottom:8px'><div style='display:flex;justify-content:space-between'><b>"+s.nama+"</b><span style='font-size:11px;color:#888'>Sisa "+sisa+" hari</span></div><div style='font-size:11px;color:#888;margin:4px 0'>Dihapus: "+new Date(s.tanggalHapus).toLocaleString()+" • "+Object.keys(s.files||{}).length+" file</div><div style='display:flex;gap:6px'><button data-pulih='"+s.id+"' style='flex:1;background:#8A9A7B;color:#fff;border:none;padding:9px;border-radius:99px;font-weight:700'>↩ Pulihkan</button><button data-hapus='"+s.id+"' style='flex:1;background:#fff;color:#8A4A3A;border:1px solid #E0D9CE;padding:9px;border-radius:99px'>🗑 Permanen</button></div></div>";
    }).join("");
  }
  modal.innerHTML = "<div style='background:#FDFBF7;width:100%;max-width:500px;max-height:85vh;overflow-y:auto;border-radius:16px;padding:16px'><div style='display:flex;justify-content:space-between'><b>🗑 Tong Sampah ("+(App.sampah||[]).length+")</b><button id='btnTutupSampah' style='border:none;background:#EDE9E1;padding:8px 12px;border-radius:99px'>✕</button></div><div style='font-size:11px;color:#888;margin:8px 0'>Proyek dihapus masuk sini 30 hari.</div>" + isi + ((App.sampah||[]).length ? "<button id='btnKosongkanSampah' style='width:100%;margin-top:8px;background:#fff;color:#8A4A3A;border:1px solid #E0D9CE;padding:10px;border-radius:99px;font-weight:700'>Kosongkan Semua</button>" : "") + "</div>";
  document.body.appendChild(modal);
  modal.addEventListener("click", function(e){ if(e.target === modal) tutupTongSampah(); });
  document.getElementById("btnTutupSampah").addEventListener("click", tutupTongSampah);
  let btnKosong = document.getElementById("btnKosongkanSampah");
  if(btnKosong) btnKosong.addEventListener("click", kosongkanSampah);
  modal.querySelectorAll("[data-pulih]").forEach(b => b.addEventListener("click", ()=> pulihkanDariSampah(b.getAttribute("data-pulih"))));
  modal.querySelectorAll("[data-hapus]").forEach(b => b.addEventListener("click", ()=> hapusPermanenDariSampah(b.getAttribute("data-hapus"))));
}
function tutupTongSampah(){ let m = document.getElementById("tongSampahModal"); if(m) m.remove(); }
async function lihatStoryProyek(id){
  let p = App.proyek.find(x => x.id === id); if(!p) return;
  tutupStory();
  let files = p.files || {};
  let listFile = Object.keys(files).map(k => {
    let isi = files[k] || "";
    let besar = new Blob([isi]).size;
    let besarTeks = besar > 1024 ? (besar/1024).toFixed(1)+" KB" : besar+" byte";
    let btnHapus = k === FILE_KUNCI ? "<span style='font-size:11px;color:#888'>🔒 Kunci</span>" : "<button data-hapusfile='"+k+"' style='border:none;background:#fff;color:#8A4A3A;padding:4px 8px;border-radius:99px;font-size:11px'>🗑 Hapus</button>";
    return "<div style='display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid #EDE9E1;font-size:13px'><span>📄 "+k+"</span><span style='color:#888;font-size:11px'>"+besarTeks+" • "+isi.split('\n').length+" baris</span>"+btnHapus+"</div>";
  }).join("");
  let commits = commitUntukProyek(id);
  let versiHtml = "<div style='font-size:12px;color:#888'>Belum ada riwayat versi - pencet 💾 Simpan Versi dulu</div>";
  if(commits.length) versiHtml = commits.map(v => "<div style='padding:6px 0;border-bottom:1px solid #EDE9E1;font-size:12px'>🕒 "+new Date(v.tanggal).toLocaleString()+" • "+v.pesan.replace(/</g,"&lt;")+"</div>").join("");
  let catatan = catatanUntukProyek(id);
  let catatanHtml = "<div style='font-size:12px;color:#888'>Belum ada catatan</div>";
  if(catatan.length) catatanHtml = catatan.map(n => "<div style='padding:6px 0;border-bottom:1px solid #EDE9E1;font-size:12px'>"+(n.selesai ? "✅ " : "⬜ ")+n.teks.replace(/</g,"&lt;")+"</div>").join("");
  let modal = document.createElement("div");
  modal.id = "storyModal";
  modal.style.cssText = "position:fixed;inset:0;z-index:999;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center;padding:12px";
  modal.innerHTML = "<div style='background:#FDFBF7;width:100%;max-width:500px;max-height:85vh;overflow-y:auto;border-radius:16px;padding:16px'><div style='display:flex;justify-content:space-between'><b>📖 Story: "+p.nama+"</b><button id='btnTutupStory' style='border:none;background:#EDE9E1;padding:8px 12px;border-radius:99px'>✕</button></div><div style='font-size:12px;color:#888;margin:8px 0'>Dibuat: "+new Date(p.tanggal).toLocaleString()+"</div><b style='font-size:13px'>Bahasa Proyek</b>" + htmlBarBahasa(files) + "<b style='font-size:13px'>File ("+Object.keys(files).length+" / "+MAX_FILE+")</b>" + listFile + "<b style='font-size:13px;display:block;margin-top:12px'>Riwayat Versi (Commit)</b>" + versiHtml + "<b style='font-size:13px;display:block;margin-top:12px'>📝 Catatan</b>" + catatanHtml + "<div style='display:flex;gap:8px;margin-top:16px'><button id='btnStoryBuka' style='flex:1;background:#8A9A7B;color:#fff;border:none;padding:12px;border-radius:99px;font-weight:700'>Buka Proyek</button><button id='btnStoryHapus' style='flex:1;background:#fff;color:#8A4A3A;border:1px solid #E0D9CE;padding:12px;border-radius:99px;font-weight:700'>🗑 Ke Sampah</button></div></div>";
  document.body.appendChild(modal);
  modal.addEventListener("click", function(e){ if(e.target === modal) tutupStory(); });
  document.getElementById("btnTutupStory").addEventListener("click", tutupStory);
  document.getElementById("btnStoryBuka").addEventListener("click", function(){ tutupStory(); bukaProyek(id); });
  document.getElementById("btnStoryHapus").addEventListener("click", function(){ hapusProyek(id); });
  modal.querySelectorAll("[data-hapusfile]").forEach(b => b.addEventListener("click", ()=>{ let f = b.getAttribute("data-hapusfile"); tutupStory(); hapusFile(f); }));
}
function tutupStory(){ let m = document.getElementById("storyModal"); if(m) m.remove(); }
function renderDaftarProyek(){
  if(typeof tampilNamaProyek === "function") tampilNamaProyek();
  renderProyekBar();
}
function renderProyekBarKe(idEl){
  let el = document.getElementById(idEl);
  if(!el) return;
  el.innerHTML = "";
  let tambah = document.createElement("button");
  tambah.textContent = "+ Proyek";
  tambah.className = "proyek-chip add";
  tambah.setAttribute("data-proyek", "baru");
  tambah.addEventListener("click", function(){ buatProyekBaru(); });
  el.appendChild(tambah);
  (App.proyek || []).forEach(function(p){
    let wrap = document.createElement("span");
    wrap.className = "proyek-wrap";
    let b = document.createElement("button");
    b.textContent = p.nama;
    b.className = p.id === App.idProyekAktif ? "proyek-chip aktif" : "proyek-chip";
    b.setAttribute("data-proyek", p.id);
    b.title = "Tekan untuk pindah ke " + p.nama;
    b.addEventListener("click", function(){ bukaProyek(p.id); });
    let btnHapus = document.createElement("button");
    btnHapus.textContent = "✕";
    btnHapus.className = "btn-hapus-proyek";
    btnHapus.title = "Ubah / Hapus " + p.nama;
    btnHapus.addEventListener("click", function(e){
      e.stopPropagation();
      if(typeof bukaPopupHapus === "function"){ bukaPopupHapus("proyek", p.id, p.nama); }
      else { hapusProyek(p.id); }
    });
    wrap.appendChild(b); wrap.appendChild(btnHapus);
    el.appendChild(wrap);
  });
  let btnSampah = document.createElement("button");
  btnSampah.textContent = "🗑 Tong Sampah (" + (App.sampah || []).length + ")";
  btnSampah.className = "proyek-chip";
  btnSampah.setAttribute("data-proyek", "sampah");
  btnSampah.style.opacity = ".7";
  btnSampah.addEventListener("click", lihatTongSampah);
  el.appendChild(btnSampah);
  var barBahasa = document.getElementById("barBahasaProyek");
  if(barBahasa && typeof htmlBarBahasa === "function"){
    barBahasa.innerHTML = "<b style='font-size:12px'>Bahasa Proyek</b>" + htmlBarBahasa(App.files || {});
  }
}
function renderProyekBar(){
  renderProyekBarKe("proyekBar");
}
var DB = null; var DB_JANJI = null;
function bukaDB(){
  if(DB) return Promise.resolve(DB);
  if(DB_JANJI) return DB_JANJI;
  DB_JANJI = new Promise((res, rej)=>{
    let req = indexedDB.open(DB_NAMA_BARU, 1);
    req.onupgradeneeded = ()=>{ if(!req.result.objectStoreNames.contains("files")) req.result.createObjectStore("files"); };
    req.onsuccess = async ()=>{
      DB = req.result;
      try{
        let sudah = localStorage.getItem("mavix_migrasi_db");
        if(!sudah){
          let dataLama = await new Promise((r)=>{
            try{
              let req2 = indexedDB.open(DB_NAMA_LAMA, 1);
              req2.onsuccess = ()=>{
                try{
                  let db2 = req2.result;
                  if(!db2.objectStoreNames.contains("files")){ r(null); return; }
                  let tx = db2.transaction("files","readonly");
                  let q = tx.objectStore("files").get("proyek_terakhir");
                  q.onsuccess = ()=>r(q.result); q.onerror = ()=>r(null);
                }catch(e){ r(null); }
              };
              req2.onerror = ()=>r(null);
            }catch(e){ r(null); }
          });
          if(dataLama){ let tx = DB.transaction("files","readwrite"); tx.objectStore("files").put(dataLama, "proyek_terakhir"); }
          localStorage.setItem("mavix_migrasi_db","1");
        }
      }catch(e){}
      res(DB);
    };
    req.onerror = ()=>rej(req.error);
  });
  return DB_JANJI;
}
async function simpanDB(){
  try{
    let editor = document.getElementById("codeBos");
    if(editor && App.activeFile) App.files[App.activeFile] = editor.value;
    let db = await bukaDB();
    let tx = db.transaction("files","readwrite");
    let store = tx.objectStore("files");
    store.put(App.files, "proyek_terakhir");
    store.put(App.activeFile, "file_aktif");
  }catch(e){}
}
async function muatDB(){ try{ let db = await bukaDB(); return await new Promise((res)=>{ let tx = db.transaction("files","readonly"); let req = tx.objectStore("files").get("proyek_terakhir"); req.onsuccess = ()=>res(req.result || null); req.onerror = ()=>res(null); }); }catch(e){ return null; } }
async function muatFileAktifDB(){ try{ let db = await bukaDB(); return await new Promise((res)=>{ let tx = db.transaction("files","readonly"); let req = tx.objectStore("files").get("file_aktif"); req.onsuccess = ()=>res(req.result || null); req.onerror = ()=>res(null); }); }catch(e){ return null; } }
async function hapusSimpanan(){
  if(!confirm("Hapus semua?\nMasuk Sampah, bisa pulihkan 30 hari.")) return;
  try{ App.proyek.forEach(p => { App.sampah.push({ id: p.id, nama: p.nama, tanggal: p.tanggal, tanggalHapus: new Date().toISOString(), files: JSON.parse(JSON.stringify(p.files)), fileAktif: p.fileAktif }); }); }catch(e){}
  try{ let db = await bukaDB(); let tx = db.transaction("files","readwrite"); tx.objectStore("files").clear(); }catch(e){}
  App.proyek = []; App.idProyekAktif = "";
  simpanDaftarProyek();
  App.files = fileDefault("Proyek Saya");
  App.activeFile = "index.html"; isiTerakhirBackup = JSON.stringify(App.files);
  renderTabs(); renderDaftarProyek();
  let outputEl = document.getElementById("output"); if(outputEl) outputEl.textContent = "Semua masuk Sampah.";
  tampilLayar('hasil');
}
window.addEventListener("beforeunload", ()=>{ try{ simpanProyekAktif(); }catch(e){} });
document.addEventListener("visibilitychange", ()=>{ if(document.hidden) simpanDB(); });
function unduhBackup(){ let editor = document.getElementById("codeBos"); if(editor && App.activeFile) App.files[App.activeFile] = editor.value; simpanProyekAktif(); let data = { tanggal: new Date().toISOString(), proyekAktif: App.idProyekAktif, daftarProyek: App.proyek, tongSampah: App.sampah || [], tongSampahFile: App.sampahFile || [], commit: App.commitList || [], catatan: App.catatanList || [] }; let blob = new Blob([JSON.stringify(data, null, 2)], {type:"application/json"}); let a = document.createElement("a"); a.href = URL.createObjectURL(blob); let t = new Date(); a.download = "backup-semua-proyek-" + t.getFullYear() + "-" + (t.getMonth()+1) + "-" + t.getDate() + ".json"; a.click(); let outputEl = document.getElementById("output"); if(outputEl) outputEl.textContent = "Backup "+App.proyek.length+" proyek diunduh."; tampilLayar('hasil'); }
function pulihkanBackup(file){
  if(!file) return; let reader = new FileReader(); reader.onload = function(){
    try{
      let data = JSON.parse(reader.result);
      if(data.daftarProyek){
        if(!confirm("Ganti semua proyek?\n"+data.daftarProyek.length+" proyek")) return;
        App.proyek = data.daftarProyek; App.sampah = data.tongSampah || App.sampah || []; App.sampahFile = data.tongSampahFile || App.sampahFile || [];
        App.commitList = data.commit || data.commitList || App.commitList || [];
        App.catatanList = data.catatan || data.catatanList || App.catatanList || [];
        App.idProyekAktif = data.proyekAktif || App.proyek[0]?.id || "";
        let p = App.proyek.find(x=>x.id===App.idProyekAktif) || App.proyek[0];
        if(p){ App.files = JSON.parse(JSON.stringify(p.files)); App.activeFile = p.fileAktif; }
      } else if(data.files){
        if(!confirm("Ganti proyek ini?")) return;
        App.files = data.files; App.activeFile = data.fileAktif && App.files[data.fileAktif] ? data.fileAktif : Object.keys(App.files)[0];
      } else throw new Error("bukan backup");
      isiTerakhirBackup = JSON.stringify(App.files);
      simpanDaftarProyek(); renderTabs(); renderDaftarProyek(); simpanDB();
      let outputEl = document.getElementById("output"); if(outputEl) outputEl.textContent = "Dipulihkan dari backup."; tampilLayar('hasil');
    }catch(e){ alert("File backup rusak"); }
  }; reader.readAsText(file);
}
async function simpanBackupVersi(){
  try{
    let editor = document.getElementById("codeBos");
    if(editor && App.activeFile) App.files[App.activeFile] = editor.value;
    let db = await bukaDB();
    let lama = await new Promise((res)=>{ let tx = db.transaction("files","readonly"); let req = tx.objectStore("files").get("backup_versi"); req.onsuccess = ()=>res(req.result || []); req.onerror = ()=>res([]); });
    lama.push({ tanggal: new Date().toISOString(), fileAktif: App.activeFile, files: JSON.parse(JSON.stringify(App.files)) });
    if(lama.length > 5) lama = lama.slice(-5);
    let tx2 = db.transaction("files","readwrite"); tx2.objectStore("files").put(lama, "backup_versi");
  }catch(e){}
}
async function pulihkanVersiTerakhir(){
  try{
    let db = await bukaDB();
    let versi = await new Promise((res)=>{ let tx = db.transaction("files","readonly"); let req = tx.objectStore("files").get("backup_versi"); req.onsuccess = ()=>res(req.result || []); req.onerror = ()=>res([]); });
    if(!versi.length){ alert("Belum ada backup versi"); return; }
    let terakhir = versi[versi.length-1];
    if(!confirm("Pulihkan ke versi "+new Date(terakhir.tanggal).toLocaleString()+"?")) return;
    await simpanBackupVersi();
    App.files = JSON.parse(JSON.stringify(terakhir.files));
    App.activeFile = terakhir.fileAktif && App.files[terakhir.fileAktif] ? terakhir.fileAktif : Object.keys(App.files)[0];
    isiTerakhirBackup = JSON.stringify(App.files);
    simpanProyekAktif(); simpanDaftarProyek(); renderTabs(); renderDaftarProyek(); simpanDB();
    let outputEl = document.getElementById("output"); if(outputEl) outputEl.textContent = "Dipulihkan ke versi " + new Date(terakhir.tanggal).toLocaleString(); tampilLayar('hasil');
  }catch(e){ alert("Gagal pulihkan versi"); }
}
if(!window.__mavixIntervalProyek){
  window.__mavixIntervalProyek = true;
  setInterval(()=>{
    let isiSekarang = "";
    try{
      let editor = document.getElementById("codeBos");
      if(editor && App.activeFile) App.files[App.activeFile] = editor.value;
      isiSekarang = JSON.stringify(App.files||{});
    }catch(e){}
    if(isiSekarang && isiSekarang !== isiTerakhirBackup){
      isiTerakhirBackup = isiSekarang;
      simpanBackupVersi();
    }
  }, 5 * 60 * 1000);
  setInterval(()=>{ simpanProyekAktif(); }, 5000);
}
var modePintarFileTerakhir = "";
function modePintarDariFile(namaFile){
  if(!namaFile) namaFile = App.activeFile;
  if(!namaFile) return;
  if(sedangModePintar) return;
  let nama = String(namaFile).toLowerCase();
  let mauMode = "";
  if(nama.endsWith(".html") || nama.endsWith(".css") || nama.endsWith(".json") || nama.endsWith(".md")) mauMode = "5";
  else if(nama.endsWith(".js") || nama.endsWith(".py") || nama.endsWith(".lua") || nama.endsWith(".php") || nama.endsWith(".cpp") || nama.endsWith(".java") || nama.endsWith(".go") || nama.endsWith(".rb") || nama.endsWith(".txt")) mauMode = "1";
  else return;
  if(typeof gantiProyek !== "function") return;
  if(App.proyekMode === mauMode) return;
  sedangModePintar = true;
  try{ gantiProyek(mauMode); }catch(e){}
  setTimeout(function(){ sedangModePintar = false; }, 300);
}
if(!window.__mavixIntervalPintar){
  window.__mavixIntervalPintar = true;
  setInterval(function(){
    try{
      if(!App.activeFile) return;
      if(App.activeFile === modePintarFileTerakhir) return;
      modePintarFileTerakhir = App.activeFile;
      modePintarDariFile(App.activeFile);
    }catch(e){}
  }, 400);
}
function initProyekAwal(){
  if(!App.proyek || !App.proyek.length){
    let id = "p_" + Date.now();
    let baru = { id: id, nama: "Proyek Pertama", tanggal: new Date().toISOString(), files: fileDefault("Proyek Pertama"), fileAktif: "index.html" };
    App.proyek = [baru];
    App.idProyekAktif = id;
    App.files = JSON.parse(JSON.stringify(baru.files));
    App.activeFile = "index.html";
    simpanDaftarProyek();
  }
  let cur = App.proyek.find(x => x.id === App.idProyekAktif);
  if(!cur){
    App.idProyekAktif = App.proyek[0].id;
    App.files = JSON.parse(JSON.stringify(App.proyek[0].files));
    App.activeFile = App.proyek[0].fileAktif || "index.html";
    simpanDaftarProyek();
  }
  if(typeof renderTabs === "function") renderTabs();
  renderProyekBar();
  if(typeof tampilNamaProyek === "function") tampilNamaProyek();
}
setTimeout(initProyekAwal, 300);
