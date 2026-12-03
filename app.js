// === APP.JS FINAL - 10 FILE BEBAS + BACKEND ===
let FILES = {
  "index.html": "<h1>Halo</h1>\n<p>Pilih template di atas, lalu Jalankan</p>",
  "style.css": "body{font-family:sans-serif;padding:20px;}",
  "script.js": "console.log('jalan');",
  "data.json": "{}",
  "README.md": "# Proyek Saya"
};
let activeFile = "index.html";
let proyekMode = "5"; // 5 = 10 file, 1 = robot
let modelPilih = "hemat";
let diskusiHistory = [];
let abortCtrl = null;
const MAX_FILE = 10;

const tabsEl = document.getElementById("fileTabs");
const editor = document.getElementById("codeBos");
const chatInput = document.getElementById("chatInput");
const outputEl = document.getElementById("output");
const previewEl = document.getElementById("preview");
const previewWrap = document.getElementById("previewWrap");
const infoBaris = document.getElementById("infoBaris");
const jatahBox = document.getElementById("jatahBox");
const diskusiBox = document.getElementById("diskusiBox");
const diskusiInfo = document.getElementById("diskusiInfo");

function getBackend(){
  return (document.getElementById("renderUrl")?.value || "https://coding-bos-backend.onrender.com").trim().replace(/\/$/,"");
}
function getJatah(){
  let tgl = new Date().toDateString();
  let d = JSON.parse(localStorage.getItem("jatah")||"{}");
  if(d.tgl!==tgl) d={tgl,hitung:0};
  return d;
}
function tambahJatah(){
  let d=getJatah(); d.hitung++; localStorage.setItem("jatah",JSON.stringify(d));
  if(jatahBox) jatahBox.textContent="Hari ini sudah tanya: "+d.hitung+" kali";
}
if(jatahBox) jatahBox.textContent="Hari ini sudah tanya: "+getJatah().hitung+" kali";

// === TAB 10 FILE ===
function renderTabs(){
  if(!tabsEl) return;
  tabsEl.innerHTML="";
  Object.keys(FILES).forEach(name=>{
    let b=document.createElement("button");
    b.textContent=name;
    b.className = name===activeFile ? "tab active" : "tab";
    b.onclick=()=>{ saveEditor(); activeFile=name; editor.value=FILES[name]; updateInfo(); renderTabs(); };
    let timer;
    b.addEventListener("touchstart",()=>{ timer=setTimeout(()=>manageFile(name),500); });
    b.addEventListener("touchend",()=>clearTimeout(timer));
    b.oncontextmenu=(e)=>{ e.preventDefault(); manageFile(name); };
    tabsEl.appendChild(b);
  });
  let add=document.createElement("button");
  add.textContent="+ File"; add.className="tab add"; add.onclick=addFile;
  tabsEl.appendChild(add);
  editor.value=FILES[activeFile]||"";
  updateInfo();
}
function updateInfo(){
  if(infoBaris) infoBaris.textContent="Berkas: "+activeFile+" ("+Object.keys(FILES).length+"/10)";
}
function saveEditor(){ if(activeFile && editor) FILES[activeFile]=editor.value; }
function onKetik(){ saveEditor(); updateInfo(); }
function addFile(){
  if(Object.keys(FILES).length>=MAX_FILE){ alert("Sudah 10 file, hapus dulu satu"); return; }
  let name=prompt("Nama file baru (contoh: player.js, musuh.css):");
  if(!name) return; name=name.trim();
  if(!name.includes(".")){ alert("Harus ada titiknya, contoh: player.js"); return; }
  if(FILES[name]){ alert("File sudah ada"); return; }
  FILES[name]=""; activeFile=name; renderTabs();
}
function manageFile(name){
  let pilih=prompt("File: "+name+"\nKetik: GANTI / HAPUS / batal");
  if(!pilih) return; pilih=pilih.toLowerCase().trim();
  if(pilih==="hapus"){
    if(Object.keys(FILES).length<=1){ alert("Minimal 1 file"); return; }
    if(!confirm("Hapus "+name+"?")) return;
    delete FILES[name]; activeFile=Object.keys(FILES)[0]; renderTabs();
  }
  if(pilih==="ganti"){
    let baru=prompt("Nama baru untuk "+name);
    if(!baru||!baru.includes(".")){ alert("Harus ada titiknya"); return; }
    if(FILES[baru]){ alert("Nama sudah dipakai"); return; }
    FILES[baru]=FILES[name]; delete FILES[name];
    if(activeFile===name) activeFile=baru; renderTabs();
  }
}
function tukarFile(nama){
  // Untuk mode 1 file lama
  if(FILES[nama]!==undefined){ saveEditor(); activeFile=nama; editor.value=FILES[nama]; renderTabs(); }
}

// === JALANKAN ===
function jalankan(){
  saveEditor();
  if(proyekMode==="1"){
    if(outputEl) outputEl.textContent="Mode 1 File: copy code ke tempat lain / tekan Perbaiki untuk cek.";
    return;
  }
  let html=FILES["index.html"]||"<h1>Belum ada index.html</h1>";
  let css=Object.keys(FILES).filter(n=>n.endsWith(".css")).map(n=>FILES[n]).join("\n");
  let js=Object.keys(FILES).filter(n=>n.endsWith(".js")).map(n=>FILES[n]).join("\n");
  let gabung=html;
  if(gabung.includes("</head>")) gabung=gabung.replace("</head>","<style>"+css+"</style></head>");
  else gabung="<style>"+css+"</style>"+gabung;
  gabung+="<script>\n"+js+"\n</script>";
  if(previewEl){ previewEl.srcdoc=gabung; }
  if(previewWrap) previewWrap.style.display="block";
  if(outputEl) outputEl.textContent="Jalankan berhasil. File: "+Object.keys(FILES).join(", ");
}

// === PANGGIL BACKEND ===
async function panggilBackend(path, body){
  abortCtrl=new AbortController();
  document.getElementById("stopRow").style.display="flex";
  try{
    let res=await fetch(getBackend()+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:abortCtrl.signal});
    return await res.json();
  }catch(e){
    if(e.name==="AbortError") return {error:"Dibatalkan"};
    return {error:"Backend tidak bisa dihubungi. Cek Render sudah hidup?"};
  }finally{
    document.getElementById("stopRow").style.display="none";
  }
}
function stopGemini(){ if(abortCtrl) abortCtrl.abort(); }

// === BUATKAN ===
async function chatAI(){
  let p=chatInput?.value.trim();
  if(!p){ alert("Tulis dulu mau buat apa"); return; }
  saveEditor(); tambahJatah();
  if(outputEl) outputEl.textContent="Gemini sedang membuat... tunggu...";
  let data=await panggilBackend("/buat",{permintaan:p, files:FILES, file:activeFile, model:modelPilih, proyek:proyekMode, history:diskusiHistory});
  if(data.error){ if(outputEl) outputEl.textContent=data.error; return; }
  if(data.files){
    FILES={...FILES,...data.files};
    // Batasi 10
    let keys=Object.keys(FILES); if(keys.length>10){ keys.slice(10).forEach(k=>delete FILES[k]); }
    activeFile=Object.keys(FILES)[0]; renderTabs();
  }
  if(outputEl) outputEl.textContent=data.hasil||"Selesai dibuat.";
  tambahRiwayat(p);
}
function betulkan(){ betulkanPerFile(); }

// === BETULKAN PER-FILE (UTAMA) ===
async function betulkanPerFile(){
  saveEditor(); tambahJatah();
  if(outputEl) outputEl.textContent="Memperbaiki "+activeFile+"...";
  let data=await panggilBackend("/betulkan",{files:FILES, fileAktif:activeFile, model:modelPilih, proyek:proyekMode});
  if(data.error){ if(outputEl) outputEl.textContent=data.error; return; }
  if(data.files && data.files[activeFile]){
    FILES=data.files; editor.value=FILES[activeFile]; renderTabs();
  }
  if(outputEl) outputEl.textContent=data.hasil||("Selesai! "+activeFile+" dibetulkan");
}
// === BETULKAN SEMUA ===
async function betulkanSemua(){
  saveEditor(); tambahJatah();
  if(!confirm("Betulkan semua file? Ini lebih lama.")) return;
  if(outputEl) outputEl.textContent="Memperbaiki semua file...";
  let data=await panggilBackend("/betulkan",{files:FILES, model:modelPilih, proyek:proyekMode});
  if(data.files){ FILES=data.files; editor.value=FILES[activeFile]; renderTabs(); }
  if(outputEl) outputEl.textContent=data.hasil||"Selesai! Semua dibetulkan";
}
// === JELASKAN ===
async function jelaskanKode(){
  saveEditor();
  if(outputEl) outputEl.textContent="Gemini sedang menjelaskan...";
  let indo=document.getElementById("indoBox");
  let data=await panggilBackend("/jelaskan",{files:FILES, code:editor.value, model:modelPilih});
  let teks=data.hasil||data.error||"Tidak bisa menjelaskan";
  if(indo){ indo.style.display="block"; indo.textContent=teks; }
  if(outputEl) outputEl.textContent="Penjelasan sudah muncul di kotak kuning.";
}

// === DISKUSI ===
function toggleDiskusi(){
  let w=document.getElementById("diskusiWrap");
  let panah=document.getElementById("diskusiPanah");
  let buka=w.style.display==="none";
  w.style.display=buka?"block":"none";
  if(panah) panah.textContent=buka?"▲ Tutup":"▼ Buka";
}
function baruDiskusi(){ diskusiHistory=[]; if(diskusiBox) diskusiBox.innerHTML=""; updateDiskusiInfo(); }
function updateDiskusiInfo(){
  if(diskusiInfo) diskusiInfo.textContent=`Mode: ${modelPilih} | Diskusi: ${diskusiHistory.length/2|0}/5 | Hari ini: ${getJatah().hitung} tanya`;
}
async function kirimDiskusi(){
  let inp=document.getElementById("diskusiInput");
  let teks=inp?.value.trim(); if(!teks) return;
  saveEditor();
  tambahBubble(teks,"me"); inp.value="";
  diskusiHistory.push({role:"user",text:teks});
  tambahBubble("Mengetik...","ai");
  let data=await panggilBackend("/buat",{modeDiskusi:true, history:diskusiHistory, files:FILES, model:modelPilih});
  let box=document.querySelector(".bubble.ai:last-child");
  if(box) box.remove();
  let jawab=data.hasil||data.error||"Tidak ada jawaban";
  tambahBubble(jawab,"ai");
  diskusiHistory.push({role:"model",text:jawab});
  if(diskusiHistory.length>10) diskusiHistory=diskusiHistory.slice(-10);
  updateDiskusiInfo();
}
function tambahBubble(teks,siapa){
  if(!diskusiBox) return;
  let d=document.createElement("div"); d.className="bubble "+siapa; d.textContent=teks;
  diskusiBox.appendChild(d); diskusiBox.scrollTop=diskusiBox.scrollHeight;
}

// === TEMPLATE ===
function pakaiTemplate5(jenis){
  if(!confirm("Ganti semua file dengan template "+jenis+"?")) return;
  if(jenis==="ular"){
    FILES={
      "index.html":"<!DOCTYPE html><html><head><meta charset='utf-8'><link rel='stylesheet' href='style.css'></head><body><h2>Game Ular</h2><canvas id='c' width='300' height='300'></canvas><p id='skor'>Skor: 0</p><button onclick='mulai()'>Mulai</button><script src='script.js'></script></body></html>",
      "style.css":"body{font-family:sans-serif;text-align:center}canvas{border:2px solid #333;background:#fff}",
      "script.js":"let c=document.getElementById('c');let x=c.getContext('2d');let ular=[{x:5,y:5}];let arah={x:1,y:0};let makan={x:8,y:8};let skor=0;function mulai(){setInterval(gambar,150)}function gambar(){let kepala={x:ular[0].x+arah.x,y:ular[0].y+arah.y};ular.unshift(kepala);if(kepala.x===makan.x&&kepala.y===makan.y){skor++;document.getElementById('skor').textContent='Skor: '+skor;makan={x:Math.floor(Math.random()*15),y:Math.floor(Math.random()*15)}}else ular.pop();x.clearRect(0,0,300,300);x.fillStyle='red';x.fillRect(makan.x*20,makan.y*20,20,20);x.fillStyle='green';ular.forEach(p=>x.fillRect(p.x*20,p.y*20,20,20))}document.addEventListener('keydown',e=>{if(e.key==='ArrowUp')arah={x:0,y:-1};if(e.key==='ArrowDown')arah={x:0,y:1};if(e.key==='ArrowLeft')arah={x:-1,y:0};if(e.key==='ArrowRight')arah={x:1,y:0}})",
      "data.json":'{"nama":"Game Ular"}',
      "README.md":"# Game Ular\nTekan Mulai, pakai panah keyboard."
    };
  }
  if(jenis==="tugas"){
    FILES={
      "index.html":"<!DOCTYPE html><html><head><link rel='stylesheet' href='style.css'></head><body><h2>Daftar Tugas</h2><input id='t' placeholder='Tugas baru'><button onclick='tambah()'>Tambah</button><ul id='list'></ul><script src='script.js'></script></body></html>",
      "style.css":"body{font-family:sans-serif;padding:20px}li{margin:6px 0}",
      "script.js":"function tambah(){let v=document.getElementById('t').value;if(!v)return;let li=document.createElement('li');li.textContent=v;li.onclick=()=>li.remove();document.getElementById('list').appendChild(li);document.getElementById('t').value=''}",
      "data.json":'{"tugas":[]}',
      "README.md":"# Daftar Tugas\nKlik tugas untuk hapus."
    };
  }
  if(jenis==="kalkulator"){
    FILES={
      "index.html":"<!DOCTYPE html><html><head><link rel='stylesheet' href='style.css'></head><body><h2>Kalkulator</h2><input id='a' type='number'><input id='b' type='number'><br><button onclick='hitung(\"+\")'>+</button><button onclick='hitung(\"-\")'>-</button><button onclick='hitung(\"*\")'>x</button><button onclick='hitung(\"/\")'>:</button><p id='hasil'></p><script src='script.js'></script></body></html>",
      "style.css":"body{font-family:sans-serif;text-align:center;padding:20px}input{padding:10px;margin:4px}button{padding:10px 16px;margin:4px}",
      "script.js":"function hitung(op){let a=Number(document.getElementById('a').value);let b=Number(document.getElementById('b').value);let h=op==='+'?a+b:op==='-'?a-b:op==='*'?a*b:a/b;document.getElementById('hasil').textContent='Hasil: '+h}",
      "data.json":'{}',
      "README.md":"# Kalkulator"
    };
  }
  activeFile="index.html"; renderTabs(); jalankan();
}

// === LAINNYA ===
function pilihModel(btn,mode){
  modelPilih=mode;
  document.querySelectorAll("#pilihanModel button").forEach(b=>b.classList.remove("aktif"));
  if(btn) btn.classList.add("aktif");
  updateDiskusiInfo();
}
function gantiProyek(mode){
  proyekMode=mode;
  document.getElementById("btn1File")?.classList.toggle("aktif",mode==="1");
  document.getElementById("btn5File")?.classList.toggle("aktif",mode==="5");
  let t1=document.getElementById("tabs1"); let ft=document.getElementById("fileTabs");
  if(t1) t1.style.display=mode==="1"?"flex":"none";
  if(ft) ft.style.display=mode==="1"?"none":"flex";
  let ip=document.getElementById("infoProyek"); if(ip) ip.textContent="Proyek: "+(mode==="1"?"1 File":"10 File");
}
function gantiMode(){ document.body.classList.toggle("light"); }
let ukuranFont=14;
function ubahUkuran(d){ ukuranFont=Math.max(10,Math.min(22,ukuranFont+d)); if(editor) editor.style.fontSize=ukuranFont+"px"; }
function layarPenuh(){ if(document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.(); }
function installPWA(){ alert("Di Chrome: titik 3 > Tambahkan ke Layar Utama / Install App"); }
function salinKode(){ saveEditor(); navigator.clipboard.writeText(editor.value).then(()=>alert("Disalin: "+activeFile)); }
function salinLink(){ let i=document.getElementById("linkHasil"); if(i){ i.select(); navigator.clipboard.writeText(i.value); alert("Link disalin"); } }
async function bagikan(){
  saveEditor();
  let data=await panggilBackend("/simpan",{code:editor.value, files:FILES, proyek:proyekMode});
  if(data.id){
    let link=location.origin+location.pathname+"?lihat="+data.id;
    let box=document.getElementById("linkBox"); if(box) box.style.display="block";
    let inp=document.getElementById("linkHasil"); if(inp) inp.value=link;
  } else alert("Gagal bagikan");
}
function download(){
  saveEditor();
  let blob=new Blob([editor.value],{type:"text/plain"});
  let a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=activeFile; a.click();
}
function bersihkan(){
  if(!confirm("Hapus isi file "+activeFile+"?")) return;
  FILES[activeFile]=""; editor.value=""; renderTabs();
}
function tambahRiwayat(teks){
  let list=document.getElementById("riwayatList"); if(!list) return;
  if(list.textContent.includes("Belum ada")) list.innerHTML="";
  let d=document.createElement("div"); d.textContent=teks.slice(0,60); d.onclick=()=>{ if(chatInput) chatInput.value=teks; };
  list.prepend(d);
}
// Simbol cepat
(function(){
  let s=document.getElementById("symbols"); if(!s) return;
  ["<",">","{","}","(",")","[","]",";","=","\"","'","/","_","-"].forEach(ch=>{
    let b=document.createElement("button"); b.textContent=ch;
    b.onclick=()=>{ let pos=editor.selectionStart; editor.value=editor.value.slice(0,pos)+ch+editor.value.slice(pos); editor.focus(); editor.selectionStart=editor.selectionEnd=pos+1; saveEditor(); };
    s.appendChild(b);
  });
})();

// Load dari link ?lihat=
(async()=>{
  let id=new URLSearchParams(location.search).get("lihat");
  if(id){
    try{
      let r=await fetch(getBackend()+"/lihat/"+id); let d=await r.json();
      if(d.files){ FILES=d.files; activeFile=Object.keys(FILES)[0]; }
      else if(d.code){ editor.value=d.code; FILES[activeFile]=d.code; }
      renderTabs();
    }catch(e){}
  } else renderTabs();
})();
updateDiskusiInfo();
