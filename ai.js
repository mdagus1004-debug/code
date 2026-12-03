let modelPilih = "cepat";
let diskusiHistory = [];
let abortCtrl = null;
let gambarTerpilih = null;
let namaGambarTerpilih = "";
let errorTerakhir = "";
let hasilAIterakhir = "";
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

// --- BARU: perintah tukang, biar hasil pendek ---
function perintahTukang(teks){
  return "Kamu adalah tukang betulkan kode saya. " +
  "ATURAN TUKANG: 1) Jangan cerita panjang. 2) Jangan jelaskan teori. 3) Jangan ulang file yang tidak berubah. " +
  "4) Langsung kasih file yang sudah betul, lengkap dari atas sampai bawah. " +
  "5) Kalau harus menjelaskan, maksimal 1 kalimat saja. " +
  "Permintaan saya: " + teks;
}

// ============ BARU: 2 PROMPT, 2 FUNGSI DISKUSI ============
// PROMPT 1: JELASKAN - boleh panjang lebar
const PROMPT_JELASKAN = "Kamu adalah guru koding. Jelaskan dengan panjang lebar, bahasa Indonesia sederhana. Jelaskan: apa yang salah, kenapa salah, di baris berapa, cara betulkannya. Boleh cerita panjang. JANGAN kasih kode lengkap, contoh kecil saja.";

// PROMPT 2: BUAT KODE - kode saja, tanpa cerita
const PROMPT_BUAT_KODE = "Kamu adalah mesin pembuat kode. ATURAN WAJIB: 1) Jawab HANYA dengan kode lengkap, 1 blok kode saja. 2) DILARANG menjelaskan, DILARANG cerita, DILARANG bilang 'berikut', 'sudah diperbaiki'. 3) DILARANG potong kode. Kirim sampai habis walau ratusan baris. 4) Jangan ada kata-kata di luar kode.";

function ambilKodeDariTeks(teks){
  if(!teks) return "";
  let m = teks.match(/```(?:\w+)?\n([\s\S]*?)```/);
  if(m) return m[1].trim();
  return teks.trim();
}
function tampilkanHasilAI(judul, teksPanjang){
  let outputEl = document.getElementById("output");
  if(!outputEl) return;
  hasilAIterakhir = ambilKodeDariTeks(teksPanjang || "");
  outputEl.textContent = "✅ " + judul + "\n\nFile sudah siap.\nTinggal tekan tombol di bawah.";
  let lama = document.getElementById("tombolHasilAI");
  if(lama) lama.remove();
  let wrap = document.createElement("div");
  wrap.id = "tombolHasilAI";
  wrap.style.display = "flex";
  wrap.style.gap = "8px";
  wrap.style.marginTop = "10px";
  wrap.innerHTML = '<button onclick="pakaiHasilAI()">✅ Pakai File Ini</button><button onclick="salinHasilAI()">📋 Salin File</button>';
  outputEl.after(wrap);
}
function pakaiHasilAI(){
  let editor = document.getElementById("codeBos");
  if(!hasilAIterakhir){ alert("Belum ada hasil AI."); return; }
  if(editor) editor.value = hasilAIterakhir;
  saveEditor(); simpanDB(); renderTabs();
  alert("Sudah diganti! Tinggal tekan JALANKAN.");
}
function salinHasilAI(){
  if(!hasilAIterakhir){ alert("Belum ada hasil AI."); return; }
  navigator.clipboard.writeText(hasilAIterakhir).then(()=>alert("File disalin, tinggal paste."));
}
async function chatAI(){
  let chatInput = document.getElementById("chatInput");
  let outputEl = document.getElementById("output");
  let p=chatInput?.value.trim(); if(!p){ alert("Tulis dulu mau buat apa"); return; }
  if(!tambahJatah()) return; saveEditor(); simpanDB();
  if(outputEl) outputEl.textContent="Koding Kamu sedang membuat... tunggu...";
  tampilLayar('hasil');
  let data=await panggilBackend("/buat",{permintaan:p, files:App.files, file:App.activeFile, model:modelPilih, proyek:App.proyekMode||"5", history:diskusiHistory, gambar:gambarTerpilih});
  if(data.error){ tampilkanError(data.error); return; }
  if(data.files){ App.files={...App.files,...data.files}; Object.keys(App.files).forEach(k=>{ if(!App.files[k] || !App.files[k].trim()) delete App.files[k]; }); if(!Object.keys(App.files).length) App.files={"index.html":"<h1>Halo</h1>"}; App.activeFile=Object.keys(App.files)[0]; renderTabs(); simpanDB(); }
  if(data.files){
    tampilkanHasilAI("Selesai dibuat! " + Object.keys(data.files).join(", "), data.hasil||"");
  } else {
    if(outputEl) outputEl.textContent=(data.hasil||"Selesai dibuat.") + (data.model ? " | Model: " + data.model : "");
  }
  tampilLayar('hasil');
  tambahRiwayat(p);
}

// ============ BARU: </> PERBAIKI SYNTAX vs ✨ PERBAIKI KODE ============

// 1. </> Perbaiki Syntax - DI HP SAJA, TANPA AI, TANPA INTERNET
function perbaikiSyntax(){
  let editor = document.getElementById("codeBos");
  let outputEl = document.getElementById("output");
  if(!editor) return;
  let cek = (typeof cekSyntax === "function") ? cekSyntax() : {aman:true, pesan:""};
  if(cek.aman){
    if(outputEl) outputEl.textContent = "✅ Syntax sudah aman. Tidak ada yang perlu diperbaiki.";
    tampilLayar('hasil');
    return;
  }
  // Pakai fungsi lokal lama
  if(typeof betulkanOtomatis === "function"){
    betulkanOtomatis();
  } else {
    if(outputEl) outputEl.textContent = "Tidak bisa perbaiki syntax di HP. Coba ✨ Perbaiki Kode.";
    tampilLayar('hasil');
  }
}

// 2. ✨ Perbaiki Kode - SELALU PAKAI AI
async function perbaikiKodeDenganAI(){
  let outputEl = document.getElementById("output");
  let editor = document.getElementById("codeBos");
  if(!editor || !editor.value.trim()){ alert("Kode masih kosong"); return; }
  if(!tambahJatah()) return;
  saveEditor(); simpanDB();
  let cek = (typeof cekSyntax === "function") ? cekSyntax() : {aman:true, pesan:""};
  if(outputEl) outputEl.textContent = "✨ AI sedang perbaiki " + App.activeFile + "... tunggu...";
  tampilLayar('hasil');
  let data = await panggilBackend("/betulkan",{
    files: App.files,
    fileAktif: App.activeFile,
    model: modelPilih,
    proyek: App.proyekMode || "5",
    gambar: gambarTerpilih,
    instruksi: perintahTukang("Perbaiki file " + App.activeFile + " sampai jalan. Error: " + (cek.pesan || errorTerakhir || "logika / tidak nyambung antar file") + ". " + PROMPT_BUAT_KODE)
  });
  if(data.error){ tampilkanError(data.error); return; }
  if(data.files && data.files[App.activeFile]){
    App.files = data.files;
    editor.value = App.files[App.activeFile];
    renderTabs(); simpanDB();
  }
  tampilkanHasilAI("Selesai! " + App.activeFile + " diperbaiki AI.", data.hasil || "");
  tampilLayar('hasil');
}
// Nama lain biar index.html lama tidak error
async function mintaPerbaikiKodeAI(){ return perbaikiKodeDenganAI(); }
async function perbaikiKodeAI(){ return perbaikiKodeDenganAI(); }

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
  if(!tambahJatah()) return; saveEditor(); simpanDB(); if(outputEl) outputEl.textContent="Memperbaiki "+App.activeFile+"... (error susah, pakai AI)"; tampilLayar('hasil');
  let data=await panggilBackend("/betulkan",{files:App.files, fileAktif:App.activeFile, model:modelPilih, proyek:App.proyekMode||"5", gambar:gambarTerpilih, instruksi: perintahTukang("Betulkan file " + App.activeFile + " saja. Error: " + (cek.pesan||"tidak nyambung antar file"))});
  if(data.error){ tampilkanError(data.error); return; }
  if(data.files && data.files[App.activeFile]){ App.files=data.files; editor.value=App.files[App.activeFile]; renderTabs(); simpanDB(); }
  tampilkanHasilAI("Selesai! " + App.activeFile + " dibetulkan.", data.hasil||"");
  tampilLayar('hasil');
}
async function betulkanSemua(){
  let outputEl = document.getElementById("output");
  if(!tambahJatah()) return; saveEditor(); simpanDB(); if(!confirm("Betulkan semua file? Ini lebih lama.")) return; if(outputEl) outputEl.textContent="Memperbaiki semua file..."; tampilLayar('hasil');
  let data=await panggilBackend("/betulkan",{files:App.files, model:modelPilih, proyek:App.proyekMode||"5", gambar:gambarTerpilih, instruksi: perintahTukang("Betulkan semua file yang error saja.")});
  if(data.error){ tampilkanError(data.error); return; }
  if(data.files){ App.files=data.files; let editor = document.getElementById("codeBos"); editor.value=App.files[App.activeFile]; renderTabs(); simpanDB(); }
  tampilkanHasilAI("Selesai! Semua dibetulkan.", data.hasil||"");
  tampilLayar('hasil');
}
async function jelaskanKode(){
  let outputEl = document.getElementById("output");
  let editor = document.getElementById("codeBos");
  if(errorTerakhir || !cekSyntax().aman){ jelaskanError(); return; }
  saveEditor(); if(outputEl) outputEl.textContent="Koding Kamu sedang menjelaskan..."; tampilLayar('hasil'); let indo=document.getElementById("indoBox");
  let data=await panggilBackend("/jelaskan",{files:App.files, code:editor.value, model:modelPilih, gambar:gambarTerpilih});
  let teks=data.hasil||data.error||"Tidak bisa menjelaskan"; if(indo){ indo.style.display="block"; indo.textContent=teks; } if(outputEl) outputEl.textContent="Penjelasan sudah muncul di Tab Hasil di kotak kuning.";
  tampilLayar('hasil');
}
async function terjemahkanKe(ke){
  let editor = document.getElementById("codeBos");
  let outputEl = document.getElementById("output");
  let code = editor?.value.trim();
  if(!code){ alert("Code masih kosong"); return; }
  let nama = App.activeFile || "main.py";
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
    if(editor) editor.value = ambilKodeDariTeks(data.hasil);
    saveEditor(); simpanDB(); renderTabs();
    if(outputEl) outputEl.textContent = "Selesai! " + dari + " -> " + ke + ".";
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
  let nama = App.activeFile || "main.py";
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

// ============ DISKUSI: 2 FUNGSI ============
// FUNGSI BANTU: yang kirim ke backend, dipakai berdua
async function kirimDiskusiDenganMode(mode){
  let inp = document.getElementById("diskusiInput");
  let teks = inp?.value.trim(); if(!teks) return;
  saveEditor(); simpanDB();
  tambahBubble(teks,"me"); inp.value="";
  diskusiHistory.push({role:"user", text:teks});
  tambahBubble("Mengetik...","ai");
  // Pilih prompt sesuai tombol yang ditekan
  let instruksi = (mode === "jelaskan") ? PROMPT_JELASKAN : PROMPT_BUAT_KODE;
  let data = await panggilBackend("/buat",{modeDiskusi:true, mode:mode, instruksi:instruksi, permintaan:teks, history:diskusiHistory, files:App.files, model:modelPilih, gambar:gambarTerpilih});
  let box = document.querySelector(".bubble.ai:last-child"); if(box) box.remove();
  let jawab = data.hasil||data.error||"Tidak ada jawaban";
  tambahBubble(jawab,"ai");
  diskusiHistory.push({role:"model", text:jawab});
  if(diskusiHistory.length>10) diskusiHistory=diskusiHistory.slice(-10);
  updateDiskusiInfo();
}
// FUNGSI 1: JELASKAN - untuk tombol Jelaskan, boleh panjang
async function kirimDiskusiJelaskan(){ return kirimDiskusiDenganMode("jelaskan"); }
// FUNGSI 2: BUAT KODE - untuk tombol Buat Kode, kode saja
async function kirimDiskusiBuatKode(){ return kirimDiskusiDenganMode("buat"); }
// FUNGSI LAMA: biar tombol lama tidak error, arahkan ke Buat Kode
async function kirimDiskusi(){ return kirimDiskusiBuatKode(); }

function tambahBubble(teks,siapa){ let diskusiBox = document.getElementById("diskusiBox"); if(!diskusiBox) return; let d=document.createElement("div"); d.className="bubble "+siapa; d.textContent=teks; diskusiBox.appendChild(d); diskusiBox.scrollTop=diskusiBox.scrollHeight; }
function tambahRiwayat(teks){ let list=document.getElementById("riwayatList"); if(!list) return; if(list.textContent.includes("Belum ada")) list.innerHTML=""; let d=document.createElement("div"); d.textContent=teks.slice(0,60); let chatInput = document.getElementById("chatInput"); d.addEventListener("click", ()=>{ if(chatInput) chatInput.value=teks; }); list.prepend(d); }
async function bagikan(){ saveEditor(); simpanDB(); let editor = document.getElementById("codeBos"); let data=await panggilBackend("/simpan",{code:editor.value, files:App.files, proyek:App.proyekMode||"5"}); if(data.id){ let link=location.origin+location.pathname+"?lihat="+data.id; let box=document.getElementById("linkBox"); if(box) box.style.display="block"; let inp=document.getElementById("linkHasil"); if(inp) inp.value=link; tampilLayar('hasil'); } else alert("Gagal bagikan"); }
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
