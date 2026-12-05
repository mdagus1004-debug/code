// ================= app.js - LENGKAP PERBAIKAN =================
// Nyambung ke: index.html + ai.js (13 Mesin Cek 1 Proyek) + server.js
// Semua panggilan ke file lain dikasih pengaman typeof, biar tidak error
if (!window.App) {
  window.App = { files: {}, activeFile: "index.html", proyekMode: "5", proyek: [], idProyekAktif: null };
}
if (!App.files || Object.keys(App.files).length === 0) {
  App.files = { "index.html": "<h1>Halo</h1>\n<p>Pilih template di atas, lalu Jalankan</p>" };
  App.activeFile = "index.html";
}
var fileTerhapusTerakhir = null;
var pyodideSiap = null;
var editor = document.getElementById("codeBos");
var outputEl = document.getElementById("output");
var previewEl = document.getElementById("preview");
var previewWrap = document.getElementById("previewWrap");
if (localStorage.getItem("modeGelap") === "1") document.body.classList.add("dark");
function gantiMode() {
  let gelap = document.body.classList.toggle("dark");
  localStorage.setItem("modeGelap", gelap ? "1" : "0");
}
function tampilNamaProyek() {
  let p = (App.proyek || []).find(x => x.id === App.idProyekAktif) || App.proyek[0];
  let nama = p ? p.nama : "Proyek Pertama";
  let jml = p ? Object.keys(p.files || App.files || {}).length : Object.keys(App.files || {}).length;
  let banner = document.getElementById("bannerProyek");
  if (banner) {
    banner.textContent = "📁 Proyek: " + nama + " (" + jml + " file)";
    banner.style.cursor = "pointer";
    banner.title = "Pencet untuk ganti nama proyek";
    banner.onclick = function () {
      if (typeof bukaPopupHapus === "function") bukaPopupHapus("proyek", App.idProyekAktif, nama);
      else if (typeof gantiNamaProyek === "function") gantiNamaProyek(App.idProyekAktif);
    };
  }
  let info = document.getElementById("infoProyek");
  if (info) info.textContent = "Proyek: " + nama;
  let infoBaris = document.getElementById("infoBaris");
  if (infoBaris) infoBaris.textContent = "Proyek: " + nama + " • Berkas: " + App.activeFile + " (" + jml + " file) • Tersimpan otomatis";
  let infoTop = document.getElementById("infoProyekTop");
  if (infoTop) infoTop.textContent = nama;
  let ghP = document.getElementById("ghProyekNama");
  if (ghP) ghP.textContent = nama;
  let ghF = document.getElementById("ghFileNama");
  if (ghF) ghF.textContent = App.activeFile || "index.html";
}
var lokasiErrorTerakhir = null;
function loncatKeError() {
  if (!lokasiErrorTerakhir || !editor) return;
  let baris = lokasiErrorTerakhir.baris || 1;
  let kolom = lokasiErrorTerakhir.kolom || 1;
  let semuaBaris = (editor.value || "").split("\n");
  if (baris < 1) baris = 1;
  if (baris > semuaBaris.length) baris = semuaBaris.length;
  let pos = 0;
  for (let i = 0; i < baris - 1; i++) { pos += (semuaBaris[i] || "").length + 1; }
  pos += (kolom - 1);
  if (typeof tampilLayar === "function") tampilLayar('kode');
  editor.focus();
  editor.selectionStart = pos;
  editor.selectionEnd = pos + (lokasiErrorTerakhir.panjangKata || 1);
  setTimeout(() => {
    let tinggiSatuBaris = 24;
    editor.scrollTop = Math.max(0, (baris * tinggiSatuBaris) - 120);
  }, 50);
  if (typeof updateNomorBaris === "function") updateNomorBaris();
  updateInfo();
}
setTimeout(() => {
  let statusEl = document.getElementById("statusSyntax");
  if (statusEl) {
    statusEl.style.cursor = "pointer";
    statusEl.addEventListener("click", function () { loncatKeError(); });
  }
  if (outputEl) {
    outputEl.style.cursor = "pointer";
    outputEl.addEventListener("click", function () { loncatKeError(); });
  }
  let wadahTombol = document.getElementById("tombolErrorHasil");
  if (wadahTombol && !document.getElementById("btnLoncatError")) {
    let b = document.createElement("button");
    b.id = "btnLoncatError";
    b.textContent = "📍 Lompat ke Baris Error";
    b.addEventListener("click", function () { loncatKeError(); });
    wadahTombol.appendChild(b);
  }
}, 500);
var undoStack = [];
var redoStack = [];
var sedangUndoRedo = false;
function simpanUndo() {
  if (sedangUndoRedo) return;
  if (!editor) return;
  let isi = editor.value;
  if (undoStack.length && undoStack[undoStack.length - 1] === isi) return;
  undoStack.push(isi);
  if (undoStack.length > 50) undoStack.shift();
  redoStack = [];
  updateTombolUndo();
}
function updateTombolUndo() {
  let u = document.getElementById("btnUndo");
  let r = document.getElementById("btnRedo");
  if (u) u.disabled = undoStack.length === 0;
  if (r) r.disabled = redoStack.length === 0;
}
function undoEditor() {
  if (!editor || !undoStack.length) return;
  redoStack.push(editor.value);
  let sebelumnya = undoStack.pop();
  sedangUndoRedo = true;
  editor.value = sebelumnya;
  saveEditor(); updateInfo(); updateTombolUndo(); cekSyntaxOtomatis();
  setTimeout(() => { sedangUndoRedo = false; }, 50);
}
function redoEditor() {
  if (!editor || !redoStack.length) return;
  undoStack.push(editor.value);
  let sesudah = redoStack.pop();
  sedangUndoRedo = true;
  editor.value = sesudah;
  saveEditor(); updateInfo(); updateTombolUndo(); cekSyntaxOtomatis();
  setTimeout(() => { sedangUndoRedo = false; }, 50);
}
function autoTutupKurung(e) {
  if (!editor) return;
  let pasangan = { "(": ")", "{": "}", "[": "]", '"': '"', "'": "'" };
  let tutup = pasangan[e.key];
  if (!tutup) return;
  e.preventDefault();
  simpanUndo();
  let pos = editor.selectionStart;
  let akhir = editor.selectionEnd;
  editor.value = editor.value.slice(0, pos) + e.key + tutup + editor.value.slice(akhir);
  editor.selectionStart = editor.selectionEnd = pos + 1;
  saveEditor(); updateInfo();
}
function jalankanLagi() { jalankan(); if (typeof tampilLayar === "function") tampilLayar('preview'); }
function tampilkanError(teks) {
  try { if (typeof errorTerakhir !== "undefined") errorTerakhir = String(teks || ""); } catch (e) {}
  if (outputEl) { outputEl.style.display = "block"; outputEl.textContent = teks; }
  let baru = document.getElementById("kotakErrorPreview");
  if (baru) { baru.style.display = "block"; baru.textContent = "⚠️ ERROR: " + teks; }
  let tombol = document.getElementById("tombolErrorHasil");
  if (tombol) tombol.style.display = "flex";
  if (typeof tampilLayar === "function") tampilLayar('hasil');
}
function sembunyikanErrorPreview() {
  let baru = document.getElementById("kotakErrorPreview");
  if (baru) baru.style.display = "none";
}
var pythonWorker = null;
function tampilLoadingPython(tampil, teks, persen) {
  let box = document.getElementById("loadingPython");
  let teksEl = document.getElementById("loadingPythonTeks");
  let bar = document.getElementById("loadingPythonBar");
  if (!box) return;
  box.style.display = tampil ? "block" : "none";
  if (teks && teksEl) teksEl.textContent = teks;
  if (persen !== undefined && bar) bar.style.width = persen + "%";
}
function editNamaFileLangsung(name) {
  let baru = prompt("Ganti nama " + name + " jadi apa?", name);
  if (!baru) return;
  baru = baru.trim();
  if (!baru || baru === name) return;
  if (!baru.includes(".")) { alert("Harus ada titiknya, contoh: player.js"); return; }
  if (baru in App.files) { alert("Nama " + baru + " sudah dipakai"); return; }
  App.files[baru] = App.files[name];
  delete App.files[name];
  if (App.activeFile === name) App.activeFile = baru;
  if (typeof modePintarDariFile === "function") modePintarDariFile(App.activeFile);
  renderTabs(); if (typeof simpanDB === "function") simpanDB();
}
function getFileTerisi() {
  return Object.keys(App.files).filter(n => App.files[n] && App.files[n].trim() !== "");
}
function pindahProyek(id) {
  if (typeof bukaProyek === "function") { bukaProyek(id); return; }
  saveEditor();
  let p = (App.proyek || []).find(x => x.id === id);
  if (!p) return;
  let lama = (App.proyek || []).find(x => x.id === App.idProyekAktif);
  if (lama) { lama.files = JSON.parse(JSON.stringify(App.files)); lama.fileAktif = App.activeFile; }
  App.idProyekAktif = id;
  App.files = JSON.parse(JSON.stringify(p.files || { "index.html": "" }));
  App.activeFile = p.fileAktif && App.files[p.fileAktif] ? p.fileAktif : Object.keys(App.files)[0];
  if (typeof modePintarDariFile === "function") modePintarDariFile(App.activeFile);
  renderTabs();
  if (typeof simpanDaftarProyek === "function") simpanDaftarProyek();
  if (typeof renderDaftarProyek === "function") renderDaftarProyek();
  if (typeof simpanDB === "function") simpanDB();
}
function renderTabsKe(idEl) {
  let tabsEl = document.getElementById(idEl);
  if (!tabsEl) return;
  tabsEl.innerHTML = "";
  let tambah = document.createElement("button");
  tambah.textContent = "+ File";
  tambah.className = "tab add";
  tambah.addEventListener("click", addFile);
  tabsEl.appendChild(tambah);
  Object.keys(App.files).forEach(name => {
    let wrap = document.createElement("span");
    wrap.className = "file-tab-wrap";
    let b = document.createElement("button");
    b.textContent = name;
    b.className = name === App.activeFile ? "tab active" : "tab";
    b.title = "Klik untuk buka, klik 2x untuk ganti nama";
    b.setAttribute("data-file", name);
    b.addEventListener("click", () => {
      saveEditor();
      App.activeFile = name;
      if (typeof modePintarDariFile === "function") modePintarDariFile(name);
      if (editor) editor.value = App.files[name];
      updateInfo(); renderTabs(); if (typeof simpanDB === "function") simpanDB();
      undoStack = []; redoStack = [];
      updateTombolUndo(); cekSyntaxOtomatis();
    });
    b.addEventListener("dblclick", (e) => { e.stopPropagation(); editNamaFileLangsung(name); });
    b.addEventListener("contextmenu", (e) => { e.preventDefault(); manageFile(name); });
    wrap.appendChild(b);
    if (name === "index.html") {
      let kunci = document.createElement("span");
      kunci.textContent = "🔒";
      kunci.title = "index.html tidak bisa dihapus, tapi bisa ganti nama";
      kunci.style.cssText = "font-size:11px;padding:0 4px;opacity:.6";
      wrap.appendChild(kunci);
    } else {
      let x = document.createElement("button");
      x.textContent = "✕";
      x.title = "Ubah / Hapus " + name;
      x.className = "btn-hapus-file";
      x.setAttribute("data-file", name);
      x.addEventListener("click", (e) => {
        e.stopPropagation();
        if (typeof bukaPopupHapus === "function") bukaPopupHapus("file", name, name);
        else if (typeof hapusFile === "function") hapusFile(name);
      });
      wrap.appendChild(x);
    }
    tabsEl.appendChild(wrap);
  });
}
function renderTabs() {
  try { tampilNamaProyek(); } catch (e) {}
  if (typeof renderProyekBar === "function") renderProyekBar();
  renderTabsKe("fileTabs");
  if (editor) editor.value = App.files[App.activeFile] || "";
  updateInfo(); updateTombolUndo(); cekSyntaxOtomatis();
}
function updateInfo() {
  let infoBaris = document.getElementById("infoBaris");
  if (infoBaris) {
    let namaProyek = ((App.proyek || []).find(x => x.id === App.idProyekAktif) || {}).nama;
    infoBaris.textContent = "Proyek: " + namaProyek + " • Berkas: " + App.activeFile + " (" + getFileTerisi().length + " file terisi, total " + Object.keys(App.files).length + " file) • Tersimpan otomatis";
  }
  if (typeof updateNomorBaris === "function") updateNomorBaris();
}
function updateNomorBaris() {
  let el = document.getElementById("nomorBaris");
  if (!el || !editor) return;
  let isi = editor.value || "";
  let pos = editor.selectionStart || 0;
  let sebelumKursor = isi.slice(0, pos);
  let baris = sebelumKursor.split("\n").length;
  let jml = isi.split("\n").length;
  let enterTerakhir = sebelumKursor.lastIndexOf("\n");
  let kolom = pos - enterTerakhir;
  let hurufKe = pos + 1;
  el.textContent = "Baris " + baris + " / " + jml + " • Kolom " + kolom + " • Huruf ke-" + hurufKe;
  let vs = document.getElementById("vsBaris");
  if (vs) vs.textContent = "Baris " + baris + " • Kolom " + kolom;
}
function saveEditor() {
  if (App.activeFile && editor) App.files[App.activeFile] = editor.value;
}
var timerSimpan;
var timerUndo;
var timerCek;
function onKetik() {
  saveEditor(); updateInfo();
  clearTimeout(timerUndo); timerUndo = setTimeout(() => { simpanUndo(); }, 800);
  clearTimeout(timerSimpan); timerSimpan = setTimeout(() => { if (typeof simpanDB === "function") simpanDB(); }, 500);
  clearTimeout(timerCek); timerCek = setTimeout(() => { cekSyntaxOtomatis(); }, 1000);
}
function addFile() {
  if (typeof cekBatasFile === "function") { if (!cekBatasFile()) return; }
  else if (Object.keys(App.files).length >= 20) { alert("Sudah 20 file, hapus dulu satu"); return; }
  let name = prompt("Nama file baru (contoh: player.js, musuh.css):");
  if (!name) return;
  name = name.trim();
  if (!name.includes(".")) { alert("Harus ada titiknya, contoh: player.js"); return; }
  if (name in App.files) { alert("File " + name + " sudah ada, ganti namanya dulu"); return; }
  App.files[name] = ""; App.activeFile = name;
  if (typeof modePintarDariFile === "function") modePintarDariFile(name);
  renderTabs(); if (typeof simpanDB === "function") simpanDB();
}
function manageFile(name) {
  if (typeof bukaPopupHapus === "function") { bukaPopupHapus("file", name, name); return; }
  let pesan = "Kelola " + name + "?\nOK = Ganti Nama";
  if (name !== "index.html") pesan += ", Batal = Hapus File";
  else pesan += ", Batal = Batal";
  let pilih = confirm(pesan);
  if (pilih) { editNamaFileLangsung(name); }
  else { if (name === "index.html") return; if (typeof hapusFile === "function") hapusFile(name); }
}
function kembalikanFileTerhapus() {
  if (typeof lihatTongSampahFile === "function") { lihatTongSampahFile(); return; }
  if (!fileTerhapusTerakhir) { alert("Tidak ada file yang baru dihapus"); return; }
  if (fileTerhapusTerakhir.nama in App.files) { alert("File itu sudah ada lagi"); return; }
  App.files[fileTerhapusTerakhir.nama] = fileTerhapusTerakhir.isi;
  App.activeFile = fileTerhapusTerakhir.nama;
  fileTerhapusTerakhir = null;
  renderTabs(); if (typeof simpanDB === "function") simpanDB();
}
function cariDiFile() {
  let kata = prompt("Cari kata apa di file " + App.activeFile + "?");
  if (!kata) return;
  let teks = editor ? editor.value || "" : "";
  let idx = teks.toLowerCase().indexOf(kata.toLowerCase());
  if (idx === -1) { alert("Tidak ketemu: " + kata); return; }
  if (!editor) return;
  editor.focus();
  editor.selectionStart = idx;
  editor.selectionEnd = idx + kata.length;
}
function salinSemuaFile() {
  saveEditor(); if (typeof simpanDB === "function") simpanDB();
  let terisi = getFileTerisi();
  let semua = terisi.map(n => "=== " + n + " ===\n" + App.files[n]).join("\n\n");
  navigator.clipboard.writeText(semua).then(() => alert("Semua " + terisi.length + " file terisi disalin"));
}
function salinKode() {
  saveEditor(); if (typeof simpanDB === "function") simpanDB();
  if (editor) navigator.clipboard.writeText(editor.value).then(() => alert("Disalin: " + App.activeFile));
}
function download() {
  saveEditor(); if (typeof simpanDB === "function") simpanDB();
  let blob = new Blob([editor ? editor.value : ""], { type: "text/plain" });
  let a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = App.activeFile;
  a.click();
}
function bersihkan() {
  simpanUndo();
  if (!confirm("Hapus isi file " + App.activeFile + "?")) return;
  App.files[App.activeFile] = "";
  if (editor) editor.value = "";
  renderTabs(); if (typeof simpanDB === "function") simpanDB();
}
// ===== CEK SYNTAX - fallback aman kalau error.js belum ke-load =====
function cekSyntax() {
  if (typeof cekDenganParserBrowser === "function") {
    try {
      let isi = editor ? editor.value || "" : "";
      let r = cekDenganParserBrowser(isi, App.activeFile);
      if (r) return { aman: r.aman, baris: r.baris || 1, pesan: r.pesan || "", kataSalah: r.kataSalah || "", kataBetul: r.kataBetul || "" };
    } catch (e) {}
  }
  return { aman: true, baris: 0, pesan: "" };
}
function tampilkanStatusSyntax(cek) {
  let el = document.getElementById("statusSyntax");
  if (!el) return;
  if (cek.aman) { el.textContent = "✅ Aman — belum ada error"; el.className = ""; el.id = "statusSyntax"; el.classList.add("ok"); }
  else { el.textContent = "❌ Error di " + (cek.file || App.activeFile) + " Baris " + (cek.baris || 1) + ": " + (cek.pesan || ""); el.className = ""; el.id = "statusSyntax"; el.classList.add("err"); }
}
function cekSyntaxOtomatis() {
  if (typeof cekSemuaFileSebelumJalan === "function") {
    try {
      let h = cekSemuaFileSebelumJalan();
      if (h && !h.aman) { tampilkanStatusSyntax({ aman: false, file: h.file, baris: h.baris, pesan: h.pesan }); return; }
    } catch (e) {}
  }
  let c = cekSyntax();
  tampilkanStatusSyntax(c);
}
function cekSyntaxManual() {
  cekSyntaxOtomatis();
  let c = cekSyntax();
  if (c.aman) alert("Aman, tidak ada error syntax.");
  else alert("Error di Baris " + c.baris + ": " + c.pesan);
}
function betulkanOtomatis() {
  if (typeof perbaikiSyntaxOtomatis === "function") { perbaikiSyntaxOtomatis(); return; }
  // Fallback: jangan diam, kasih tau user
  alert("Perbaiki Syntax otomatis belum ada di error.js / formatter.js. Pencet Perbaiki Kode di Diskusi untuk pakai AI.");
}
function rapikanKode() {
  if (typeof formatKode === "function") { formatKode(); return; }
  if (!editor) return;
  // Rapikan ringan: trim baris kosong dobel
  editor.value = editor.value.replace(/\n{3,}/g, "\n\n");
  saveEditor(); updateInfo();
  alert("Sudah dirapikan ringan.");
}
function cekSemuaFileDenganParserBrowser() {
  if (typeof cekSemuaFileSebelumJalan === "function") {
    let hasilSemua = cekSemuaFileSebelumJalan();
    if (!hasilSemua.aman) {
      return { aman: false, file: hasilSemua.file, baris: hasilSemua.baris, kolom: 1, kataSalah: "", kataBetul: "", pesan: hasilSemua.pesan, contohSalah: "", contohBetul: "", sumber: "parser-browser" };
    }
    return { aman: true, baris: 0, pesan: "Aman" };
  }
  let namaFiles = Object.keys(App.files || {});
  for (let nama of namaFiles) {
    let isi = App.files[nama] || "";
    if (!isi.trim()) continue;
    let hasilParser = null;
    if (typeof cekDenganParserBrowser === "function") { hasilParser = cekDenganParserBrowser(isi, nama); }
    if (hasilParser && !hasilParser.aman) {
      return { aman: false, file: nama, baris: hasilParser.baris, kolom: 1, kataSalah: "", kataBetul: "", pesan: hasilParser.pesan, contohSalah: "", contohBetul: "", sumber: "parser-browser" };
    }
  }
  return { aman: true, baris: 0, pesan: "Aman" };
}
var paksaJalan = false;
function jalankan(paksa) {
  saveEditor(); if (typeof simpanDB === "function") simpanDB();
  sembunyikanErrorPreview();
  let cek = cekSemuaFileDenganParserBrowser();
  if (!cek.aman && !paksa && !paksaJalan) {
    try { errorTerakhir = "Baris " + cek.baris + ": " + cek.pesan + " | Kata salah: " + (cek.kataSalah || "") + " -> " + (cek.kataBetul || ""); } catch (e) {}
    let fileError = cek.file || App.activeFile;
    if (fileError && fileError !== App.activeFile && App.files[fileError] !== undefined) {
      saveEditor();
      App.activeFile = fileError;
      renderTabs();
      if (editor) editor.value = App.files[fileError] || "";
      updateInfo();
    }
    lokasiErrorTerakhir = { baris: cek.baris, kolom: cek.kolom || 1, panjangKata: (cek.kataSalah || "").length || 1 };
    tampilkanStatusSyntax(cek);
    let semuaBaris = (editor ? editor.value || "" : "").split("\n");
    let isiBarisSalah = semuaBaris[(cek.baris || 1) - 1] || "";
    let teks = "❌ Ada error!\n\nFile: " + fileError + "\nBaris: " + cek.baris + ", Kolom: " + (cek.kolom || 1) + "\nLokasi seperti GitHub: " + cek.baris + ":" + (cek.kolom || 1) + "\nKata yang salah: " + cek.kataSalah + (cek.kataBetul ? "\nYang betul: " + cek.kataBetul : "") + "\n\nArtinya: " + cek.pesan + "\n\nContoh salah: " + cek.contohSalah + "\nContoh betul: " + cek.contohBetul;
    if (isiBarisSalah) { teks += "\n\nIsi barisnya:\n" + isiBarisSalah + "\n" + " ".repeat(Math.max(0, (cek.kolom || 1) - 1)) + "^ di sini, huruf ke-" + (cek.kolom || 1); }
    teks += "\n\nKalau kamu yakin kodenya benar, pencet tombol Tetap Jalankan di bawah.";
    if (outputEl) { outputEl.textContent = teks; outputEl.onclick = function () { loncatKeError(); }; }
    let indo = document.getElementById("indoBox");
    if (indo) { indo.style.display = "block"; indo.textContent = teks; indo.style.cursor = "pointer"; indo.onclick = function () { loncatKeError(); }; }
    let tombol = document.getElementById("tombolErrorHasil");
    if (tombol) {
      tombol.style.display = "flex";
      if (!document.getElementById("btnPaksaJalan")) {
        let b = document.createElement("button");
        b.id = "btnPaksaJalan";
        b.textContent = "▶ Tetap Jalankan";
        b.addEventListener("click", function () { paksaJalan = true; jalankan(true); setTimeout(function () { paksaJalan = false; }, 500); });
        tombol.appendChild(b);
      }
    }
    if (typeof tampilLayar === "function") tampilLayar('hasil');
    return;
  }
  paksaJalan = false;
  try { errorTerakhir = ""; } catch (e) {}
  lokasiErrorTerakhir = null;
  if (App.proyekMode === "1") {
    if (App.activeFile.endsWith(".py")) return jalankanPython();
    if (App.activeFile.endsWith(".lua")) return jalankanLua();
    if (App.activeFile.endsWith(".js")) return jalankanJS1File();
    if (outputEl) outputEl.textContent = "Mode 1 File tidak bisa ditampilkan sebagai web.";
    if (typeof tampilLayar === "function") tampilLayar('hasil'); return;
  }
  if (App.activeFile.endsWith(".py")) return jalankanPython();
  if (App.activeFile.endsWith(".lua")) return jalankanLua();
  let html = App.files["index.html"] || "<h1>Belum ada index.html</h1>";
  let css = Object.keys(App.files).filter(n => n.endsWith(".css")).map(n => App.files[n]).join("\n");
  let js = Object.keys(App.files).filter(n => n.endsWith(".js")).map(n => App.files[n]).join("\n");
  let gabung = html.replace(/<script[^>]*src=["'][^"']+["'][^>]*><\/script>/gi, "");
  if (gabung.includes("</head>")) gabung = gabung.replace("</head>", "<style>" + css + "</style></head>");
  else gabung = "<style>" + css + "</style>" + gabung;
  let jsAman = "<script>\n" +
    "window.onerror=function(m, src, baris, kolom, err){\n" +
    "  let teks = String(m || 'Error di preview');\n" +
    "  let stack = err && err.stack ? String(err.stack) : '';\n" +
    "  parent.postMessage({type:'err', msg: teks, baris: baris || 0, kolom: kolom || 0, stack: stack}, '*');\n" +
    "  return true;\n" +
    "};\n" +
    "window.addEventListener('unhandledrejection', function(e){\n" +
    "  parent.postMessage({type:'err', msg: 'Janji gagal: ' + String(e.reason || ''), baris: 0, kolom: 0, stack: ''}, '*');\n" +
    "});\n" + js + "\n</script>";
  if (gabung.includes("</body>")) gabung = gabung.replace("</body>", jsAman + "</body>");
  else gabung += jsAman;
  if (previewEl) previewEl.srcdoc = gabung;
  if (previewWrap) previewWrap.style.display = "block";
  if (outputEl) outputEl.textContent = "Jalankan Web berhasil. File terisi: " + getFileTerisi().join(", ");
  if (typeof tampilLayar === "function") tampilLayar('preview');
}
window.addEventListener("message", (e) => {
  if (e.data && e.data.type === 'err') {
    let msg = String(e.data.msg || "Error di Preview");
    let rendah = msg.toLowerCase();
    let arti = msg;
    if (rendah.includes("cannot read properties") && rendah.includes("null")) {
      arti = "Ada elemen yang tidak ketemu. Mungkin id di HTML salah, atau id di JS salah. Cek getElementById kamu. Pastikan id di HTML sama persis dengan id di JS.";
    }
    else if (rendah.includes("is not defined")) {
      arti = msg + ". Mungkin nama function atau variabel belum dibuat, atau salah ketik namanya.";
    }
    else if (rendah.includes("cannot read properties")) {
      arti = "Ada yang belum ada tapi sudah dipakai di preview. Cek id dan variabel kamu.";
    }
    let teks = "❌ Error di Preview";
    if (e.data.baris) teks += " Baris " + e.data.baris;
    teks += ": " + arti;
    if (e.data.baris) teks += "\n\nBaris di preview ini kira kira sama dengan baris di file JS gabungan. Kalau JS kamu ada di banyak file. Cek file JS yang terakhir kamu ubah.";
    teks += "\n\nCoba cek: 1. Id di HTML sama dengan id di JS. 2. Function sudah dibuat sebelum dipakai. 3. Tidak ada huruf yang salah ketik.";
    tampilkanError(teks);
  }
});
function jalankanJS1File() {
  try {
    let logs = [];
    let lamaLog = console.log;
    console.log = (...a) => logs.push(a.join(" "));
    let hasil = eval(editor ? editor.value : "");
    console.log = lamaLog;
    if (outputEl) outputEl.textContent = (logs.join("\n") + "\n" + (hasil !== undefined ? "Hasil: " + hasil : "")).trim() || "Jalan, tapi tidak ada print.";
    if (typeof tampilLayar === "function") tampilLayar('hasil');
  } catch (e) { tampilkanError("Error JS: " + e.message); }
}
async function jalankanPython() {
  saveEditor(); if (typeof simpanDB === "function") simpanDB();
  let code = editor ? editor.value || "" : "";
  if (code.includes("input(")) { tampilkanError("Error: input() tidak bisa di web."); return; }
  tampilLoadingPython(true, "Sedang siapkan Python...", 10);
  if (outputEl) outputEl.textContent = "⏳ Tunggu, Python sedang disiapkan di belakang layar...";
  if (typeof tampilLayar === "function") tampilLayar('hasil');
  if (!pythonWorker) {
    try { pythonWorker = new Worker("worker.js"); }
    catch (err) {
      tampilLoadingPython(false);
      tampilkanError("Browser ini tidak dukung Worker: " + err.message + "\nCoba buka lewat GitHub Pages, jangan buka file langsung (file://).");
      return;
    }
    pythonWorker.onmessage = function (e) {
      let data = e.data || {};
      if (data.tipe === "status") { tampilLoadingPython(true, data.teks, data.persen); }
      else if (data.tipe === "selesai") { tampilLoadingPython(false); if (outputEl) outputEl.textContent = data.hasil; }
      else if (data.tipe === "error") { tampilLoadingPython(false); tampilkanError("Error Python: " + data.pesan); }
    };
    pythonWorker.onerror = function (err) {
      tampilLoadingPython(false);
      tampilkanError("Error Worker Python: " + (err.message || "Worker gagal jalan. Pastikan file worker.js ada di GitHub dan buka lewat https, bukan file://"));
    };
  }
  pythonWorker.postMessage({ tipe: "python", kode: code });
}
function jalankanLua() {
  saveEditor(); if (typeof simpanDB === "function") simpanDB();
  if (!window.fengari) { tampilkanError("Error: Fengari belum dimuat."); return; }
  try {
    let out = [];
    let L = fengari.luaL_newstate();
    fengari.luaL_openlibs(L);
    fengari.lua_pushcfunction(L, (L2) => {
      let n = fengari.lua_gettop(L2);
      let arr = [];
      for (let i = 1; i <= n; i++) arr.push(fengari.lua_tojsstring(L2, i));
      out.push(arr.join(" "));
      return 0;
    });
    fengari.lua_setglobal(L, "print");
    let status = fengari.luaL_dostring(L, fengari.to_luastring(editor ? editor.value || "" : ""));
    if (status !== 0) {
      let err = fengari.lua_tojsstring(L, -1);
      tampilkanError("Error Lua: " + err);
      return;
    }
    if (outputEl) outputEl.textContent = out.join("\n") || "(Berjalan, tapi tidak ada print)";
    if (typeof tampilLayar === "function") tampilLayar('hasil');
  } catch (e) { tampilkanError("Error Lua: " + e.message); }
}
var sedangModePintar = false;
function gantiProyek(mode) {
  App.proyekMode = mode;
  document.getElementById("btn1File")?.classList.toggle("aktif", mode === "1");
  document.getElementById("btn5File")?.classList.toggle("aktif", mode === "5");
  let t1 = document.getElementById("tabs1");
  let ft = document.getElementById("fileTabs");
  if (t1) t1.style.display = mode === "1" ? "flex" : "none";
  if (ft) ft.style.display = "flex";
  tampilNamaProyek();
}
var ukuranFont = 14;
function ubahUkuran(d) {
  ukuranFont = Math.max(10, Math.min(22, ukuranFont + d));
  if (editor) editor.style.fontSize = ukuranFont + "px";
}
function layarPenuh() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.();
}
var deferredPrompt = null;
var sudahInstall = false;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  let btns = document.querySelectorAll("button");
  btns.forEach(b => {
    if (b.textContent.includes("Install")) {
      b.textContent = "⬇ Install Koding Kamu";
      b.style.background = "#111";
      b.style.color = "#fff";
      b.style.fontWeight = "800";
    }
  });
});
window.addEventListener("appinstalled", () => { deferredPrompt = null; sudahInstall = true; });
async function installPWA() {
  if (sudahInstall || window.matchMedia("(display-mode: standalone)").matches) {
    alert("Koding Kamu sudah ter-install di HP kamu. Cek di menu HP / Layar Utama.");
    return;
  }
  if (deferredPrompt) {
    deferredPrompt.prompt();
    let pilihan = await deferredPrompt.userChoice;
    if (pilihan.outcome === "accepted") { alert("Terima kasih! Koding Kamu sedang di-install..."); }
    else { alert("Install dibatalkan. Kamu bisa coba lagi dari Pengaturan > Install."); }
    deferredPrompt = null;
    return;
  }
  let isIPhone = /iPhone|iPad|iPod/.test(navigator.userAgent);
  if (isIPhone) { alert("Di iPhone: Tekan tombol Bagikan (kotak + panah ke atas) > Tambahkan ke Layar Utama > Tambah"); }
  else {
    alert("Belum bisa Install otomatis.\n\nCoba:\n1. Refresh halaman ini dulu, tunggu 5 detik\n2. Di Chrome: titik 3 (kanan atas) > Install aplikasi / Tambahkan ke Layar Utama\n\nPastikan buka lewat https (GitHub Pages), bukan file://");
  }
}
function pakaiTemplate5(jenis) {
  if (!confirm("Ganti semua file di proyek ini dengan template " + jenis + "?")) return;
  if (jenis === "ular") {
    App.files = {
      "index.html": "<!DOCTYPE html><html><head><meta charset='utf-8'><link rel='stylesheet' href='style.css'></head><body><h2>Game Ular</h2><canvas id='c' width='300' height='300'></canvas><p id='skor'>Skor: 0</p><button id='btnMulai'>Mulai</button></body></html>",
      "style.css": "body{font-family:sans-serif;text-align:center}canvas{border:2px solid #333;background:#fff}",
      "script.js": "let c=document.getElementById('c');let x=c.getContext('2d');let ular=[{x:5,y:5}];let arah={x:1,y:0};let makan={x:8,y:8};let skor=0;let jalan=false;document.getElementById('btnMulai').onclick=function(){if(jalan)return;jalan=true;setInterval(gambar,150)};function gambar(){let kepala={x:ular[0].x+arah.x,y:ular[0].y+arah.y};ular.unshift(kepala);if(kepala.x===makan.x&&kepala.y===makan.y){skor++;document.getElementById('skor').textContent='Skor: '+skor;makan={x:Math.floor(Math.random()*15),y:Math.floor(Math.random()*15)}}else ular.pop();x.clearRect(0,0,300,300);x.fillStyle='red';x.fillRect(makan.x*20,makan.y*20,20,20);x.fillStyle='green';ular.forEach(p=>x.fillRect(p.x*20,p.y*20,20,20))}document.addEventListener('keydown',e=>{if(e.key==='ArrowUp')arah={x:0,y:-1};if(e.key==='ArrowDown')arah={x:0,y:1};if(e.key==='ArrowLeft')arah={x:-1,y:0};if(e.key==='ArrowRight')arah={x:1,y:0}})",
      "data.json": '{"nama":"Game Ular"}',
      "README.md": "# Game Ular"
    };
  }
  if (jenis === "tugas") {
    App.files = {
      "index.html": "<!DOCTYPE html><html><head><link rel='stylesheet' href='style.css'></head><body><h2>Daftar Tugas</h2><input id='t' placeholder='Tugas baru'><button id='btnTambah'>Tambah</button><ul id='list'></ul></body></html>",
      "style.css": "body{font-family:sans-serif;padding:20px}li{margin:6px 0}",
      "script.js": "document.getElementById('btnTambah').onclick=function(){let v=document.getElementById('t').value;if(!v)return;let li=document.createElement('li');li.textContent=v;li.onclick=function(){li.remove()};document.getElementById('list').appendChild(li);document.getElementById('t').value=''}",
      "data.json": '{"tugas":[]}',
      "README.md": "# Daftar Tugas"
    };
  }
  if (jenis === "kalkulator") {
    App.files = {
      "index.html": "<!DOCTYPE html><html><head><link rel='stylesheet' href='style.css'></head><body><h2>Kalkulator</h2><input id='a' type='number' placeholder='Angka 1'><input id='b' type='number' placeholder='Angka 2'><br><button id='btnTambah'>+</button><button id='btnKurang'>-</button><button id='btnKali'>x</button><button id='btnBagi'>:</button><p id='hasil'>Hasil: -</p></body></html>",
      "style.css": "body{font-family:sans-serif;text-align:center;padding:20px}input{padding:10px;margin:4px}button{padding:10px 16px;margin:4px}",
      "script.js": "function hitung(op){let a=Number(document.getElementById('a').value);let b=Number(document.getElementById('b').value);let h=0;if(op==='+')h=a+b;if(op==='-')h=a-b;if(op==='*')h=a*b;if(op==='/')h=a/b;document.getElementById('hasil').textContent='Hasil: '+h}document.getElementById('btnTambah').onclick=function(){hitung('+')};document.getElementById('btnKurang').onclick=function(){hitung('-')};document.getElementById('btnKali').onclick=function(){hitung('*')};document.getElementById('btnBagi').onclick=function(){hitung('/')};",
      "data.json": '{}',
      "README.md": "# Kalkulator"
    };
  }
  App.activeFile = "index.html";
  renderTabs(); if (typeof simpanDB === "function") simpanDB(); jalankan();
}
(function () {
  let panel = document.getElementById("panelSimbol");
  let tombol = document.getElementById("btnSimbol");
  let wadah = document.getElementById("symbols");
  if (!wadah) return;
  wadah.innerHTML = "";
  ["<", ">", "{", "}", "(", ")", "[", "]", ";", "=", "\"", "'", "/", "_", "-"].forEach(ch => {
    let b = document.createElement("button");
    b.textContent = ch;
    b.type = "button";
    b.addEventListener("click", () => {
      simpanUndo();
      if (!editor) return;
      let pos = editor.selectionStart;
      editor.value = editor.value.slice(0, pos) + ch + editor.value.slice(pos);
      editor.focus();
      editor.selectionStart = editor.selectionEnd = pos + 1;
      saveEditor(); if (typeof simpanDB === "function") simpanDB();
      if (panel) panel.style.display = "none";
    });
    wadah.appendChild(b);
  });
  if (tombol && panel) {
    tombol.addEventListener("click", () => {
      let buka = panel.style.display === "none" || panel.style.display === "";
      panel.style.display = buka ? "grid" : "none";
    });
  }
})();
(async () => {
  let jatahBox = document.getElementById("jatahBox");
  if (jatahBox) {
    let hitung = 0;
    try { if (typeof getJatah === "function") hitung = getJatah().hitung || 0; } catch (e) {}
    jatahBox.textContent = "Hari ini sudah tanya: " + hitung + " / 50 kali";
  }
  let id = new URLSearchParams(location.search).get("lihat");
  if (id) {
    try {
      let backend = (typeof getBackend === "function") ? getBackend() : "";
      let r = await fetch(backend + "/lihat/" + id);
      let d = await r.json();
      if (d.files) {
        if (typeof buatProyekBaru === "function") buatProyekBaru("Dari Link " + id);
        App.files = JSON.parse(JSON.stringify(d.files));
        App.activeFile = Object.keys(App.files)[0];
        renderTabs(); if (typeof simpanDB === "function") simpanDB();
      } else if (d.code) {
        if (editor) editor.value = d.code;
        App.files[App.activeFile] = d.code;
        renderTabs(); if (typeof simpanDB === "function") simpanDB();
      } else {
        let lama = null;
        try { if (typeof muatDB === "function") lama = await muatDB(); } catch (e) {}
        if (lama) {
          App.files = lama;
          let fa = null;
          try { if (typeof muatFileAktifDB === "function") fa = await muatFileAktifDB(); } catch (e) {}
          if (fa && App.files[fa]) App.activeFile = fa;
        }
        renderTabs();
      }
    } catch (e) { renderTabs(); }
  } else {
    if (App.proyek.length) {
      let p = App.proyek.find(x => x.id === App.idProyekAktif) || App.proyek[0];
      App.idProyekAktif = p.id;
      let isiProyek = p.files || {};
      if (!isiProyek || Object.keys(isiProyek).length === 0) {
        isiProyek = { "index.html": "<h1>Halo</h1>\n<p>Pilih template di atas, lalu Jalankan</p>" };
        p.files = JSON.parse(JSON.stringify(isiProyek));
        if (typeof simpanDaftarProyek === "function") simpanDaftarProyek();
      }
      App.files = JSON.parse(JSON.stringify(isiProyek));
      App.activeFile = p.fileAktif && p.files[p.fileAktif] ? p.fileAktif : Object.keys(App.files)[0];
    } else {
      let lama = null;
      try { if (typeof muatDB === "function") lama = await muatDB(); } catch (e) {}
      if (lama && Object.keys(lama).length) {
        App.files = lama;
        let fa = null;
        try { if (typeof muatFileAktifDB === "function") fa = await muatFileAktifDB(); } catch (e) {}
        if (fa && App.files[fa]) App.activeFile = fa;
      }
      let idBaru = "p_" + Date.now();
      App.proyek.push({ id: idBaru, nama: "Proyek Pertama", tanggal: new Date().toISOString(), files: JSON.parse(JSON.stringify(App.files)), fileAktif: App.activeFile });
      App.idProyekAktif = idBaru;
      if (typeof simpanDaftarProyek === "function") simpanDaftarProyek();
    }
    renderTabs();
  }
  if (typeof renderDaftarProyek === "function") renderDaftarProyek();
  try { if (typeof isiTerakhirBackup !== "undefined") isiTerakhirBackup = JSON.stringify(App.files); } catch (e) {}
})();
if (typeof updateDiskusiInfo === "function") updateDiskusiInfo();
updateTombolUndo();
