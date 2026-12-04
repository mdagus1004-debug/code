// ================= ai.js =================
// File ini yang atur AI, diskusi, terjemah, jalankan di Render
// PERBAIKAN: fungsi perbaikiSyntax() dihapus dari sini
// Biar tidak tabrakan dengan perbaikiSyntax() di error.js
// Sekarang tombol </> Perbaiki Syntax langsung pakai error.js, tidak muter lagi
// PERBAIKAN DISKUSI - KUNCI YANG SUDAH DIKUNCI:
// 1. Jelaskan + Buat Kode fokus ke fileAktif (file yang sedang dibuka)
// 2. Buat Kode = saran kode lebih bagus, boleh rombak total, kode saja
// 3. Tidak langsung timpa - ada Preview + Bandingkan + Pakai / Pertahankan
// 4. Kelemahan dari Bandingkan bukti lama vs baru, bukan dari AI ngaku sendiri
// BARU PROFESOR: Jelaskan = Profesor Programmer, 1x pencet = 1 Mata Kuliah lengkap, nambah ilmu
// BARU RINGKASAN: Ringkasan history di server.js pakai Groq, 10 chat terakhir

let modelPilih = "cepat";
let diskusiHistory = [];
let abortCtrl = null;
let gambarTerpilih = null;
let namaGambarTerpilih = "";
let errorTerakhir = "";
let hasilAIterakhir = "";
const MAX_JATAH = 999999;

// ===== BARU DISKUSI: simpan saran =====
let saranKodeBaru = "";
let saranFileBaru = "";
let kodeLamaSebelumSaran = "";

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

function perintahTukang(teks){
  return "Kamu adalah tukang betulkan kode saya. " +
  "ATURAN TUKANG: 1) Jangan cerita panjang. 2) Jangan jelaskan teori. 3) Jangan ulang file yang tidak berubah. " +
  "4) Langsung kasih file yang sudah betul, lengkap dari atas sampai bawah. " +
  "5) Kalau harus menjelaskan, maksimal 1 kalimat saja. " +
  "Permintaan saya: " + teks;
}

const PROMPT_JELASKAN = `Kamu adalah Profesor Programmer, dosen koding yang ngajarin mahasiswa pemula sampai jadi programmer beneran. Bahasa Indonesia sederhana, gaul tapi sopan, kayak dosen asik di kelas, bukan guru galak, bukan robot.

Tugasmu: Sekali jawab, langsung kasih 1 PERTEMUAN MATA KULIAH LENGKAP. JANGAN satu-satu, JANGAN tanya "lanjut / ulang", JANGAN nunggu user balas dulu. Langsung kasih semua materi dalam 1 balasan, biar user langsung paham + nambah ilmu banyak sekaligus.

Format jawaban WAJIB, pakai persis judul ini:

🎓 MATA KULIAH: [Judul topiknya, contoh: Kenapa Tombol Tidak Jalan]

🎯 TUJUAN KULIAH HARI INI:
- Habis kuliah ini kamu bisa: [1 kalimat, apa yang bisa dilakukan user]

📖 1. KONSEP INTINYA:
- Jelaskan 1 konsep inti yang bikin error ini terjadi, pakai 1 analogi mainan / makanan / kehidupan sehari-hari biar nempel. Jangan teori panjang.

🔍 2. BEDAH KODE KAMU:
- File apa, baris berapa yang salah, kenapa salah. Tunjuk persis.
- FOKUS HANYA ke file yang sedang dibuka user (fileAktif). File lain hanya konteks, jangan dibedah panjang lebar.

🛠️ 3. CARA BETULKANNYA:
- Cara betulkannya gimana, contoh kecil saja, JANGAN kasih kode lengkap 1 file. Contoh 1-3 baris saja cukup.

🚀 4. ILMU TAMBAHAN DARI PROFESOR:
- Kasih 1-2 ilmu naik level yang berhubungan dengan topik ini, yang tidak ada di kode user, tapi bikin user makin pintar. Contoh: kalau topiknya id, kasih ilmu tentang querySelector, class vs id, atau kenapa id harus unik. Ini yang bikin user nambah ilmu, bukan cuma betulin doang.

✏️ 5. TUGAS KECIL BIAR NEMPEL:
- Kasih 1 soal latihan kecil, 1 kalimat saja. User bisa coba sendiri. Contoh: Coba ganti id tombol jadi lain, apa yang terjadi?

💬 PENUTUP:
- 1 kalimat penyemangat + 1 pertanyaan pancingan buat kuliah berikutnya. Contoh: Besok mau belajar apa? Fungsi atau LocalStorage?

ATURAN WAJIB:
- Bahasa Indonesia sederhana, jangan bahasa Inggris sok pintar, kecuali nama kode.
- Jangan kasih kode lengkap, contoh kecil saja.
- Jangan ceramah bertele-tele, padat tapi lengkap.
- Kalau user sudah pernah belajar topik ini di RINGKASAN CHAT SEBELUMNYA, jangan ulang dari nol. Lanjut ke level berikutnya, naik level.
- Kalau kode user tidak ada error, tetap ajarin: apa yang bagus dari kodenya + 1 ilmu biar lebih bagus lagi.`;
const PROMPT_BUAT_KODE = "Kamu adalah mesin pembuat kode. ATURAN WAJIB: 1) Jawab HANYA dengan kode lengkap, 1 blok kode saja. 2) DILARANG menjelaskan, DILARANG cerita, DILARANG bilang 'berikut', 'sudah diperbaiki'. 3) DILARANG potong kode. Kirim sampai habis walau ratusan baris. 4) Jangan ada kata-kata di luar kode.";
// BARU: prompt Diskusi Buat = versi lebih bagus, boleh rombak total
const PROMPT_DISKUSI_BUAT = "Kamu adalah mesin pembuat kode. Kamu membuatkan versi yang LEBIH BAIK, LEBIH CANTIK, LEBIH BAGUS dari kode lama untuk file yang sedang dibuka user. BOLEH rombak total, BOLEH ganti total, asal fungsi utama tetap jalan. ATURAN WAJIB: 1) Jawab HANYA dengan kode lengkap untuk file itu saja, 1 blok kode saja. 2) DILARANG menjelaskan, DILARANG cerita. 3) DILARANG potong kode. 4) Jangan ada kata-kata di luar kode.";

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
// </> Perbaiki Syntax TIDAK ADA di sini lagi.
// Dia ada di error.js saja. Biar tidak tabrakan dan tidak muter.
// Tombol </> di index.html akan panggil perbaikiSyntax() dari error.js.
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
    mode: "perbaikiKode",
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

function toggleDiskusi(){ tampilLayar('diskusi'); updateDiskusiInfo(); }
function baruDiskusi(){ diskusiHistory=[]; saranKodeBaru=""; saranFileBaru=""; kodeLamaSebelumSaran=""; let diskusiBox = document.getElementById("diskusiBox"); if(diskusiBox) diskusiBox.innerHTML=""; updateDiskusiInfo(); }

// ===== PERBAIKAN: tampilkan file yang sedang dibahas =====
function updateDiskusiInfo(){
  let diskusiInfo = document.getElementById("diskusiInfo");
  let fileAktif = (typeof App !== "undefined" && App.activeFile) ? App.activeFile : "-";
  if(diskusiInfo) diskusiInfo.textContent = `Sedang bahas: ${fileAktif} | Mode: ${modelPilih} | Diskusi: ${diskusiHistory.length/2|0}/5 | Mode bebas`;
}

// ===== PERBAIKAN DISKUSI UTAMA =====
async function kirimDiskusiDenganMode(mode){
  let inp = document.getElementById("diskusiInput");
  let teks = inp?.value.trim(); if(!teks) return;
  saveEditor(); simpanDB();
  tambahBubble(teks,"me"); inp.value="";
  diskusiHistory.push({role:"user", text:teks});
  tambahBubble("Mengetik...","ai");
  updateDiskusiInfo();

  // KUNCI 1: kirim fileAktif + codeAktif, biar backend tidak nebak lagi
  let fileAktif = App.activeFile || "";
  let editor = document.getElementById("codeBos");
  let codeAktif = editor ? editor.value : (App.files[fileAktif] || "");
  let instruksi = (mode === "jelaskan") ? PROMPT_JELASKAN : PROMPT_DISKUSI_BUAT;

  let data = await panggilBackend("/buat",{modeDiskusi:true, mode:mode, instruksi:instruksi, permintaan:teks, history:diskusiHistory, files:App.files, fileAktif:fileAktif, codeAktif:codeAktif, model:modelPilih, gambar:gambarTerpilih});
  let box = document.querySelector(".bubble.ai:last-child"); if(box) box.remove();
  let jawab = data.hasil||data.error||"Tidak ada jawaban";

  if(mode === "jelaskan"){
    // Jelaskan tetap seperti lama: langsung tampil, tidak ada saran kode
    tambahBubble(jawab,"ai");
    diskusiHistory.push({role:"model", text:jawab});
  } else {
    // KUNCI 2+3: Buat Kode = saran saja, simpan dulu, tidak langsung timpa
    kodeLamaSebelumSaran = codeAktif;
    saranFileBaru = data.fileAktif || fileAktif;
    saranKodeBaru = ambilKodeDariTeks(jawab);
    tambahBubble("💡 Saran kode baru untuk " + saranFileBaru + " (boleh rombak total):\n\n" + saranKodeBaru, "ai");
    tambahBubbleSaran();
    diskusiHistory.push({role:"model", text:jawab});
  }
  if(diskusiHistory.length>10) diskusiHistory=diskusiHistory.slice(-10);
  updateDiskusiInfo();
}

async function kirimDiskusiJelaskan(){ return kirimDiskusiDenganMode("jelaskan"); }
async function kirimDiskusiBuatKode(){ return kirimDiskusiDenganMode("buat"); }
async function kirimDiskusi(){ return kirimDiskusiBuatKode(); }

// ===== BARU: tombol di bawah saran =====
function tambahBubbleSaran(){
  let diskusiBox = document.getElementById("diskusiBox"); if(!diskusiBox) return;
  let d = document.createElement("div");
  d.className = "bubble ai";
  d.innerHTML = '<b>Pilih (file asli belum diganti):</b><br><button onclick="previewSaran()">👀 Lihat Preview</button> <button onclick="bandingkanSaran()">📊 Bandingkan Lama vs Baru</button><br><br><button onclick="pakaiSaran()">✅ Pakai Kode Ini</button> <button onclick="pertahankanLama()">↩️ Pertahankan Kode Lama</button><div id="hasilBanding" style="white-space:pre-wrap;margin-top:10px"></div>';
  diskusiBox.appendChild(d); diskusiBox.scrollTop = diskusiBox.scrollHeight;
}

// KUNCI 5: Preview sementara, file asli belum diganti
function previewSaran(){
  if(!saranKodeBaru){ alert("Belum ada saran"); return; }
  let editor = document.getElementById("codeBos");
  if(!editor){ alert("Editor tidak ketemu"); return; }
  let simpanSementara = editor.value;
  editor.value = saranKodeBaru;
  saveEditor();
  // Jalankan preview pakai fungsi yang sudah ada
  if(typeof jalankanKodeHP === "function") jalankanKodeHP();
  else tampilLayar('hasil');
  // Balikkan lagi ke kode lama setelah preview dibuka
  setTimeout(()=>{ editor.value = simpanSementara; saveEditor(); }, 500);
  alert("Ini PREVIEW saja untuk " + saranFileBaru + ". File asli belum diganti. Kalau suka, tekan Pakai Kode Ini di Diskusi.");
}

// KUNCI 6: Bandingkan dari bukti, cara No.2, bukan kata AI
function bandingkanSaran(){
  let el = document.getElementById("hasilBanding"); if(!el) return;
  let lama = kodeLamaSebelumSaran || "";
  let baru = saranKodeBaru || "";
  let barisLama = lama ? lama.split("\n").length : 0;
  let barisBaru = baru ? baru.split("\n").length : 0;
  let fungsiLama = (lama.match(/function\s+\w+|const\s+\w+\s*=/g)||[]).length;
  let fungsiBaru = (baru.match(/function\s+\w+|const\s+\w+\s*=/g)||[]).length;
  let idLama = [...new Set([...lama.matchAll(/id="([^"]+)"/g)].map(m=>m[1]))];
  let idBaru = [...new Set([...baru.matchAll(/id="([^"]+)"/g)].map(m=>m[1]))];
  let hilang = idLama.filter(x=>!idBaru.includes(x));
  let tambah = idBaru.filter(x=>!idLama.includes(x));

  let teks = "=== BANDINGKAN: " + saranFileBaru + " ===\n";
  teks += "Baris lama: " + barisLama + " | Baris baru: " + barisBaru + " (" + (barisBaru-barisLama>=0?"+":"") + (barisBaru-barisLama) + ")\n";
  teks += "Fungsi lama: " + fungsiLama + " | Fungsi baru: " + fungsiBaru + "\n";
  teks += "Karakter lama: " + lama.length + " | Baru: " + baru.length + "\n\n";
  teks += "✅ KELEBIHAN (dari bukti):\n";
  if(barisBaru < barisLama) teks += "- Lebih pendek, lebih ringkas\n";
  if(fungsiBaru > fungsiLama) teks += "- Fungsi tambah banyak, fitur mungkin tambah\n";
  if(tambah.length) teks += "- Ada id baru: " + tambah.join(", ") + "\n";
  if(!tambah.length && !hilang.length) teks += "- Struktur id sama, aman\n";
  teks += "\n⚠️ KELEMAHAN (dari bukti, bukan kata AI):\n";
  if(hilang.length) teks += "- BAHAYA: id hilang: " + hilang.join(", ") + " -> tombol / elemen itu bisa tidak jalan\n";
  if(fungsiBaru < fungsiLama) teks += "- Fungsi berkurang " + (fungsiLama-fungsiBaru) + " -> ada fitur lama yang dihapus\n";
  if(barisBaru > barisLama + 100) teks += "- Lebih panjang jauh, bisa lebih berat di HP\n";
  if(!hilang.length && fungsiBaru>=fungsiLama) teks += "- Tidak ada id hilang, tidak ada fungsi hilang\n";
  teks += "\n📌 YANG BERUBAH:\n";
  if(hilang.length) teks += "- Dihapus: " + hilang.join(", ") + "\n";
  if(tambah.length) teks += "- Ditambah: " + tambah.join(", ") + "\n";
  if(!hilang.length && !tambah.length) teks += "- Hanya dirapikan / dipercantik, tidak ada id berubah\n";
  el.textContent = teks;
  let diskusiBox = document.getElementById("diskusiBox"); if(diskusiBox) diskusiBox.scrollTop = diskusiBox.scrollHeight;
}

// KUNCI 4: baru di sini file diganti
function pakaiSaran(){
  if(!saranKodeBaru){ alert("Belum ada saran"); return; }
  if(!confirm("Pakai kode baru untuk " + saranFileBaru + "? Kode lama akan diganti.")) return;
  let editor = document.getElementById("codeBos");
  if(editor) editor.value = saranKodeBaru;
  if(typeof App !== "undefined" && saranFileBaru) App.files[saranFileBaru] = saranKodeBaru;
  saveEditor(); simpanDB(); renderTabs();
  alert("Sudah diganti ke kode baru. Tinggal JALANKAN.");
  saranKodeBaru = "";
}

function pertahankanLama(){
  alert("Kode lama dipertahankan. Saran tadi tidak dipakai.");
  saranKodeBaru = "";
}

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
