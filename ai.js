// === AI.JS - CUMA URUS AI + GAMBAR + JATAH MATI + DISKUSI ===
let modelPilih = "cepat";
let diskusiHistory = [];
let abortCtrl = null;
let gambarTerpilih = null;
let namaGambarTerpilih = "";
let errorTerakhir = "";
// JATAH DIMATIKAN - PAKAI SENDIRI, BEBAS TANYA SEPUASNYA
const MAX_JATAH = 999999;
function getBackend(){ return (document.getElementById("renderUrl")?.value || "https://code-5kb0.onrender.com").trim().replace(/\/$/,""); }
function getJatah(){ return {tgl: new Date().toDateString(), hitung: 0}; }
function tambahJatah(){ let jatahBox = document.getElementById("jatahBox"); if(jatahBox) jatahBox.textContent="Mode bebas - tanpa jatah, tanya sepuasnya"; return true; }
async function panggilBackend(path, body){
  abortCtrl=new AbortController(); let stopRow=document.getElementById("stopRow"); if(stopRow) stopRow.style.display="flex";
  try{ let res=await fetch(getBackend()+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:abortCtrl.signal}); return await res.json(); }catch(e){ if(e.name==="AbortError") return {error:"Dibatalkan"}; return {error:"Backend tidak bisa dihubungi. Cek Render sudah hidup?"}; }finally{ if(stopRow) stopRow.style.display="none"; }
}
function stopAI(){ if(abortCtrl) abortCtrl.abort(); }
function pilihModel(btn,mode){
  modelPilih=mode;
  document.querySelectorAll("#pilihanModel button").forEach(b=>b.classList.remove("aktif"));
  if(btn) btn.classList.add("aktif");
  let ket = { cepat: "GPT-OSS 120B • Groq • Cepat", bikin: "Particle-1 • OpenRouter • Bikin Kode", pintar: "Nemotron Ultra 550B • OpenRouter • Pintar", gambar: "Super VL • OpenRouter • Baca Gambar" };
  let elKet = document.getElementById("keteranganModel");
  if(elKet && ket[mode]) elKet.textContent = ket[mode];
  updateDiskusiInfo();
}
async function chatAI(){
  let chatInput = document.getElementById("chatInput");
  let outputEl = document.getElementById("output");
  let p=chatInput?.value.trim(); if(!p){ alert("Tulis dulu mau buat apa"); return; }
  if(!tambahJatah()) return; saveEditor(); simpanDB();
  if(outputEl) outputEl.textContent="Koding Kamu sedang membuat... tunggu...";
  tampilLayar('hasil');
  let data=await panggilBackend("/buat",{permintaan:p, files:window.FILES, file:window.activeFile, model:modelPilih, proyek:window.proyekMode||"5", history:diskusiHistory, gambar:gambarTerpilih});
  if(data.error){ tampilkanError(data.error); return; }
  if(data.files){ window.FILES={...window.FILES,...data.files}; Object.keys(window.FILES).forEach(k=>{ if(!window.FILES[k] || !window.FILES[k].trim()) delete window.FILES[k]; }); if(!Object.keys(window.FILES).length) window.FILES={"index.html":"<h1>Halo</h1>"}; window.activeFile=Object.keys(window.FILES)[0]; renderTabs(); simpanDB(); }
  if(outputEl) outputEl.textContent=(data.hasil||"Selesai dibuat.") + (data.model ? " | Model: " + data.model : "");
  tampilLayar('hasil');
  tambahRiwayat(p);
}
function betulkan(){ betulkanPerFile(); }
async function betulkanPerFile(){
  let outputEl = document.getElementById("output");
  let editor = document.getElementById("codeBos");
  let cek = cekSyntax();
  if(!cek.aman){
    let sebelum = editor.value;
    betulkanOtomatis();
    if(editor.value !== sebelum) return;
  }
  if(!tambahJatah()) return; saveEditor(); simpanDB(); if(outputEl) outputEl.textContent="Memperbaiki "+window.activeFile+"... (error susah, pakai AI)"; tampilLayar('hasil');
  let data=await panggilBackend("/betulkan",{files:window.FILES, fileAktif:window.activeFile, model:modelPilih, proyek:window.proyekMode||"5", gambar:gambarTerpilih});
  if(data.error){ tampilkanError(data.error); return; }
  if(data.files && data.files[window.activeFile]){ window.FILES=data.files; editor.value=window.FILES[window.activeFile]; renderTabs(); simpanDB(); }
  if(outputEl) outputEl.textContent=data.hasil||("Selesai! "+window.activeFile+" dibetulkan");
  tampilLayar('hasil');
}
async function betulkanSemua(){
  let outputEl = document.getElementById("output");
  if(!tambahJatah()) return; saveEditor(); simpanDB(); if(!confirm("Betulkan semua file? Ini lebih lama.")) return; if(outputEl) outputEl.textContent="Memperbaiki semua file..."; tampilLayar('hasil');
  let data=await panggilBackend("/betulkan",{files:window.FILES, model:modelPilih, proyek:window.proyekMode||"5", gambar:gambarTerpilih});
  if(data.error){ tampilkanError(data.error); return; }
  if(data.files){ window.FILES=data.files; let editor = document.getElementById("codeBos"); editor.value=window.FILES[window.activeFile]; renderTabs(); simpanDB(); }
  if(outputEl) outputEl.textContent=data.hasil||"Selesai! Semua dibetulkan";
  tampilLayar('hasil');
}
async function jelaskanKode(){
  let outputEl = document.getElementById("output");
  let editor = document.getElementById("codeBos");
  if(errorTerakhir || !cekSyntax().aman){ jelaskanError(); return; }
  saveEditor(); if(outputEl) outputEl.textContent="Koding Kamu sedang menjelaskan..."; tampilLayar('hasil'); let indo=document.getElementById("indoBox");
  let data=await panggilBackend("/jelaskan",{files:window.FILES, code:editor.value, model:modelPilih, gambar:gambarTerpilih});
  let teks=data.hasil||data.error||"Tidak bisa menjelaskan"; if(indo){ indo.style.display="block"; indo.textContent=teks; } if(outputEl) outputEl.textContent="Penjelasan sudah muncul di Tab Hasil di kotak kuning.";
  tampilLayar('hasil');
}
async function terjemahkanKe(ke){
  let editor = document.getElementById("codeBos");
  let outputEl = document.getElementById("output");
  let code = editor?.value.trim();
  if(!code){ alert("Code masih kosong"); return; }
  let nama = window.activeFile || "main.py";
  let dari = "python";
  if(nama.endsWith(".js")) dari = "javascript";
  else if(nama.endsWith(".cpp")) dari = "cpp";
  else if(nama.endsWith(".java")) dari = "java";
  else if(nama.endsWith(".php")) dari = "php";
  else if(nama.endsWith(".go")) dari = "go";
  else if(nama.endsWith(".lua")) dari = "lua";
  else if(nama.endsWith(".rb")) dari = "ruby";
  if(dari === ke){ alert("Sudah sama, dari " + dari + " ke " + ke + ". Pilih yang lain."); return; }
  if(outputEl) outputEl.textContent = "Render sedang terjemahkan " + dari + " -> " + ke + "... tunggu...";
  tampilLayar('hasil');
  let data = await panggilBackend("/terjemahkan", { code: code, dari: dari, ke: ke, model: modelPilih });
  if(data.error){ tampilkanError(data.error); return; }
  if(data.hasil){
    if(editor) editor.value = data.hasil;
    saveEditor(); simpanDB(); renderTabs();
    if(outputEl) outputEl.textContent = "Selesai! " + dari + " -> " + ke + ".\n" + (data.penjelasan || "");
    tampilLayar('hasil');
  }
}
async function terjemahkanDariDropdown(){
  let pilih = document.getElementById("pilihTerjemah");
  let ke = pilih ? pilih.value : "php";
  terjemahkanKe(ke);
}
async function jalankanDiRender(){
  let editor = document.getElementById("codeBos");
  let outputEl = document.getElementById("output");
  let code = editor?.value.trim();
  if(!code){ alert("Code masih kosong"); return; }
  let nama = window.activeFile || "main.py";
  let bahasa = "python";
  if(nama.endsWith(".js")) bahasa = "js";
  else if(nama.endsWith(".cpp") || nama.endsWith(".c++")) bahasa = "cpp";
  else if(nama.endsWith(".c")) bahasa = "c";
  else if(nama.endsWith(".java")) bahasa = "java";
  else if(nama.endsWith(".php")) bahasa = "php";
  else if(nama.endsWith(".go")) bahasa = "go";
  else if(nama.endsWith(".rb")) bahasa = "ruby";
  else if(nama.endsWith(".lua")) bahasa = "lua";
  else if(nama.endsWith(".rs")) bahasa = "rust";
  let tanya = prompt("Jalankan di Render sebagai bahasa apa? (python / js / cpp / c / java / php / go / ruby / lua / rust)", bahasa);
  if(!tanya) return;
  bahasa = tanya.toLowerCase().trim();
  let input = "";
  if(code.includes("input(") || code.includes("scanf") || code.includes("cin >>") || code.includes("readline")){
    input = prompt("Code ini butuh input. Tulis inputnya, pisahkan dengan Enter kalau banyak:", "") || "";
  }
  if(outputEl) outputEl.textContent = "Render sedang jalankan " + bahasa + "... tunggu 5 detik...";
  tampilLayar('hasil');
  let data = await panggilBackend("/jalankan", { code: code, bahasa: bahasa, input: input });
  if(data.error){ tampilkanError(data.error); return; }
  if(outputEl) outputEl.textContent = "=== Hasil dari Render (" + bahasa + ") ===\n" + (data.hasil || "Tidak ada output");
  tampilLayar('hasil');
}
async function jalankanDiHP(){
  if(typeof jalankanKodeHP === "function"){ jalankanKodeHP(); return; }
  if(typeof jalankanPythonHP === "function"){ jalankanPythonHP(); return; }
  jalankanDiRender();
}
function toggleDiskusi(){ tampilLayar('diskusi'); }
function baruDiskusi(){ diskusiHistory=[]; let diskusiBox = document.getElementById("diskusiBox"); if(diskusiBox) diskusiBox.innerHTML=""; updateDiskusiInfo(); }
function updateDiskusiInfo(){ let diskusiInfo = document.getElementById("diskusiInfo"); if(diskusiInfo) diskusiInfo.textContent=`Mode: ${modelPilih} | Diskusi: ${diskusiHistory.length/2|0}/5 | Mode bebas`; }
async function kirimDiskusi(){
  let inp=document.getElementById("diskusiInput"); let teks=inp?.value.trim(); if(!teks) return; saveEditor(); simpanDB(); tambahBubble(teks,"me"); inp.value=""; diskusiHistory.push({role:"user",text:teks}); tambahBubble("Mengetik...","ai");
  let data=await panggilBackend("/buat",{modeDiskusi:true, history:diskusiHistory, files:window.FILES, model:modelPilih, gambar:gambarTerpilih});
  let box=document.querySelector(".bubble.ai:last-child"); if(box) box.remove(); let jawab=data.hasil||data.error||"Tidak ada jawaban"; tambahBubble(jawab,"ai"); diskusiHistory.push({role:"model",text:jawab}); if(diskusiHistory.length>10) diskusiHistory=diskusiHistory.slice(-10); updateDiskusiInfo();
}
function tambahBubble(teks,siapa){ let diskusiBox = document.getElementById("diskusiBox"); if(!diskusiBox) return; let d=document.createElement("div"); d.className="bubble "+siapa; d.textContent=teks; diskusiBox.appendChild(d); diskusiBox.scrollTop=diskusiBox.scrollHeight; }
function tambahRiwayat(teks){ let list=document.getElementById("riwayatList"); if(!list) return; if(list.textContent.includes("Belum ada")) list.innerHTML=""; let d=document.createElement("div"); d.textContent=teks.slice(0,60); let chatInput = document.getElementById("chatInput"); d.onclick=()=>{ if(chatInput) chatInput.value=teks; }; list.prepend(d); }
async function bagikan(){ saveEditor(); simpanDB(); let editor = document.getElementById("codeBos"); let data=await panggilBackend("/simpan",{code:editor.value, files:window.FILES, proyek:window.proyekMode||"5"}); if(data.id){ let link=location.origin+location.pathname+"?lihat="+data.id; let box=document.getElementById("linkBox"); if(box) box.style.display="block"; let inp=document.getElementById("linkHasil"); if(inp) inp.value=link; tampilLayar('hasil'); } else alert("Gagal bagikan"); }
function salinLink(){ let i=document.getElementById("linkHasil"); if(i){ i.select(); navigator.clipboard.writeText(i.value); alert("Link disalin"); } }
function pilihGambar(file, sumber){
  if(!file) return;
  let reader = new FileReader();
  reader.onload = function(e){
    let img = new Image();
    img.onload = function(){
      let canvas = document.createElement("canvas");
      let max = 1024;
      let w = img.width, h = img.height;
      if(w > max){ h = h * max / w; w = max; }
      if(h > max){ w = w * max / h; h = max; }
      canvas.width = w; canvas.height = h;
      canvas.getContext("2d").drawImage(img, 0, 0, w, h);
      gambarTerpilih = canvas.toDataURL("image/jpeg", 0.8);
      namaGambarTerpilih = sumber + ": " + file.name;
      let wrap = document.getElementById("gambarWrap");
      let prev = document.getElementById("gambarPreview");
      let nama = document.getElementById("gambarNama");
      if(wrap) wrap.style.display = "flex";
      if(prev) prev.src = gambarTerpilih;
      if(nama) nama.textContent = namaGambarTerpilih;
      let outputEl = document.getElementById("output");
      if(outputEl) outputEl.textContent = "Gambar dari " + sumber + " sudah terpilih. Sekarang tulis pertanyaan, lalu tekan Buatkan.";
      tampilLayar('hasil');
      let btns = document.querySelectorAll("#pilihanModel button");
      btns.forEach(b=>b.classList.remove("aktif"));
      if(btns[3]) btns[3].classList.add("aktif");
      modelPilih = "gambar";
      let ket = document.getElementById("keteranganModel");
      if(ket) ket.textContent = "Super VL • OpenRouter • Baca Gambar";
      updateDiskusiInfo();
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}
function hapusGambar(){
  gambarTerpilih = null; namaGambarTerpilih = "";
  let wrap = document.getElementById("gambarWrap");
  if(wrap) wrap.style.display = "none";
  let g = document.getElementById("inputGaleri"); if(g) g.value = "";
  let k = document.getElementById("inputKamera"); if(k) k.value = "";
  let outputEl = document.getElementById("output");
  if(outputEl) outputEl.textContent = "Gambar dibuang.";
  tampilLayar('hasil');
}
// === TES OTOMATIS - PENCET 1X, CEK SEMUA ===
async function tesSemua(){
  let outputEl = document.getElementById("output");
  if(outputEl) outputEl.textContent = "🧪 Lagi tes semua...\n";
  tampilLayar('hasil');
  let hasil = [];
  try{ let r = await fetch(getBackend()+"/health"); let t = await r.text(); hasil.push((t.includes("Hidup") ? "✅" : "❌") + " Server: " + t); }catch(e){ hasil.push("❌ Server: tidak bisa dihubungi"); }
  try{ let d = await panggilBackend("/jalankan", {code:"print(2+3)", bahasa:"python", input:""}); hasil.push((String(d.hasil||"").includes("5") ? "✅" : "❌") + " Jalankan Python: " + (d.hasil||d.error||"")); }catch(e){ hasil.push("❌ Jalankan Python: error"); }
  try{ let d = await panggilBackend("/terjemahkan", {code:"print('halo')", dari:"python", ke:"javascript", model:"cepat"}); hasil.push((String(d.hasil||"").includes("console.log") ? "✅" : "❌") + " Terjemahkan: " + (d.hasil||"").slice(0,80)); }catch(e){ hasil.push("❌ Terjemahkan: error"); }
  if(outputEl) outputEl.textContent = "=== HASIL TES OTOMATIS ===\n" + hasil.join("\n");
}
