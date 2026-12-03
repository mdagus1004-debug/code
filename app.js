// === APP.JS - KEPALA SAJA, LOGIKA SUDAH DI error.js / proyek.js / ai.js ===
window.FILES = {
  "index.html": "<h1>Halo</h1>\n<p>Pilih template di atas, lalu Jalankan</p>",
  "style.css": "body{font-family:sans-serif;padding:20px;}",
  "script.js": "console.log('jalan');",
  "data.json": "{}",
  "README.md": "# Proyek Saya"
};
window.activeFile = "index.html";
window.proyekMode = "5";
let pyodideSiap = null;
let editor = document.getElementById("codeBos");
let outputEl = document.getElementById("output");
let previewEl = document.getElementById("preview");
let previewWrap = document.getElementById("previewWrap");
if(localStorage.getItem("modeGelap")==="1") document.body.classList.add("dark");
function gantiMode(){
  let gelap = document.body.classList.toggle("dark");
  localStorage.setItem("modeGelap", gelap ? "1" : "0");
}
let undoStack = [];
let redoStack = [];
let sedangUndoRedo = false;
function simpanUndo(){
  if(sedangUndoRedo) return;
  if(!editor) return;
  let isi = editor.value;
  if(undoStack.length && undoStack[undoStack.length-1] === isi) return;
  undoStack.push(isi);
  if(undoStack.length > 50) undoStack.shift();
  redoStack = [];
  updateTombolUndo();
}
function updateTombolUndo(){
  let u = document.getElementById("btnUndo");
  let r = document.getElementById("btnRedo");
  if(u) u.disabled = undoStack.length === 0;
  if(r) r.disabled = redoStack.length === 0;
}
function undoEditor(){
  if(!editor || !undoStack.length) return;
  redoStack.push(editor.value);
  let sebelumnya = undoStack.pop();
  sedangUndoRedo = true;
  editor.value = sebelumnya;
  saveEditor(); updateInfo(); updateTombolUndo(); cekSyntaxOtomatis();
  setTimeout(()=>{ sedangUndoRedo = false; }, 50);
}
function redoEditor(){
  if(!editor || !redoStack.length) return;
  undoStack.push(editor.value);
  let sesudah = redoStack.pop();
  sedangUndoRedo = true;
  editor.value = sesudah;
  saveEditor(); updateInfo(); updateTombolUndo(); cekSyntaxOtomatis();
  setTimeout(()=>{ sedangUndoRedo = false; }, 50);
}
function autoTutupKurung(e){
  if(!editor) return;
  let pasangan = {"(":")","{":"}","[":"]",'"':'"',"'":"'"};
  let tutup = pasangan[e.key];
  if(!tutup) return;
  e.preventDefault();
  simpanUndo();
  let pos = editor.selectionStart;
  let akhir = editor.selectionEnd;
  editor.value = editor.value.slice(0,pos) + e.key + tutup + editor.value.slice(akhir);
  editor.selectionStart = editor.selectionEnd = pos + 1;
  saveEditor(); updateInfo();
}
if(editor){
  editor.addEventListener("focus", ()=>{
    setTimeout(()=>{ editor.scrollIntoView({block:"center", behavior:"smooth"}); }, 300);
  });
}
function jalankanLagi(){ jalankan(); tampilLayar('preview'); }
function tampilkanError(teks){
  if(outputEl){ outputEl.style.display = "block"; outputEl.textContent = teks; }
  let baru = document.getElementById("kotakErrorPreview");
  if(baru){ baru.style.display = "block"; baru.textContent = "⚠️ ERROR: " + teks; }
  let tombol = document.getElementById("tombolErrorHasil");
  if(tombol) tombol.style.display = "flex";
  tampilLayar('preview');
}
function sembunyikanErrorPreview(){
  let baru = document.getElementById("kotakErrorPreview");
  if(baru) baru.style.display = "none";
}
let pythonWorker = null;
function tampilLoadingPython(tampil, teks, persen){
  let box = document.getElementById("loadingPython");
  let teksEl = document.getElementById("loadingPythonTeks");
  let bar = document.getElementById("loadingPythonBar");
  if(!box) return;
  box.style.display = tampil ? "block" : "none";
  if(teks && teksEl) teksEl.textContent = teks;
  if(persen !== undefined && bar) bar.style.width = persen + "%";
}
function getFileTerisi(){ return Object.keys(window.FILES).filter(n => window.FILES[n] && window.FILES[n].trim() !== ""); }
function renderTabs(){
  let tabsEl = document.getElementById("fileTabs");
  if(!tabsEl) return; tabsEl.innerHTML="";
  const daftar = getFileTerisi(); const tampil = daftar.length ? daftar : Object.keys(window.FILES);
  tampil.forEach(name=>{
    let b=document.createElement("button"); b.textContent=name; b.className = name===window.activeFile ? "tab active" : "tab";
    b.onclick=()=>{ saveEditor(); window.activeFile=name; editor.value=window.FILES[name]; updateInfo(); renderTabs(); simpanDB(); undoStack=[]; redoStack=[]; updateTombolUndo(); cekSyntaxOtomatis(); };
    b.oncontextmenu=(e)=>{ e.preventDefault(); manageFile(name); };
    tabsEl.appendChild(b);
  });
  let add=document.createElement("button"); add.textContent="+ File"; add.className="tab add"; add.onclick=addFile; tabsEl.appendChild(add);
  editor.value=window.FILES[window.activeFile]||""; updateInfo(); updateTombolUndo(); cekSyntaxOtomatis();
}
function updateInfo(){ let infoBaris = document.getElementById("infoBaris"); if(infoBaris) infoBaris.textContent="Berkas: "+window.activeFile+" ("+getFileTerisi().length+" file) • Tersimpan otomatis"; updateNomorBaris(); }
function updateNomorBaris(){ let el=document.getElementById("nomorBaris"); if(!el || !editor) return; let jml=(editor.value||"").split("\n").length; let pos=editor.selectionStart||0; let baris=(editor.value||"").slice(0,pos).split("\n").length; el.textContent="Baris "+baris+" / "+jml; }
function saveEditor(){ if(window.activeFile && editor) window.FILES[window.activeFile]=editor.value; }
let timerSimpan; let timerUndo; let timerCek;
function onKetik(){
  saveEditor(); updateInfo();
  clearTimeout(timerUndo); timerUndo = setTimeout(()=>{ simpanUndo(); }, 800);
  clearTimeout(timerSimpan); timerSimpan = setTimeout(()=>{ simpanDB(); }, 500);
  clearTimeout(timerCek); timerCek = setTimeout(()=>{ cekSyntaxOtomatis(); }, 1000);
}
function addFile(){ if(Object.keys(window.FILES).length>=20){ alert("Sudah 20 file, hapus dulu satu"); return; } let name=prompt("Nama file baru (contoh: player.js, musuh.css):"); if(!name) return; name=name.trim(); if(!name.includes(".")){ alert("Harus ada titiknya, contoh: player.js"); return; } if(window.FILES[name]){ alert("File sudah ada"); return; } window.FILES[name]=""; window.activeFile=name; renderTabs(); simpanDB(); }
function manageFile(name){ let pilih=prompt("File: "+name+"\nKetik: GANTI / HAPUS / batal"); if(!pilih) return; pilih=pilih.toLowerCase().trim(); if(pilih==="hapus"){ if(Object.keys(window.FILES).length<=1){ alert("Minimal 1 file"); return; } if(!confirm("Hapus "+name+"?")) return; fileTerhapusTerakhir={nama:name, isi:window.FILES[name]}; delete window.FILES[name]; window.activeFile=Object.keys(window.FILES)[0]; renderTabs(); simpanDB(); } if(pilih==="ganti"){ let baru=prompt("Nama baru untuk "+name); if(!baru||!baru.includes(".")){ alert("Harus ada titiknya"); return; } if(window.FILES[baru]){ alert("Nama sudah dipakai"); return; } window.FILES[baru]=window.FILES[name]; delete window.FILES[name]; if(window.activeFile===name) window.activeFile=baru; renderTabs(); simpanDB(); } }
function kembalikanFileTerhapus(){ if(!fileTerhapusTerakhir){ alert("Tidak ada file yang baru dihapus"); return; } if(window.FILES[fileTerhapusTerakhir.nama]){ alert("File itu sudah ada lagi"); return; } window.FILES[fileTerhapusTerakhir.nama]=fileTerhapusTerakhir.isi; window.activeFile=fileTerhapusTerakhir.nama; fileTerhapusTerakhir=null; renderTabs(); simpanDB(); }
function cariDiFile(){ let kata=prompt("Cari kata apa di file "+window.activeFile+"?"); if(!kata) return; let teks=editor.value||""; let idx=teks.toLowerCase().indexOf(kata.toLowerCase()); if(idx===-1){ alert("Tidak ketemu: "+kata); return; } editor.focus(); editor.selectionStart=idx; editor.selectionEnd=idx+kata.length; }
function salinSemuaFile(){ saveEditor(); simpanDB(); let terisi = getFileTerisi(); let semua=terisi.map(n=>"=== "+n+" ===\n"+window.FILES[n]).join("\n\n"); navigator.clipboard.writeText(semua).then(()=>alert("Semua "+terisi.length+" file terisi disalin")); }
function salinKode(){ saveEditor(); simpanDB(); navigator.clipboard.writeText(editor.value).then(()=>alert("Disalin: "+window.activeFile)); }
function download(){ saveEditor(); simpanDB(); let blob=new Blob([editor.value],{type:"text/plain"}); let a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=window.activeFile; a.click(); }
function bersihkan(){ simpanUndo(); if(!confirm("Hapus isi file "+window.activeFile+"?")) return; window.FILES[window.activeFile]=""; editor.value=""; renderTabs(); simpanDB(); }
function jalankan(){
  saveEditor(); simpanDB();
  sembunyikanErrorPreview();
  let cek = cekSyntax();
  if(!cek.aman){
    tampilkanStatusSyntax(cek);
    let teks = "❌ Jangan jalan dulu, ada error!\n\nFile: " + window.activeFile + "\nBaris: " + cek.baris + ", Kolom: " + cek.kolom + "\nKata yang salah: " + cek.kataSalah + (cek.kataBetul ? "\nYang betul: " + cek.kataBetul : "") + "\n\nArtinya: " + cek.pesan + "\n\nContoh salah: " + cek.contohSalah + "\nContoh betul: " + cek.contohBetul;
    if(outputEl) outputEl.textContent = teks;
    let indo = document.getElementById("indoBox");
    if(indo){ indo.style.display = "block"; indo.textContent = teks; }
    let tombol = document.getElementById("tombolErrorHasil");
    if(tombol) tombol.style.display = "flex";
    tampilLayar('hasil');
    return;
  }
  if(window.proyekMode==="1"){ if(window.activeFile.endsWith(".py")) return jalankanPython(); if(window.activeFile.endsWith(".lua")) return jalankanLua(); if(window.activeFile.endsWith(".js")) return jalankanJS1File(); if(outputEl) outputEl.textContent="Mode 1 File tidak bisa ditampilkan sebagai web."; tampilLayar('hasil'); return; }
  if(window.activeFile.endsWith(".py")) return jalankanPython(); if(window.activeFile.endsWith(".lua")) return jalankanLua();
  let html=window.FILES["index.html"]||"<h1>Belum ada index.html</h1>"; let css=Object.keys(window.FILES).filter(n=>n.endsWith(".css")).map(n=>window.FILES[n]).join("\n"); let js=Object.keys(window.FILES).filter(n=>n.endsWith(".js")).map(n=>window.FILES[n]).join("\n");
  let gabung = html.replace(/<script[^>]*src=["'][^"']+["'][^>]*><\/script>/gi, "");
  if(gabung.includes("</head>")) gabung=gabung.replace("</head>","<style>"+css+"</style></head>"); else gabung="<style>"+css+"</style>"+gabung;
  let jsAman = "<script>\nwindow.onerror=function(m){parent.postMessage({type:'err',msg:String(m)},'*')};\n" + js + "\n</script>";
  if(gabung.includes("</body>")) gabung=gabung.replace("</body>", jsAman + "</body>"); else gabung += jsAman;
  if(previewEl) previewEl.srcdoc=gabung; if(previewWrap) previewWrap.style.display="block"; if(outputEl) outputEl.textContent="Jalankan Web berhasil. File terisi: "+getFileTerisi().join(", ");
  tampilLayar('preview');
}
window.addEventListener("message", (e)=>{ if(e.data && e.data.type === 'err'){ tampilkanError("Error di Preview: " + e.data.msg); } });
function jalankanJS1File(){ try{ let logs=[]; let lamaLog=console.log; console.log=(...a)=>logs.push(a.join(" ")); let hasil=eval(editor.value); console.log=lamaLog; if(outputEl) outputEl.textContent=(logs.join("\n")+"\n"+(hasil!==undefined?"Hasil: "+hasil:"")).trim()||"Jalan, tapi tidak ada print."; tampilLayar('hasil'); }catch(e){ tampilkanError("Error JS: "+e.message); } }
async function jalankanPython(){
  saveEditor(); simpanDB();
  let code = editor.value || "";
  if(code.includes("input(")){ tampilkanError("Error: input() tidak bisa di web."); return; }
  tampilLoadingPython(true, "Sedang siapkan Python...", 10);
  if(outputEl) outputEl.textContent = "⏳ Tunggu, Python sedang disiapkan di belakang layar...";
  tampilLayar('hasil');
  if(!pythonWorker){
    try{ pythonWorker = new Worker("worker.js"); }
    catch(err){
      tampilLoadingPython(false);
      tampilkanError("Browser ini tidak dukung Worker: " + err.message + "\nCoba buka lewat GitHub Pages, jangan buka file langsung (file://).");
      return;
    }
    pythonWorker.onmessage = function(e){
      let data = e.data || {};
      if(data.tipe === "status"){
        tampilLoadingPython(true, data.teks, data.persen);
      } else if(data.tipe === "selesai"){
        tampilLoadingPython(false);
        if(outputEl) outputEl.textContent = data.hasil;
      } else if(data.tipe === "error"){
        tampilLoadingPython(false);
        tampilkanError("Error Python: " + data.pesan);
      }
    };
    pythonWorker.onerror = function(err){
      tampilLoadingPython(false);
      tampilkanError("Error Worker Python: " + (err.message || "Worker gagal jalan. Pastikan file worker.js ada di GitHub dan buka lewat https, bukan file://"));
    };
  }
  pythonWorker.postMessage({ tipe: "python", kode: code });
}
function jalankanLua(){ saveEditor(); simpanDB(); if(!window.fengari){ tampilkanError("Error: Fengari belum dimuat."); return; } try{ let out=[]; let L=fengari.luaL_newstate(); fengari.luaL_openlibs(L); fengari.lua_pushcfunction(L,(L2)=>{ let n=fengari.lua_gettop(L2); let arr=[]; for(let i=1;i<=n;i++) arr.push(fengari.lua_tojsstring(L2,i)); out.push(arr.join(" ")); return 0; }); fengari.lua_setglobal(L,"print"); let status=fengari.luaL_dostring(L, fengari.to_luastring(editor.value||"")); if(status!==0){ let err=fengari.lua_tojsstring(L,-1); tampilkanError("Error Lua: "+err); return; } if(outputEl) outputEl.textContent=out.join("\n")||"(Berjalan, tapi tidak ada print)"; tampilLayar('hasil'); }catch(e){ tampilkanError("Error Lua: "+e.message); } }
function gantiProyek(mode){ window.proyekMode=mode; document.getElementById("btn1File")?.classList.toggle("aktif",mode==="1"); document.getElementById("btn5File")?.classList.toggle("aktif",mode==="5"); let t1=document.getElementById("tabs1"); let ft=document.getElementById("fileTabs"); if(t1) t1.style.display=mode==="1"?"flex":"none"; if(ft) ft.style.display=mode==="1"?"none":"flex"; let ip=document.getElementById("infoProyek"); if(ip) ip.textContent="Proyek: "+(mode==="1"?"1 File":"File Dinamis"); }
let ukuranFont=14; function ubahUkuran(d){ ukuranFont=Math.max(10,Math.min(22,ukuranFont+d)); if(editor) editor.style.fontSize=ukuranFont+"px"; }
function layarPenuh(){ if(document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.(); }
// === PWA INSTALL BENERAN - BARU, GANTI YANG LAMA ===
let deferredPrompt = null;
let sudahInstall = false;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  let btns = document.querySelectorAll("button");
  btns.forEach(b => {
    if(b.textContent.includes("Install")){
      b.textContent = "⬇ Install Koding Kamu";
      b.style.background = "#111";
      b.style.color = "#fff";
      b.style.fontWeight = "800";
    }
  });
});
window.addEventListener("appinstalled", () => { deferredPrompt = null; sudahInstall = true; });
async function installPWA(){
  if(sudahInstall || window.matchMedia("(display-mode: standalone)").matches){
    alert("Koding Kamu sudah ter-install di HP kamu. Cek di menu HP / Layar Utama.");
    return;
  }
  if(deferredPrompt){
    deferredPrompt.prompt();
    let pilihan = await deferredPrompt.userChoice;
    if(pilihan.outcome === "accepted"){ alert("Terima kasih! Koding Kamu sedang di-install..."); }
    else { alert("Install dibatalkan. Kamu bisa coba lagi dari Pengaturan > Install."); }
    deferredPrompt = null;
    return;
  }
  let isIPhone = /iPhone|iPad|iPod/.test(navigator.userAgent);
  if(isIPhone){
    alert("Di iPhone: Tekan tombol Bagikan (kotak + panah ke atas) > Tambahkan ke Layar Utama > Tambah");
  } else {
    alert("Belum bisa Install otomatis.\n\nCoba:\n1. Refresh halaman ini dulu, tunggu 5 detik\n2. Di Chrome: titik 3 (kanan atas) > Install aplikasi / Tambahkan ke Layar Utama\n\nPastikan buka lewat https (GitHub Pages), bukan file://");
  }
}
function pakaiTemplate5(jenis){
  if(!confirm("Ganti semua file di proyek ini dengan template "+jenis+"?")) return;
  if(jenis==="ular"){ window.FILES={ "index.html":"<!DOCTYPE html><html><head><meta charset='utf-8'><link rel='stylesheet' href='style.css'></head><body><h2>Game Ular</h2><canvas id='c' width='300' height='300'></canvas><p id='skor'>Skor: 0</p><button id='btnMulai'>Mulai</button></body></html>", "style.css":"body{font-family:sans-serif;text-align:center}canvas{border:2px solid #333;background:#fff}", "script.js":"let c=document.getElementById('c');let x=c.getContext('2d');let ular=[{x:5,y:5}];let arah={x:1,y:0};let makan={x:8,y:8};let skor=0;let jalan=false;document.getElementById('btnMulai').onclick=function(){if(jalan)return;jalan=true;setInterval(gambar,150)};function gambar(){let kepala={x:ular[0].x+arah.x,y:ular[0].y+arah.y};ular.unshift(kepala);if(kepala.x===makan.x&&kepala.y===makan.y){skor++;document.getElementById('skor').textContent='Skor: '+skor;makan={x:Math.floor(Math.random()*15),y:Math.floor(Math.random()*15)}}else ular.pop();x.clearRect(0,0,300,300);x.fillStyle='red';x.fillRect(makan.x*20,makan.y*20,20,20);x.fillStyle='green';ular.forEach(p=>x.fillRect(p.x*20,p.y*20,20,20))}document.addEventListener('keydown',e=>{if(e.key==='ArrowUp')arah={x:0,y:-1};if(e.key==='ArrowDown')arah={x:0,y:1};if(e.key==='ArrowLeft')arah={x:-1,y:0};if(e.key==='ArrowRight')arah={x:1,y:0}})", "data.json":'{"nama":"Game Ular"}', "README.md":"# Game Ular" }; }
  if(jenis==="tugas"){ window.FILES={ "index.html":"<!DOCTYPE html><html><head><link rel='stylesheet' href='style.css'></head><body><h2>Daftar Tugas</h2><input id='t' placeholder='Tugas baru'><button id='btnTambah'>Tambah</button><ul id='list'></ul></body></html>", "style.css":"body{font-family:sans-serif;padding:20px}li{margin:6px 0}", "script.js":"document.getElementById('btnTambah').onclick=function(){let v=document.getElementById('t').value;if(!v)return;let li=document.createElement('li');li.textContent=v;li.onclick=function(){li.remove()};document.getElementById('list').appendChild(li);document.getElementById('t').value=''}", "data.json":'{"tugas":[]}', "README.md":"# Daftar Tugas" }; }
  if(jenis==="kalkulator"){ window.FILES={ "index.html":"<!DOCTYPE html><html><head><link rel='stylesheet' href='style.css'></head><body><h2>Kalkulator</h2><input id='a' type='number' placeholder='Angka 1'><input id='b' type='number' placeholder='Angka 2'><br><button id='btnTambah'>+</button><button id='btnKurang'>-</button><button id='btnKali'>x</button><button id='btnBagi'>:</button><p id='hasil'>Hasil: -</p></body></html>", "style.css":"body{font-family:sans-serif;text-align:center;padding:20px}input{padding:10px;margin:4px}button{padding:10px 16px;margin:4px}", "script.js":"function hitung(op){let a=Number(document.getElementById('a').value);let b=Number(document.getElementById('b').value);let h=0;if(op==='+')h=a+b;if(op==='-')h=a-b;if(op==='*')h=a*b;if(op==='/')h=a/b;document.getElementById('hasil').textContent='Hasil: '+h}document.getElementById('btnTambah').onclick=function(){hitung('+')};document.getElementById('btnKurang').onclick=function(){hitung('-')};document.getElementById('btnKali').onclick=function(){hitung('*')};document.getElementById('btnBagi').onclick=function(){hitung('/')};", "data.json":'{}', "README.md":"# Kalkulator" }; }
  window.activeFile="index.html"; renderTabs(); simpanDB(); jalankan();
}
(function(){ let s=document.getElementById("symbols"); if(!s) return; ["<",">","{","}","(",")","[","]",";","=","\"","'","/","_","-"].forEach(ch=>{ let b=document.createElement("button"); b.textContent=ch; b.onclick=()=>{ simpanUndo(); let pos=editor.selectionStart; editor.value=editor.value.slice(0,pos)+ch+editor.value.slice(pos); editor.focus(); editor.selectionStart=editor.selectionEnd=pos+1; saveEditor(); simpanDB(); }; s.appendChild(b); }); })();
(async()=>{
  let jatahBox = document.getElementById("jatahBox");
  if(jatahBox) jatahBox.textContent="Hari ini sudah tanya: "+getJatah().hitung+" / 50 kali";
  let id=new URLSearchParams(location.search).get("lihat");
  if(id){
    try{ let r=await fetch(getBackend()+"/lihat/"+id); let d=await r.json(); if(d.files){ buatProyekBaru("Dari Link " + id); window.FILES = d.files; window.activeFile = Object.keys(window.FILES)[0]; renderTabs(); simpanDB(); } else if(d.code){ editor.value=d.code; window.FILES[window.activeFile]=d.code; renderTabs(); simpanDB(); } else { let lama=await muatDB(); if(lama){ window.FILES=lama; let fa=await muatFileAktifDB(); if(fa && window.FILES[fa]) window.activeFile=fa; } renderTabs(); } }catch(e){ renderTabs(); }
  } else {
    if(DAFTAR_PROYEK.length){ let p = DAFTAR_PROYEK.find(x=>x.id===ID_PROYEK_AKTIF) || DAFTAR_PROYEK[0]; ID_PROYEK_AKTIF = p.id; window.FILES = p.files; window.activeFile = p.fileAktif && p.files[p.fileAktif] ? p.fileAktif : Object.keys(window.FILES)[0]; }
    else { let lama = await muatDB(); if(lama && Object.keys(lama).length){ window.FILES = lama; let fa = await muatFileAktifDB(); if(fa && window.FILES[fa]) window.activeFile = fa; } let idBaru = "p_" + Date.now(); DAFTAR_PROYEK.push({id:idBaru, nama:"Proyek Pertama", tanggal:new Date().toISOString(), files: JSON.parse(JSON.stringify(window.FILES)), fileAktif: window.activeFile}); ID_PROYEK_AKTIF = idBaru; simpanDaftarProyek(); }
    renderTabs();
  }
  renderDaftarProyek(); isiTerakhirBackup = JSON.stringify(window.FILES);
})();
updateDiskusiInfo();
updateTombolUndo();
