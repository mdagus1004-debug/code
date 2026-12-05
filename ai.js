// ================= ai.js - SATU JALUR - VERSI PERBAIKAN PROYEK =================
// HP -> ai.js -> server.js (Render) -> UppCoder (13 Mesin)
// 13 Mesin cek 1 PROYEK: raport + perbandingan atas-bawah + copy + pakai kalau setuju
let modelPilih = "cepat";
let diskusiHistory = [];
let abortCtrl = null;
let gambarTerpilih = null;
let namaGambarTerpilih = "";
let errorTerakhir = "";
let hasilAIterakhir = "";
const MAX_JATAH = 999999;
let saranKodeBaru = "";
let saranFileBaru = "";
let kodeLamaSebelumSaran = "";
let hasilPecahSementara = null;
let filePecahAsal = "";
let jumlahPecahDipilih = 2;
let rencanaPecahTeks = "";
// --- BARU: simpan hasil raport proyek ---
let raportProyekTerakhir = null;
let fileBaruProyek = {}; // { namaFile: kodeBaru }
let fileLamaProyek = {}; // snapshot sebelum pakai

function getBackend(){ return (document.getElementById("renderUrl")?.value || "https://code-5kb0.onrender.com").trim().replace(/\/$/,""); }
function getEditor(){ return document.getElementById("codeBos"); }
function getOutput(){ return document.getElementById("output"); }

// ================= 13 MESIN - CEK 1 PROYEK (RAPORT) =================
async function jalankan13Mesin(){
  let outputEl = getOutput();
  let editor = getEditor();
  if(!App || !App.files || Object.keys(App.files).length === 0){
    alert("Proyek masih kosong, tidak ada file untuk dicek");
    return;
  }
  if(!tambahJatah()) return;
  saveEditor(); simpanDB();
  // Snapshot file lama untuk perbandingan
  fileLamaProyek = JSON.parse(JSON.stringify(App.files));
  fileBaruProyek = {};
  raportProyekTerakhir = null;
  if(outputEl) outputEl.textContent = "⚙️ 13 Mesin lagi cek 1 PROYEK secara mendalam...\nTotal file: " + Object.keys(App.files).length + "\nTunggu ya, lagi periksa semua file + sambungan antar file...";
  tampilLayar('hasil');
  let data = await panggilBackend("/api/analyze-proyek", { files: App.files, fileAktif: App.activeFile });
  if(data.error){ tampilkanError(data.error); return; }
  raportProyekTerakhir = data;
  tampilkanRaportProyek(data);
}

function nilaiDariHasil(h){
  if(!h) return 0;
  let isi = h.hasil || h;
  if(typeof isi.nilai === "number") return isi.nilai;
  if(typeof isi.skor === "number") return isi.skor;
  let bug = String(isi.bug || isi.error || "").trim();
  if(bug === "" || bug === "-" || bug.toLowerCase().includes("tidak ada") || bug.toLowerCase().includes("aman")) return 95;
  return 60;
}
function statusDariNilai(n){
  if(n >= 90) return "BAGUS";
  if(n >= 75) return "HAMPIR BAGUS";
  if(n >= 50) return "ADA MASALAH";
  return "BANYAK YANG KURANG";
}
function cariKurangProyek(data){
  let kurang = [];
  let files = App.files || {};
  let hasil = data.hasil || {};
  // 1. File yang dipanggil di HTML tapi tidak ada
  let html = String(files["index.html"] || "");
  let panggil = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)].map(m=>m[1]).filter(x=>!x.startsWith("http") && !x.startsWith("#") && !x.startsWith("data:"));
  panggil.forEach(p=>{
    let bersih = p.split("?")[0];
    if(bersih && !files[bersih] && !Object.keys(files).some(k=>k.endsWith(bersih))){
      kurang.push("File dipanggil di index.html tapi tidak ada: " + bersih);
    }
  });
  // 2. File yang tidak pernah dipanggil
  Object.keys(files).forEach(n=>{
    if(n === "index.html") return;
    if(!html.includes(n)) kurang.push("File tidak dipanggil di index.html: " + n + " (mungkin tidak kepakai / lupa disambung)");
  });
  // 3. ID di HTML tapi tidak dipakai di JS, dan fungsi dipanggil tapi tidak ada
  let idsHtml = [...new Set([...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]))];
  let semuaJs = Object.keys(files).filter(k=>k.endsWith(".js")).map(k=>String(files[k]||"")).join("\n");
  idsHtml.forEach(id=>{
    if(!semuaJs.includes(id)) kurang.push("ID di HTML tidak dipakai di JS: " + id);
  });
  let panggilFungsi = [...new Set([...html.matchAll(/onclick="([A-Za-z0-9_]+)\(/g)].map(m=>m[1]))];
  panggilFungsi.forEach(fn=>{
    if(!semuaJs.includes("function " + fn) && !semuaJs.includes(fn + " =") && !semuaJs.includes(fn + "(")) kurang.push("Fungsi dipanggil di HTML tapi tidak ada di JS: " + fn + "()");
  });
  // 4. Bug per file dari 13 Mesin
  Object.keys(hasil).forEach(nama=>{
    let isi = hasil[nama].hasil || hasil[nama];
    let bug = String(isi.bug || isi.error || "").trim();
    if(bug && bug !== "-" && !bug.toLowerCase().includes("tidak ada") && !bug.toLowerCase().includes("aman")){
      kurang.push(nama + ": " + bug.slice(0,120));
    }
    let saran = String(isi.saran || "").trim();
    if(saran && saran !== "-") kurang.push(nama + " - Saran: " + saran.slice(0,120));
  });
  if(kurang.length === 0) kurang.push("Tidak ada yang kurang. Proyek sudah nyambung semua.");
  return kurang;
}

function tampilkanRaportProyek(data){
  let outputEl = getOutput();
  if(!outputEl) return;
  let hasil = data.hasil || {};
  let namaFiles = Object.keys(hasil.length ? hasil : App.files);
  if(Object.keys(hasil).length) namaFiles = Object.keys(hasil);
  let totalNilai = 0, hitung = 0;
  let barisFile = "";
  namaFiles.forEach(nama=>{
    let h = hasil[nama] || {};
    let n = nilaiDariHasil(h);
    totalNilai += n; hitung++;
    let st = statusDariNilai(n);
    let emoji = n >= 90 ? "✅" : n >= 75 ? "🟡" : "❌";
    barisFile += emoji + " " + nama + " - NILAI: " + n + " - " + st + "\n";
  });
  let nilaiProyek = hitung ? Math.round(totalNilai / hitung) : 0;
  let kurang = cariKurangProyek(data);
  let teks = "📋 RAPORT PROYEK - 13 MESIN\n";
  teks += "Total File: " + namaFiles.length + " file\n";
  teks += "Nilai Proyek: " + nilaiProyek + " / 100 - " + statusDariNilai(nilaiProyek) + "\n";
  teks += "--------------------------------\n\n";
  teks += barisFile + "\n";
  teks += "YANG KURANG DI PROYEK INI:\n";
  kurang.forEach((k,i)=>{ teks += (i+1) + ". ❌ " + k + "\n"; });
  teks += "\n--------------------------------\n";
  teks += "Pencet tombol di bawah untuk LIHAT per file.\nFile lama TIDAK langsung diganti. Lihat dulu, baru pencet PAKAI kalau setuju.\n";
  outputEl.textContent = teks;

  let lama = document.getElementById("tombolRaportProyek");
  if(lama) lama.remove();
  let wrap = document.createElement("div");
  wrap.id = "tombolRaportProyek";
  wrap.style.display = "flex";
  wrap.style.flexWrap = "wrap";
  wrap.style.gap = "8px";
  wrap.style.marginTop = "10px";
  let btns = namaFiles.map(n=>'<button onclick="lihatPerbandinganFile(\''+n.replace(/'/g,"\\'")+'\')">📊 Lihat: '+n+'</button>').join("");
  wrap.innerHTML = btns + '<button onclick="salinSemuaFileBaru()">📋 Salin Semua File Baru</button>';
  outputEl.after(wrap);
  tampilLayar('hasil');
}

// ================= PERBANDINGAN ATAS-BAWAH + COPY + PAKAI =================
function lihatPerbandinganFile(namaFile){
  let outputEl = getOutput();
  if(!outputEl) return;
  let lama = fileLamaProyek[namaFile] ?? App.files[namaFile] ?? "";
  // File baru: kalau server kirim file perbaikan, pakai itu. Kalau tidak, pakai hasil analisa sebagai panduan
  let baru = fileBaruProyek[namaFile];
  if(!baru){
    let h = raportProyekTerakhir?.hasil?.[namaFile];
    let isi = h?.hasil || h || {};
    // Kalau server belum kirim kode perbaikan, kita minta perbaikan untuk file ini saja
    outputEl.textContent = "⏳ 13 Mesin lagi buatkan file perbaikan untuk " + namaFile + "...\n\nTunggu sebentar, jangan pencet yang lain dulu.";
    mintaFilePerbaikan(namaFile);
    return;
  }
  tampilkanPerbandingan(namaFile, lama, baru);
}
function tampilkanPerbandingan(namaFile, lama, baru){
  let outputEl = getOutput();
  if(!outputEl) return;
  let barisLama = lama ? lama.split("\n").length : 0;
  let barisBaru = baru ? baru.split("\n").length : 0;
  let teks = "📄 File: " + namaFile + "\n";
  teks += "Baris lama: " + barisLama + " | Baris baru: " + barisBaru + " (" + (barisBaru-barisLama>=0?"+":"") + (barisBaru-barisLama) + ")\n";
  teks += "STATUS: BELUM DIGANTI. File lama masih aman.\n";
  teks += "--------------------------------\n\n";
  teks += "--- ATAS: FILE LAMA (YANG SALAH / YANG SEKARANG) ---\n";
  teks += lama + "\n\n";
  teks += "--- BAWAH: FILE BARU (UDAH DIBENERIN 13 MESIN) ---\n";
  teks += baru + "\n";
  outputEl.textContent = teks;

  let lamaBtn = document.getElementById("tombolBandingProyek");
  if(lamaBtn) lamaBtn.remove();
  let wrap = document.createElement("div");
  wrap.id = "tombolBandingProyek";
  wrap.style.display = "flex";
  wrap.style.flexWrap = "wrap";
  wrap.style.gap = "8px";
  wrap.style.marginTop = "10px";
  // Simpan nama file aktif untuk tombol pakai / salin
  wrap.dataset.file = namaFile;
  wrap.innerHTML = '<button onclick="salinFileBaruProyek()">📋 Copy File Baru</button><button onclick="pakaiFileBaruProyek()">✅ Pakai Yang Baru - Timpa File Lama</button><button onclick="batalFileBaruProyek()">❌ Batal - Tetap Pakai Lama</button><button onclick="tampilkanRaportProyek(raportProyekTerakhir)">↩️ Balik Ke Raport</button>';
  outputEl.after(wrap);
  tampilLayar('hasil');
}
async function mintaFilePerbaikan(namaFile){
  let lama = fileLamaProyek[namaFile] ?? App.files[namaFile] ?? "";
  let data = await panggilBackend("/betulkan", {
    mode: "perbaikiKode", files: App.files, fileAktif: namaFile, model: modelPilih, proyek: App.proyekMode || "5",
    instruksi: perintahTukang("Betulkan file " + namaFile + " saja sampai nyambung dengan file lain di proyek ini. Jangan rombak total. Ikuti pola lama.")
  });
  if(data.error){ tampilkanError(data.error); return; }
  let baru = "";
  if(data.files && data.files[namaFile]) baru = data.files[namaFile];
  else if(data.hasil) baru = ambilKodeDariTeks(data.hasil);
  if(!baru){ alert("AI gagal buatkan file perbaikan untuk " + namaFile + ". Coba lagi."); tampilkanRaportProyek(raportProyekTerakhir); return; }
  fileBaruProyek[namaFile] = baru;
  tampilkanPerbandingan(namaFile, lama, baru);
}
function fileAktifBanding(){
  let w = document.getElementById("tombolBandingProyek");
  return w ? w.dataset.file : App.activeFile;
}
function salinFileBaruProyek(){
  let nama = fileAktifBanding();
  let baru = fileBaruProyek[nama];
  if(!baru){ alert("Belum ada file baru untuk " + nama); return; }
  navigator.clipboard.writeText(baru).then(()=>alert("File baru " + nama + " disalin, tinggal paste."));
}
function pakaiFileBaruProyek(){
  let nama = fileAktifBanding();
  let baru = fileBaruProyek[nama];
  if(!baru){ alert("Belum ada file baru"); return; }
  if(!confirm("Pakai file baru untuk " + nama + "? File lama akan diganti.")) return;
  App.files[nama] = baru;
  App.activeFile = nama;
  let editor = getEditor(); if(editor) editor.value = baru;
  saveEditor(); simpanDB(); renderTabs();
  alert("Sudah diganti ke file baru. Tinggal JALANKAN.");
  tampilkanRaportProyek(raportProyekTerakhir);
}
function batalFileBaruProyek(){
  let nama = fileAktifBanding();
  delete fileBaruProyek[nama];
  alert("Batal. File lama " + nama + " dipertahankan.");
  tampilkanRaportProyek(raportProyekTerakhir);
}
function salinSemuaFileBaru(){
  let teks = Object.keys(fileBaruProyek).map(n=>"===== " + n + " =====\n" + fileBaruProyek[n]).join("\n\n");
  if(!teks){ alert("Belum ada file baru. Pencet Lihat dulu per file, biar AI buatkan perbaikannya."); return; }
  navigator.clipboard.writeText(teks).then(()=>alert("Semua file baru disalin."));
}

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
  return "Kamu adalah tukang betulkan kode saya. ATURAN TUKANG: 1) Jangan cerita panjang. 2) Jangan jelaskan teori. 3) Jangan ulang file yang tidak berubah. 4) Langsung kasih file yang sudah betul, lengkap dari atas sampai bawah. 5) Kalau harus menjelaskan, maksimal 1 kalimat saja. Permintaan saya: " + teks;
}
const PROMPT_JELASKAN = `Kamu adalah Profesor Programmer, dosen koding yang ngajarin mahasiswa pemula sampai jadi programmer beneran. Bahasa Indonesia sederhana, gaul tapi sopan, kayak dosen asik di kelas, bukan guru galak, bukan robot.
Tugasmu: Sekali jawab, langsung kasih 1 PERTEMUAN MATA KULIAH LENGKAP. JANGAN satu-satu, JANGAN tanya "lanjut / ulang", JANGAN nunggu user balas dulu. Langsung kasih semua materi dalam 1 balasan, biar user langsung paham + nambah ilmu banyak sekaligus.
Format jawaban WAJIB, pakai persis judul ini:
🎓 MATA KULIAH: [Judul topiknya]
🎯 TUJUAN KULIAH HARI INI:
📖 1. KONSEP INTINYA:
🔍 2. BEDAH KODE KAMU:
🛠️ 3. CARA BETULKANNYA:
🚀 4. ILMU TAMBAHAN DARI PROFESOR:
✏️ 5. TUGAS KECIL BIAR NEMPEL:
💬 PENUTUP:
ATURAN WAJIB: Bahasa Indonesia sederhana. Jangan kasih kode lengkap, contoh kecil saja. Kalau user sudah pernah belajar topik ini di RINGKASAN CHAT SEBELUMNYA, jangan ulang dari nol. Lanjut ke level berikutnya.`;
const PROMPT_BUAT_KODE = "Kamu adalah mesin pembuat kode. ATURAN WAJIB: 1) Jawab HANYA dengan kode lengkap, 1 blok kode saja. 2) DILARANG menjelaskan, DILARANG cerita, DILARANG bilang 'berikut', 'sudah diperbaiki'. 3) DILARANG potong kode. Kirim sampai habis walau ratusan baris. 4) Jangan ada kata-kata di luar kode. 5) Kalau ada kode lama, ikuti pola kode lama itu. Jangan ganti pola baru. Buat versi yang lebih ringkas, lebih sederhana, tapi lebih bagus dari kode lama.";
const PROMPT_DISKUSI_BUAT = "Kamu adalah mesin pembuat kode. Kamu membuatkan versi yang LEBIH BAIK, LEBIH RINGKAS, LEBIH SEDERHANA dari kode lama untuk file yang sedang dibuka user. ATURAN WAJIB: 1) LIHAT dulu MAU USER dan LIHAT dulu FILE LAMA yang ditekan user. 2) IKUTI POLA kode lama itu, jangan bikin pola baru, jangan ganti nama id / fungsi / variabel kalau tidak perlu. 3) Buat ulang yang ringkas dan sederhana saja, tapi lebih bagus, lebih rapi, dan errornya hilang. 4) JANGAN rombak total, JANGAN ganti total, JANGAN tambah fitur baru kalau user tidak minta. 5) Jawab HANYA dengan kode lengkap untuk file itu saja, 1 blok kode saja. 6) DILARANG menjelaskan, DILARANG cerita. 7) DILARANG potong kode. 8) Jangan ada kata-kata di luar kode.";
const PROMPT_RENCANA_PECAH = `Kamu adalah perencana pecah kode. Tugasmu JELASKAN RENCANA PECAH, JANGAN pecah beneran, JANGAN kasih kode lengkap.
Format WAJIB, Bahasa Indonesia sederhana:
✂️ RENCANA PECAH FILE: [nama file]
File ini ada [X] baris, ada fungsi: [sebutin nama fungsinya]

🔹 KALAU DIPECAH JADI 2:
- [nama-1.js] = isinya apa saja, fungsi apa saja
- [nama-2.js] = isinya apa saja, fungsi apa saja

🔹 KALAU DIPECAH JADI 3:
- [nama-1.js] = isinya apa
- [nama-2.js] = isinya apa
- [nama-3.js] = isinya apa

🔹 KALAU DIPECAH JADI 4:
- sebutin 4 file + isinya singkat

🔹 KALAU DIPECAH JADI 5:
- sebutin 5 file + isinya singkat

💡 SARAN PROFESOR: Pecah jadi [angka] paling enak, karena [1 kalimat alasan].
ATURAN: Jangan kasih kode lengkap. Jangan ceramah. Singkat, jelas, biar user langsung ngerti mau pilih yang mana.`;
function ambilKodeDariTeks(teks){
  if(!teks) return "";
  let m = teks.match(/```(?:\w+)?\n([\s\S]*?)```/);
  if(m) return m[1].trim();
  return teks.trim();
}
function tampilkanHasilAI(judul, teksPanjang){
  let outputEl = getOutput();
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
  let editor = getEditor();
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
  let outputEl = getOutput();
  let p=chatInput?.value.trim(); if(!p){ alert("Tulis dulu mau buat apa"); return; }
  if(!tambahJatah()) return; saveEditor(); simpanDB();
  if(outputEl) outputEl.textContent="Koding Kamu sedang membuat... tunggu...";
  tampilLayar('hasil');
  let data=await panggilBackend("/buat",{permintaan:p, files:App.files, file:App.activeFile, model:modelPilih, proyek:App.proyekMode||"5", history:diskusiHistory, gambar:gambarTerpilih});
  if(data.error){ tampilkanError(data.error); return; }
  if(data.files){ App.files={...App.files,...data.files}; Object.keys(App.files).forEach(k=>{ if(!App.files[k] || !App.files[k].trim()) delete App.files[k]; }); if(!Object.keys(App.files).length) App.files={"index.html":"<h1>Halo</h1>"}; App.activeFile=Object.keys(App.files)[0]; renderTabs(); simpanDB(); }
  if(data.files){ tampilkanHasilAI("Selesai dibuat! " + Object.keys(data.files).join(", "), data.hasil||""); } else { if(outputEl) outputEl.textContent=(data.hasil||"Selesai dibuat.") + (data.model ? " | Model: " + data.model : ""); }
  tampilLayar('hasil');
  tambahRiwayat(p);
}
async function perbaikiKodeDenganAI(teksDiskusi){
  let outputEl = getOutput();
  let editor = getEditor();
  if(!editor || !editor.value.trim()){ alert("Kode masih kosong"); return; }
  if(!tambahJatah()) return;
  saveEditor(); simpanDB();
  let tambahan = (teksDiskusi || document.getElementById("diskusiInput")?.value || "").trim();
  if(tambahan && document.getElementById("diskusiInput")){
    tambahBubble(tambahan, "me");
    document.getElementById("diskusiInput").value = "";
    tambahBubble("Mengetik...","ai");
  }
  let cek = (typeof cekSyntax === "function") ? cekSyntax() : {aman:true, pesan:""};
  if(outputEl) outputEl.textContent = "✨ AI sedang perbaiki " + App.activeFile + "... tunggu...";
  tampilLayar('hasil');
  let pesanUser = tambahan ? "MAU USER (dari Diskusi, ini paling penting): " + tambahan + ". " : "";
  let pesanError = "Error: " + (cek.pesan || errorTerakhir || "logika / tidak nyambung antar file") + ". ";
  let data = await panggilBackend("/betulkan",{ mode: "perbaikiKode", files: App.files, fileAktif: App.activeFile, model: modelPilih, proyek: App.proyekMode || "5", gambar: gambarTerpilih, instruksi: perintahTukang(pesanUser + pesanError + PROMPT_BUAT_KODE) });
  let boxMengetik = document.querySelector(".bubble.ai:last-child");
  if(tambahan && boxMengetik && boxMengetik.textContent === "Mengetik...") boxMengetik.remove();
  if(data.error){ tampilkanError(data.error); return; }
  if(data.files && data.files[App.activeFile]){ App.files = data.files; editor.value = App.files[App.activeFile]; renderTabs(); simpanDB(); }
  tampilkanHasilAI("Selesai! " + App.activeFile + " diperbaiki AI.", data.hasil || "");
  if(tambahan) tambahBubble("✅ Selesai! " + App.activeFile + " sudah diperbaiki. Cek di tab Hasil, lalu tekan JALANKAN.", "ai");
  tampilLayar('hasil');
}
async function mintaPerbaikiKodeAI(teks){ return perbaikiKodeDenganAI(teks); }
async function perbaikiKodeAI(teks){ return perbaikiKodeDenganAI(teks); }
function betulkan(){ betulkanPerFile(); }
async function betulkanPerFile(){
  let outputEl = getOutput();
  let editor = getEditor();
  let cek = cekSyntax();
  if(!cek.aman){ let sebelum = editor.value; betulkanOtomatis(); if(editor.value !== sebelum) return; }
  if(!tambahJatah()) return; saveEditor(); simpanDB(); if(outputEl) outputEl.textContent="Memperbaiki "+App.activeFile+"... (error susah, pakai AI)"; tampilLayar('hasil');
  let data=await panggilBackend("/betulkan",{files:App.files, fileAktif:App.activeFile, model:modelPilih, proyek:App.proyekMode||"5", gambar:gambarTerpilih, instruksi: perintahTukang("Betulkan file " + App.activeFile + " saja. Error: " + (cek.pesan||"tidak nyambung antar file"))});
  if(data.error){ tampilkanError(data.error); return; }
  if(data.files && data.files[App.activeFile]){ App.files=data.files; editor.value=App.files[App.activeFile]; renderTabs(); simpanDB(); }
  tampilkanHasilAI("Selesai! " + App.activeFile + " dibetulkan.", data.hasil||"");
  tampilLayar('hasil');
}
async function betulkanSemua(){
  let outputEl = getOutput();
  if(!tambahJatah()) return; saveEditor(); simpanDB(); if(!confirm("Betulkan semua file? Ini lebih lama.")) return; if(outputEl) outputEl.textContent="Memperbaiki semua file..."; tampilLayar('hasil');
  let data=await panggilBackend("/betulkan",{files:App.files, model:modelPilih, proyek:App.proyekMode||"5", gambar:gambarTerpilih, instruksi: perintahTukang("Betulkan semua file yang error saja.")});
  if(data.error){ tampilkanError(data.error); return; }
  if(data.files){ App.files=data.files; let editor = getEditor(); editor.value=App.files[App.activeFile]; renderTabs(); simpanDB(); }
  tampilkanHasilAI("Selesai! Semua dibetulkan.", data.hasil||"");
  tampilLayar('hasil');
}
function scanPetaNama(){
  let peta = {};
  Object.keys(App.files || {}).forEach(nama => {
    let isi = String(App.files[nama] || "");
    let fungsi = [...isi.matchAll(/function\s+([A-Za-z0-9_]+)/g)].map(m=>m[1]);
    let konst = [...isi.matchAll(/const\s+([A-Za-z0-9_]+)\s*=/g)].map(m=>m[1]);
    let letVar = [...isi.matchAll(/let\s+([A-Za-z0-9_]+)\s*=/g)].map(m=>m[1]);
    let ids = [...isi.matchAll(/id="([^"]+)"/g)].map(m=>m[1]);
    peta[nama] = { fungsi: [...new Set(fungsi)], variabel: [...new Set([...konst, ...letVar])], ids: [...new Set(ids)], baris: isi.split("\n").length };
  });
  return peta;
}
async function pecahFileAI(teks){
  let editor = getEditor();
  if(!editor || !editor.value.trim()){ alert("Kode masih kosong"); return; }
  if(!tambahJatah()) return;
  saveEditor(); simpanDB();
  hasilPecahSementara = null;
  filePecahAsal = App.activeFile;
  let tambahan = (teks || document.getElementById("diskusiInput")?.value || "").trim();
  if(tambahan){
    tambahBubble(tambahan, "me");
    let inp = document.getElementById("diskusiInput"); if(inp) inp.value = "";
  } else {
    tambahBubble("Pecah file " + filePecahAsal + " dong", "me");
  }
  tambahBubble("Mengetik...","ai");
  tampilLayar('diskusi');
  let data = await panggilBackend("/buat", {
    modeDiskusi: true, mode: "jelaskan", instruksi: PROMPT_RENCANA_PECAH,
    permintaan: (tambahan ? tambahan + ". " : "") + "Buatkan RENCANA pecah file " + filePecahAsal + " jadi 2 / 3 / 4 / 5. Jelasin kalau pecah 2 jadi apa saja, kalau pecah 3 jadi apa saja, dst. JANGAN kasih kode lengkap.",
    history: [], files: App.files, fileAktif: filePecahAsal, codeAktif: editor.value, model: modelPilih, gambar: gambarTerpilih
  });
  let box = document.querySelector(".bubble.ai:last-child"); if(box) box.remove();
  if(data.error){ tambahBubble("❌ " + data.error, "ai"); return; }
  rencanaPecahTeks = data.hasil || "Tidak ada rencana";
  tambahBubble(rencanaPecahTeks, "ai");
  let diskusiBox = document.getElementById("diskusiBox"); if(diskusiBox){
    let d = document.createElement("div");
    d.className = "bubble ai";
    d.innerHTML = '<b>Pilih mau dipecah jadi berapa? (Belum disimpan, cuma preview dulu)</b><br><br><button onclick="pilihJumlahPecah(2)">✂️ Pecah jadi 2</button> <button onclick="pilihJumlahPecah(3)">✂️ Pecah jadi 3</button><br><br><button onclick="pilihJumlahPecah(4)">✂️ Pecah jadi 4</button> <button onclick="pilihJumlahPecah(5)">✂️ Pecah jadi 5</button>';
    diskusiBox.appendChild(d); diskusiBox.scrollTop = diskusiBox.scrollHeight;
  }
}
async function pilihJumlahPecah(jumlah){
  jumlahPecahDipilih = jumlah;
  saveEditor(); simpanDB();
  tambahBubble("Oke, pecah jadi " + jumlah + " ya", "me");
  tambahBubble("Mengetik...","ai");
  let data = await panggilBackend("/betulkan", {
    mode: "pecahKode", tipe: "pecahKode", jumlahPecah: jumlah, jumlah: jumlah,
    files: App.files, fileAktif: filePecahAsal, model: modelPilih, gambar: gambarTerpilih,
    petaNama: scanPetaNama(),
    instruksi: "Pecah jadi " + jumlah + " file. Ikuti RENCANA ini: " + rencanaPecahTeks
  });
  let box = document.querySelector(".bubble.ai:last-child"); if(box) box.remove();
  if(data.error){ tambahBubble("❌ " + data.error, "ai"); return; }
  if(!data.filePecah || Object.keys(data.filePecah).length < 2){ tambahBubble("❌ AI gagal pecah jadi " + jumlah + " file. Coba lagi.", "ai"); return; }
  hasilPecahSementara = data.filePecah;
  let daftar = Object.keys(hasilPecahSementara).map(n => "- " + n + " (" + String(hasilPecahSementara[n]).split("\n").length + " baris)").join("\n");
  tambahBubble("✅ Sudah dipecah jadi " + jumlah + " (BELUM DISIMPAN, file lama masih aman):\n\n" + daftar + "\n\nFile lama: " + filePecahAsal + " belum dihapus. Kalau suka, pencet Pakai / Simpan di bawah.", "ai");
  let diskusiBox = document.getElementById("diskusiBox"); if(diskusiBox){
    let d = document.createElement("div");
    d.className = "bubble ai";
    d.innerHTML = '<b>File lama BELUM diganti. Pilih:</b><br><br><button onclick="previewHasilPecah()">👀 Lihat Preview</button> <button onclick="bandingkanHasilPecah()">📊 Bandingkan</button><br><br><button onclick="pakaiHasilPecah()">✅ Pakai / Simpan</button> <button onclick="batalHasilPecah()">↩️ Batal, Pertahankan Lama</button><div id="hasilBandingPecah" style="white-space:pre-wrap;margin-top:10px"></div>';
    diskusiBox.appendChild(d); diskusiBox.scrollTop = diskusiBox.scrollHeight;
  }
}
function previewHasilPecah(){
  if(!hasilPecahSementara){ alert("Belum ada hasil pecah"); return; }
  let editor = getEditor(); if(!editor) return;
  let namaPertama = Object.keys(hasilPecahSementara)[0];
  let simpanSementara = editor.value;
  editor.value = hasilPecahSementara[namaPertama];
  alert("Ini PREVIEW saja: " + namaPertama + "\n\nFile asli belum diganti. Kalau suka, pencet Pakai / Simpan.");
  setTimeout(()=>{ editor.value = simpanSementara; }, 500);
}
function bandingkanHasilPecah(){
  let el = document.getElementById("hasilBandingPecah"); if(!el) return;
  if(!hasilPecahSementara){ el.textContent = "Belum ada hasil pecah"; return; }
  let lama = App.files[filePecahAsal] || "";
  let teks = "=== BANDINGKAN PECAH: " + filePecahAsal + " ===\n";
  teks += "File lama: 1 file, " + lama.split("\n").length + " baris, " + lama.length + " karakter\n";
  teks += "File baru: " + Object.keys(hasilPecahSementara).length + " file\n";
  Object.keys(hasilPecahSementara).forEach(n => { teks += "- " + n + ": " + String(hasilPecahSementara[n]).split("\n").length + " baris\n"; });
  teks += "\n✅ KELEBIHAN: File lebih kecil, lebih gampang dicari, lebih gampang diperbaiki\n";
  teks += "⚠️ PERHATIAN: File lama " + filePecahAsal + " akan dihapus setelah kamu pencet Pakai / Simpan\n";
  teks += "📌 STATUS: BELUM DISIMPAN, file lama masih aman";
  el.textContent = teks;
}
function pakaiHasilPecah(){
  if(!hasilPecahSementara){ alert("Belum ada hasil pecah"); return; }
  if(!confirm("Simpan hasil pecah ini? File lama " + filePecahAsal + " akan dihapus, diganti jadi " + Object.keys(hasilPecahSementara).length + " file baru.")) return;
  delete App.files[filePecahAsal];
  Object.keys(hasilPecahSementara).forEach(n => { App.files[n] = hasilPecahSementara[n]; });
  App.activeFile = Object.keys(hasilPecahSementara)[0];
  let editor = getEditor(); if(editor) editor.value = App.files[App.activeFile];
  saveEditor(); simpanDB(); renderTabs();
  tambahBubble("✅ Sudah disimpan! " + filePecahAsal + " sekarang jadi: " + Object.keys(hasilPecahSementara).join(", "), "ai");
  alert("Sudah disimpan! Tinggal JALANKAN.");
  hasilPecahSementara = null;
}
function batalHasilPecah(){
  hasilPecahSementara = null;
  tambahBubble("↩️ Batal. File lama dipertahankan, hasil pecah dibuang.", "ai");
  alert("Batal. File lama tetap aman.");
}
async function terjemahkanKe(ke){
  let editor = getEditor();
  let outputEl = getOutput();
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
  if(data.hasil){ if(editor) editor.value = ambilKodeDariTeks(data.hasil); saveEditor(); simpanDB(); renderTabs(); if(outputEl) outputEl.textContent = "Selesai! " + dari + " -> " + ke + "."; tampilLayar('hasil'); }
}
async function terjemahkanDariDropdown(){ let pilih = document.getElementById("pilihTerjemah"); let ke = pilih ? pilih.value : "php"; terjemahkanKe(ke); }
async function jalankanDiRender(){
  let editor = getEditor();
  let outputEl = getOutput();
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
  if(code.includes("input(") || code.includes("scanf") || code.includes("cin >>") || code.includes("readline")){ input = prompt("Code ini butuh input. Tulis inputnya, pisahkan dengan Enter kalau banyak:", "") || ""; }
  if(outputEl) outputEl.textContent = "Render sedang jalankan " + bahasa + "... tunggu 5 detik...";
  tampilLayar('hasil');
  let data = await panggilBackend("/jalankan", { code: code, bahasa: bahasa, input: input });
  if(data.error){ tampilkanError(data.error); return; }
  if(outputEl) outputEl.textContent = "=== Hasil dari Render (" + bahasa + ") ===\n" + (data.hasil || "Tidak ada output");
  tampilLayar('hasil');
}
async function jalankanDiHP(){ if(typeof jalankanKodeHP === "function"){ jalankanKodeHP(); return; } if(typeof jalankanPythonHP === "function"){ jalankanPythonHP(); return; } jalankanDiRender(); }
function toggleDiskusi(){ tampilLayar('diskusi'); updateDiskusiInfo(); }
function baruDiskusi(){ diskusiHistory=[]; saranKodeBaru=""; saranFileBaru=""; kodeLamaSebelumSaran=""; hasilPecahSementara=null; let diskusiBox = document.getElementById("diskusiBox"); if(diskusiBox) diskusiBox.innerHTML=""; updateDiskusiInfo(); }
function updateDiskusiInfo(){
  let diskusiInfo = document.getElementById("diskusiInfo");
  let fileAktif = (typeof App !== "undefined" && App.activeFile) ? App.activeFile : "-";
  if(diskusiInfo) diskusiInfo.textContent = `Sedang bahas: ${fileAktif} | Mode: ${modelPilih} | Diskusi: ${diskusiHistory.length/2|0}/5 | Mode bebas`;
}
async function kirimDiskusiDenganMode(mode){
  let inp = document.getElementById("diskusiInput");
  let teks = inp?.value.trim(); if(!teks) return;
  saveEditor(); simpanDB();
  tambahBubble(teks,"me"); inp.value="";
  let historyUntukKirim = [];
  if(mode === "jelaskan"){ diskusiHistory.push({role:"user", text:teks}); historyUntukKirim = diskusiHistory; }
  tambahBubble("Mengetik...","ai");
  updateDiskusiInfo();
  let fileAktif = App.activeFile || "";
  let editor = getEditor();
  let codeAktif = editor ? editor.value : (App.files[fileAktif] || "");
  let instruksi = (mode === "jelaskan") ? PROMPT_JELASKAN : PROMPT_DISKUSI_BUAT;
  let data = await panggilBackend("/buat",{modeDiskusi:true, mode:mode, instruksi:instruksi, permintaan:teks, history:historyUntukKirim, files:App.files, fileAktif:fileAktif, codeAktif:codeAktif, model:modelPilih, gambar:gambarTerpilih});
  let box = document.querySelector(".bubble.ai:last-child"); if(box) box.remove();
  let jawab = data.hasil||data.error||"Tidak ada jawaban";
  if(mode === "jelaskan"){ tambahBubble(jawab,"ai"); diskusiHistory.push({role:"model", text:jawab}); }
  else { kodeLamaSebelumSaran = codeAktif; saranFileBaru = data.fileAktif || fileAktif; saranKodeBaru = ambilKodeDariTeks(jawab); tambahBubble("💡 Saran kode baru untuk " + saranFileBaru + " (boleh rombak total):\n\n" + saranKodeBaru, "ai"); tambahBubbleSaran(); }
  if(diskusiHistory.length>10) diskusiHistory=diskusiHistory.slice(-10);
  updateDiskusiInfo();
}
async function kirimDiskusiJelaskan(){ return kirimDiskusiDenganMode("jelaskan"); }
async function kirimDiskusiBuatKode(){ return kirimDiskusiDenganMode("buat"); }
async function kirimDiskusi(){ return kirimDiskusiBuatKode(); }
function tambahBubbleSaran(){
  let diskusiBox = document.getElementById("diskusiBox"); if(!diskusiBox) return;
  let d = document.createElement("div");
  d.className = "bubble ai";
  d.innerHTML = '<b>Pilih (file asli belum diganti):</b><br><button onclick="previewSaran()">👀 Lihat Preview</button> <button onclick="bandingkanSaran()">📊 Bandingkan Lama vs Baru</button><br><br><button onclick="pakaiSaran()">✅ Pakai Kode Ini</button> <button onclick="pertahankanLama()">↩️ Pertahankan Kode Lama</button><div id="hasilBanding" style="white-space:pre-wrap;margin-top:10px"></div>';
  diskusiBox.appendChild(d); diskusiBox.scrollTop = diskusiBox.scrollHeight;
}
function previewSaran(){
  if(!saranKodeBaru){ alert("Belum ada saran"); return; }
  let editor = getEditor();
  if(!editor){ alert("Editor tidak ketemu"); return; }
  let simpanSementara = editor.value;
  editor.value = saranKodeBaru;
  saveEditor();
  if(typeof jalankanKodeHP === "function") jalankanKodeHP();
  else tampilLayar('hasil');
  setTimeout(()=>{ editor.value = simpanSementara; saveEditor(); }, 500);
  alert("Ini PREVIEW saja untuk " + saranFileBaru + ". File asli belum diganti. Kalau suka, tekan Pakai Kode Ini di Diskusi.");
}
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
function pakaiSaran(){
  if(!saranKodeBaru){ alert("Belum ada saran"); return; }
  if(!confirm("Pakai kode baru untuk " + saranFileBaru + "? Kode lama akan diganti.")) return;
  let editor = getEditor();
  if(editor) editor.value = saranKodeBaru;
  if(typeof App !== "undefined" && saranFileBaru) App.files[saranFileBaru] = saranKodeBaru;
  saveEditor(); simpanDB(); renderTabs();
  alert("Sudah diganti ke kode baru. Tinggal JALANKAN.");
  saranKodeBaru = "";
}
function pertahankanLama(){ alert("Kode lama dipertahankan. Saran tadi tidak dipakai."); saranKodeBaru = ""; }
function tambahBubble(teks,siapa){ let diskusiBox = document.getElementById("diskusiBox"); if(!diskusiBox) return; let d=document.createElement("div"); d.className="bubble "+siapa; d.textContent=teks; diskusiBox.appendChild(d); diskusiBox.scrollTop=diskusiBox.scrollHeight; }
function tambahRiwayat(teks){ let list=document.getElementById("riwayatList"); if(!list) return; if(list.textContent.includes("Belum ada")) list.innerHTML=""; let d=document.createElement("div"); d.textContent=teks.slice(0,60); let chatInput = document.getElementById("chatInput"); d.addEventListener("click", ()=>{ if(chatInput) chatInput.value=teks; }); list.prepend(d); }
async function bagikan(){ saveEditor(); simpanDB(); let editor = getEditor(); let data=await panggilBackend("/simpan",{code:editor.value, files:App.files, proyek:App.proyekMode||"5"}); if(data.id){ let link=location.origin+location.pathname+"?lihat="+data.id; let box=document.getElementById("linkBox"); if(box) box.style.display="block"; let inp=document.getElementById("linkHasil"); if(inp) inp.value=link; tampilLayar('hasil'); } else alert("Gagal bagikan"); }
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
      let outputEl = getOutput();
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
  let outputEl = getOutput();
  if(outputEl) outputEl.textContent = "Gambar dibuang.";
  tampilLayar('hasil');
}
async function tesSemua(){
  let outputEl = getOutput();
  if(outputEl) outputEl.textContent = "🧪 Lagi tes semua...\n";
  tampilLayar('hasil');
  let hasil = [];
  try{ let r = await fetch(getBackend()+"/health"); let t = await r.text(); hasil.push((t.includes("Hidup") ? "✅" : "❌") + " Server: " + t); }catch(e){ hasil.push("❌ Server: tidak bisa dihubungi"); }
  try{ let d = await panggilBackend("/jalankan", {code:"print(2+3)", bahasa:"python", input:""}); hasil.push((String(d.hasil||"").includes("5") ? "✅" : "❌") + " Jalankan Python: " + (d.hasil||d.error||"")); }catch(e){ hasil.push("❌ Jalankan Python: error"); }
  try{ let d = await panggilBackend("/terjemahkan", {code:"print('halo')", dari:"python", ke:"javascript", model:"cepat"}); hasil.push((String(d.hasil||"").includes("console.log") ? "✅" : "❌") + " Terjemahkan: " + (d.hasil||"").slice(0,80)); }catch(e){ hasil.push("❌ Terjemahkan: error"); }
  try{ let d = await panggilBackend("/api/analyze-proyek", {files:{ "test.js": "function halo(){ }" }}); hasil.push((d.error || d.ok===false ? "❌" : "✅") + " 13 Mesin Proyek (lewat Render): " + (d.error || "nyambung")); }catch(e){ hasil.push("❌ 13 Mesin Proyek: error"); }
  if(outputEl) outputEl.textContent = "=== HASIL TES OTOMATIS ===\n" + hasil.join("\n");
}
