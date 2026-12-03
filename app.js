// === APP.JS KODING KAMU - UPGRADE PERBAIKAN ERROR ===
let FILES = {
  "index.html": "<h1>Halo</h1>\n<p>Pilih template di atas, lalu Jalankan</p>",
  "style.css": "body{font-family:sans-serif;padding:20px;}",
  "script.js": "console.log('jalan');",
  "data.json": "{}",
  "README.md": "# Proyek Saya"
};
let activeFile = "index.html";
let proyekMode = "5";
let modelPilih = "cepat";
let diskusiHistory = [];
let abortCtrl = null;
let gambarTerpilih = null;
let namaGambarTerpilih = "";
const MAX_FILE = 20;
const MAX_JATAH = 50;
const MAX_PROYEK = 30;
let fileTerhapusTerakhir = null;
let pyodideSiap = null;
let errorTerakhir = null;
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
if(localStorage.getItem("modeGelap")==="1") document.body.classList.add("dark");
function gantiMode(){
  let gelap = document.body.classList.toggle("dark");
  document.body.classList.remove("light");
  localStorage.setItem("modeGelap", gelap ? "1" : "0");
  localStorage.setItem("modeTerang", gelap ? "0" : "1");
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
// === BARU: AUTO TUTUP KURUNG ===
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
// === BARU: CEK SYNTAX + JELASKAN HURUF YANG SALAH ===
const TYPO = { "funtion":"function","fuction":"function","funciton":"function","consol":"console","consoel":"console","documen":"document","documnet":"document","getElementById":"getElementById","getElementByid":"getElementById","alret":"alert","aleart":"alert","retrun":"return","retun":"return","pritn":"print","prnt":"print","improt":"import","fromm":"from","ture":"true","flase":"false","nul":"null","undfined":"undefined","lenght":"length","lenth":"length","innerHTLM":"innerHTML","innerHtml":"innerHTML" };
function cariTypo(kode){
  for(let salah in TYPO){
    let idx = kode.indexOf(salah);
    if(idx !== -1){
      let sebelum = kode.slice(0, idx).split("\n");
      return { baris: sebelum.length, kolom: sebelum[sebelum.length-1].length + 1, kataSalah: salah, kataBetul: TYPO[salah] };
    }
  }
  return null;
}
function hitungKurung(kode, buka, tutup){
  let b = 0, t = 0;
  for(let c of kode){ if(c===buka) b++; if(c===tutup) t++; }
  return b - t;
}
function cekSyntax(){
  if(!editor) return { aman:true };
  let kode = editor.value || "";
  let barisArr = kode.split("\n");
  if(activeFile.endsWith(".js")){
    let typo = cariTypo(kode);
    if(typo) return { aman:false, baris:typo.baris, kolom:typo.kolom, kataSalah:typo.kataSalah, kataBetul:typo.kataBetul, pesan:"Kamu tulis "+typo.kataSalah+", yang betul "+typo.kataBetul, contohSalah:typo.kataSalah, contohBetul:typo.kataBetul };
    try{ new Function(kode); }catch(e){
      let m = e.message || "";
      let baris = 1;
      let mm = m.match(/line (\d+)/i);
      if(mm) baris = parseInt(mm[1]);
      let kata = barisArr[baris-1] ? barisArr[baris-1].trim().slice(0,30) : "";
      let pesan = "Ada yang salah di cara tulis kode JavaScript.";
      if(m.includes("Unexpected token")) pesan = "Ada tanda yang salah atau kurang, misal kurang kurung atau koma.";
      if(m.includes("is not defined")) pesan = "Ada nama yang belum dibuat. Cek nama variabel / fungsi.";
      if(m.includes("Unexpected end")) pesan = "Ada kurung yang belum ditutup.";
      return { aman:false, baris, kolom:1, kataSalah:kata, kataBetul:"", pesan, contohSalah:kata, contohBetul:"" };
    }
    let kurangKurung = hitungKurung(kode,"{","}");
    if(kurangKurung > 0) return { aman:false, baris:barisArr.length, kolom:1, kataSalah:"}", kataBetul:"}", pesan:"Kurang "+kurangKurung+" tanda tutup } . Kurung buka lebih banyak dari tutup.", contohSalah:"{ tanpa }", contohBetul:"{ ... }" };
    if(kurangKurung < 0) return { aman:false, baris:barisArr.length, kolom:1, kataSalah:"}", kataBetul:"", pesan:"Kelebihan tanda tutup } . Ada } yang tidak ada pasangannya.", contohSalah:"} berlebih", contohBetul:"hapus } yang berlebih" };
    let kurangBuka = hitungKurung(kode,"(",")");
    if(kurangBuka > 0) return { aman:false, baris:barisArr.length, kolom:1, kataSalah:")", kataBetul:")", pesan:"Kurang "+kurangBuka+" tanda tutup ) .", contohSalah:"( tanpa )", contohBetul:"( ... )" };
    if(kurangBuka < 0) return { aman:false, baris:barisArr.length, kolom:1, kataSalah:")", kataBetul:"", pesan:"Kelebihan tanda tutup ) .", contohSalah:") berlebih", contohBetul:"hapus ) yang berlebih" };
  }
  if(activeFile.endsWith(".html")){
    let typo = cariTypo(kode);
    if(typo) return { aman:false, baris:typo.baris, kolom:typo.kolom, kataSalah:typo.kataSalah, kataBetul:typo.kataBetul, pesan:"Kamu tulis "+typo.kataSalah+", yang betul "+typo.kataBetul, contohSalah:typo.kataSalah, contohBetul:typo.kataBetul };
    let buka = (kode.match(/<div/g)||[]).length, tutup = (kode.match(/<\/div>/g)||[]).length;
    if(buka > tutup) return { aman:false, baris:barisArr.length, kolom:1, kataSalah:"</div>", kataBetul:"</div>", pesan:"Kurang "+(buka-tutup)+" penutup </div>. Setiap <div> harus ada </div>.", contohSalah:"<div> tanpa </div>", contohBetul:"<div> ... </div>" };
    if(buka < tutup) return { aman:false, baris:barisArr.length, kolom:1, kataSalah:"</div>", kataBetul:"", pesan:"Kelebihan penutup </div>.", contohSalah:"</div> berlebih", contohBetul:"hapus </div> yang berlebih" };
  }
  if(activeFile.endsWith(".css")){
    let kurang = hitungKurung(kode,"{","}");
    if(kurang > 0) return { aman:false, baris:barisArr.length, kolom:1, kataSalah:"}", kataBetul:"}", pesan:"Kurang "+kurang+" tanda tutup } di CSS.", contohSalah:"body{ ... tanpa }", contohBetul:"body{ ... }" };
    if(kurang < 0) return { aman:false, baris:barisArr.length, kolom:1, kataSalah:"}", kataBetul:"", pesan:"Kelebihan tanda tutup } di CSS.", contohSalah:"} berlebih", contohBetul:"hapus } yang berlebih" };
  }
  if(activeFile.endsWith(".py")){
    let typo = cariTypo(kode);
    if(typo) return { aman:false, baris:typo.baris, kolom:typo.kolom, kataSalah:typo.kataSalah, kataBetul:typo.kataBetul, pesan:"Kamu tulis "+typo.kataSalah+", yang betul "+typo.kataBetul, contohSalah:typo.kataSalah, contohBetul:typo.kataBetul };
    for(let i=0;i<barisArr.length;i++){
      let b = barisArr[i];
      if(b.trim().startsWith("def ") && !b.trim().endsWith(":")) return { aman:false, baris:i+1, kolom:b.length+1, kataSalah:":", kataBetul:":", pesan:"Di Python, setelah def harus ada titik dua : di akhir.", contohSalah:"def halo()", contohBetul:"def halo():" };
      if(b.trim().startsWith("if ") && !b.trim().endsWith(":")) return { aman:false, baris:i+1, kolom:b.length+1, kataSalah:":", kataBetul:":", pesan:"Di Python, setelah if harus ada titik dua : di akhir.", contohSalah:"if x > 1", contohBetul:"if x > 1:" };
      if(b.trim().startsWith("for ") && !b.trim().endsWith(":")) return { aman:false, baris:i+1, kolom:b.length+1, kataSalah:":", kataBetul:":", pesan:"Di Python, setelah for harus ada titik dua : di akhir.", contohSalah:"for i in range(5)", contohBetul:"for i in range(5):" };
    }
    let kurang = hitungKurung(kode,"(",")");
    if(kurang > 0) return { aman:false, baris:barisArr.length, kolom:1, kataSalah:")", kataBetul:")", pesan:"Kurang "+kurang+" tanda tutup ) di Python.", contohSalah:"print( tanpa )", contohBetul:"print( ... )" };
  }
  if(activeFile.endsWith(".json")){
    try{ JSON.parse(kode); }catch(e){
      return { aman:false, baris:1, kolom:1, kataSalah:"JSON", kataBetul:"", pesan:"JSON tidak valid. Cek koma dan tanda petik. Pesan asli: "+e.message, contohSalah:"{ nama: Budi }", contohBetul:'{ "nama": "Budi" }' };
    }
  }
  return { aman:true };
}
function tampilkanStatusSyntax(hasil){
  let el = document.getElementById("statusSyntax");
  let tombol = document.getElementById("tombolErrorHasil");
  if(!el) return;
  if(hasil.aman){
    el.className = "ok"; el.id = "statusSyntax";
    el.textContent = "✅ Aman — belum ada error di " + activeFile;
    if(editor) editor.classList.remove("error");
    if(tombol) tombol.style.display = "none";
    errorTerakhir = null;
  } else {
    el.className = "err"; el.id = "statusSyntax";
    el.textContent = "❌ Baris " + hasil.baris + " salah — kata: " + hasil.kataSalah;
    if(editor) editor.classList.add("error");
    if(tombol) tombol.style.display = "flex";
    errorTerakhir = { ...hasil, file: activeFile };
  }
}
function cekSyntaxOtomatis(){
  let hasil = cekSyntax();
  tampilkanStatusSyntax(hasil);
  return hasil;
}
function cekSyntaxManual(){
  let hasil = cekSyntaxOtomatis();
  if(hasil.aman){
    if(outputEl) outputEl.textContent = "✅ Aman! Tidak ada error di " + activeFile + ". Silakan JALANKAN.";
    tampilLayar('hasil');
  } else {
    let teks = "❌ Salah di " + activeFile + ", Baris " + hasil.baris + ", Kolom " + hasil.kolom + "\n\nKata yang salah: " + hasil.kataSalah + (hasil.kataBetul ? "\nYang betul: " + hasil.kataBetul : "") + "\n\nArtinya: " + hasil.pesan + "\n\nContoh salah: " + hasil.contohSalah + "\nContoh betul: " + hasil.contohBetul;
    if(outputEl) outputEl.textContent = teks;
    let indo = document.getElementById("indoBox");
    if(indo){ indo.style.display = "block"; indo.textContent = teks; }
    tampilLayar('hasil');
  }
}
// === BARU: BETULKAN OTOMATIS LOKAL - TIDAK PAKAI AI, TIDAK MAKAN JATAH ===
function betulkanOtomatis(){
  if(!editor) return;
  simpanUndo();
  let kode = editor.value || "";
  let diubah = [];
  for(let salah in TYPO){
    if(kode.includes(salah)){
      kode = kode.split(salah).join(TYPO[salah]);
      diubah.push(salah + " → " + TYPO[salah]);
    }
  }
  if(activeFile.endsWith(".py")){
    let lines = kode.split("\n");
    let baru = lines.map(l=>{
      if(l.trim().startsWith("def ") && !l.trim().endsWith(":")) { diubah.push("tambah : di def"); return l + ":"; }
      if(l.trim().startsWith("if ") && !l.trim().endsWith(":")) { diubah.push("tambah : di if"); return l + ":"; }
      if(l.trim().startsWith("for ") && !l.trim().endsWith(":")) { diubah.push("tambah : di for"); return l + ":"; }
      return l;
    });
    kode = baru.join("\n");
  }
  let kurangKurung = hitungKurung(kode,"{","}");
  if(kurangKurung > 0){ kode += "\n" + "}".repeat(kurangKurung); diubah.push("tambah " + kurangKurung + " tanda }"); }
  let kurangBuka = hitungKurung(kode,"(",")");
  if(kurangBuka > 0){ kode += ")".repeat(kurangBuka); diubah.push("tambah " + kurangBuka + " tanda )"); }
  if(activeFile.endsWith(".html")){
    let buka = (kode.match(/<div/g)||[]).length, tutup = (kode.match(/<\/div>/g)||[]).length;
    if(buka > tutup){ kode += "\n" + "</div>".repeat(buka-tutup); diubah.push("tambah " + (buka-tutup) + " penutup </div>"); }
  }
  if(!diubah.length){
    if(outputEl) outputEl.textContent = "Tidak ada error gampang yang bisa dibetulkan otomatis di " + activeFile + ". Coba pencet Perbaiki File Ini untuk error yang susah.";
    tampilLayar('hasil');
    return;
  }
  editor.value = kode;
  saveEditor(); renderTabs(); simpanDB(); cekSyntaxOtomatis();
  if(outputEl) outputEl.textContent = "✅ Berhasil dibetulkan otomatis (tanpa AI, tanpa makan jatah):\n" + diubah.join("\n") + "\n\nSilakan JALANKAN lagi.";
  tampilLayar('hasil');
}
function jelaskanError(){
  if(!errorTerakhir){
    let hasil = cekSyntax();
    if(hasil.aman){
      if(outputEl) outputEl.textContent = "Tidak ada error di " + activeFile + ". Tidak ada yang perlu dijelaskan.";
      tampilLayar('hasil');
      return;
    }
    errorTerakhir = { ...hasil, file: activeFile };
  }
  let e = errorTerakhir;
  let teks = "💡 Penjelasan Error\n\nFile: " + e.file + "\nBaris: " + e.baris + ", Kolom: " + e.kolom + "\nKata yang salah: " + e.kataSalah + (e.kataBetul ? "\nYang betul: " + e.kataBetul : "") + "\n\nKenapa salah?\n" + e.pesan + "\n\nContoh SALAH:\n" + e.contohSalah + "\n\nContoh BETUL:\n" + e.contohBetul + "\n\nCara betulkan: ganti kata yang salah dengan yang betul, atau pencet 🩹 Betulkan Otomatis.";
  let indo = document.getElementById("indoBox");
  if(indo){ indo.style.display = "block"; indo.textContent = teks; }
  if(outputEl) outputEl.textContent = teks;
  tampilLayar('hasil');
}
function tanyaDiskusiError(){
  if(!errorTerakhir){
    let hasil = cekSyntax();
    if(hasil.aman){ alert("Tidak ada error untuk ditanyakan."); return; }
    errorTerakhir = { ...hasil, file: activeFile };
  }
  let e = errorTerakhir;
  let pertanyaan = "Kenapa di " + e.file + ", Baris " + e.baris + ", kata " + e.kataSalah + " ini error? " + e.pesan + " Tolong jelaskan dengan contoh yang betul.";
  tampilLayar('diskusi');
  let inp = document.getElementById("diskusiInput");
  if(inp){ inp.value = pertanyaan; inp.focus(); }
}
if(editor){
  editor.addEventListener("focus", ()=>{
    setTimeout(()=>{ editor.scrollIntoView({block:"center", behavior:"smooth"}); }, 300);
  });
}
function tampilLayar(mana){
  let kode = document.getElementById("layarKode");
  let prev = document.getElementById("layarPreview");
  let disk = document.getElementById("layarDiskusi");
  let hasil = document.getElementById("layarHasil");
  let tabK = document.getElementById("tabKode");
  let tabP = document.getElementById("tabPreview");
  let tabD = document.getElementById("tabDiskusi");
  let tabH = document.getElementById("tabHasil");
  if(kode) kode.style.display = "none";
  if(prev) prev.style.display = "none";
  if(disk) disk.style.display = "none";
  if(hasil) hasil.style.display = "none";
  document.body.classList.remove('mode-preview','mode-diskusi','mode-hasil');
  [tabK, tabP, tabD, tabH].forEach(t => t && t.classList.remove("aktif"));
  if(mana === "preview"){
    if(prev) prev.style.display = "flex";
    document.body.classList.add('mode-preview');
    if(tabP) tabP.classList.add("aktif");
  } else if(mana === "diskusi"){
    if(disk) disk.style.display = "flex";
    document.body.classList.add('mode-diskusi');
    if(tabD) tabD.classList.add("aktif");
    let w = document.getElementById("diskusiWrap"); if(w) w.style.display = "flex";
    let b = document.getElementById("diskusiBox"); if(b) b.scrollTop = b.scrollHeight;
  } else if(mana === "hasil"){
    if(hasil) hasil.style.display = "flex";
    document.body.classList.add('mode-hasil');
    if(tabH) tabH.classList.add("aktif");
  } else {
    if(kode) kode.style.display = "flex";
    if(tabK) tabK.classList.add("aktif");
  }
  let sa = document.querySelector('.scrollArea'); if(sa) sa.scrollTop = 0;
}
function jalankanLagi(){ jalankan(); tampilLayar('preview'); }
function tampilkanError(teks){
  if(outputEl){ outputEl.style.display = "block"; outputEl.textContent = teks; }
  let baru = document.getElementById("kotakErrorPreview");
  if(baru){ baru.style.display = "block"; baru.textContent = "⚠️ ERROR: " + teks + "\n\nTekan Kode untuk betulkan."; }
  let tombol = document.getElementById("tombolErrorHasil");
  if(tombol) tombol.style.display = "flex";
  tampilLayar('preview');
}
function sembunyikanErrorPreview(){
  let baru = document.getElementById("kotakErrorPreview");
  if(baru) baru.style.display = "none";
}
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
      if(outputEl) outputEl.textContent = "Gambar dari " + sumber + " sudah terpilih. Sekarang tulis pertanyaan, lalu tekan Buatkan. Model Gambar akan dipakai.";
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
  if(outputEl) outputEl.textContent = "Gambar dibuang.";
  tampilLayar('hasil');
}
let DAFTAR_PROYEK = [];
try { DAFTAR_PROYEK = JSON.parse(localStorage.getItem("daftar_proyek") || "[]"); } catch(e){ DAFTAR_PROYEK = []; }
let ID_PROYEK_AKTIF = localStorage.getItem("id_proyek_aktif") || "";
function simpanDaftarProyek(){
  try{
    localStorage.setItem("daftar_proyek", JSON.stringify(DAFTAR_PROYEK));
    localStorage.setItem("id_proyek_aktif", ID_PROYEK_AKTIF);
  }catch(e){ alert("Memori HP penuh, hapus 1 proyek lama dulu"); }
}
function simpanProyekAktif(){
  if(!ID_PROYEK_AKTIF) return;
  if(editor && activeFile) FILES[activeFile] = editor.value;
  let p = DAFTAR_PROYEK.find(x => x.id === ID_PROYEK_AKTIF);
  if(p){ p.files = JSON.parse(JSON.stringify(FILES)); p.fileAktif = activeFile; p.tanggal = new Date().toISOString(); simpanDaftarProyek(); }
}
function buatProyekBaru(nama){
  if(!nama){ nama = prompt("Nama proyek baru, contoh: Toko Online, Game Ular"); if(!nama) return; nama = nama.trim(); }
  if(DAFTAR_PROYEK.length >= MAX_PROYEK){ alert("Sudah "+MAX_PROYEK+" proyek, hapus 1 dulu"); return; }
  simpanProyekAktif();
  let id = "p_" + Date.now();
  let baru = { id: id, nama: nama, tanggal: new Date().toISOString(), files: { "index.html": "<h1>"+nama+"</h1>\n<p>Mulai buat dengan tombol Buatkan di bawah</p>", "style.css": "body{font-family:sans-serif;padding:20px;}", "script.js": "console.log('jalan');" }, fileAktif: "index.html" };
  DAFTAR_PROYEK.push(baru); ID_PROYEK_AKTIF = id; FILES = baru.files; activeFile = "index.html";
  simpanDaftarProyek(); renderTabs(); renderDaftarProyek(); simpanDB();
  if(outputEl) outputEl.textContent = "Proyek baru dibuat: " + nama + ". Sekarang kamu di proyek ini.";
  tampilLayar('hasil');
}
function bukaProyek(id){
  if(id === ID_PROYEK_AKTIF) return; simpanProyekAktif();
  let p = DAFTAR_PROYEK.find(x => x.id === id); if(!p) return;
  ID_PROYEK_AKTIF = id; FILES = p.files; activeFile = p.fileAktif && p.files[p.fileAktif] ? p.fileAktif : Object.keys(FILES)[0];
  diskusiHistory = []; if(diskusiBox) diskusiBox.innerHTML = ""; updateDiskusiInfo(); simpanDaftarProyek(); renderTabs(); renderDaftarProyek(); simpanDB(); jalankan();
  if(outputEl) outputEl.textContent = "Dibuka: " + p.nama;
}
function gantiNamaProyek(id){ let p = DAFTAR_PROYEK.find(x => x.id === id); if(!p) return; let baru = prompt("Nama baru untuk " + p.nama, p.nama); if(!baru) return; p.nama = baru.trim(); simpanDaftarProyek(); renderDaftarProyek(); }
function hapusProyek(id){
  let p = DAFTAR_PROYEK.find(x => x.id === id); if(!p) return;
  if(!confirm("Hapus proyek " + p.nama + "? Tidak bisa dibatalkan.")) return;
  DAFTAR_PROYEK = DAFTAR_PROYEK.filter(x => x.id !== id);
  if(ID_PROYEK_AKTIF === id){
    if(DAFTAR_PROYEK.length){ ID_PROYEK_AKTIF = DAFTAR_PROYEK[0].id; FILES = DAFTAR_PROYEK[0].files; activeFile = DAFTAR_PROYEK[0].fileAktif || Object.keys(FILES)[0]; }
    else { ID_PROYEK_AKTIF = ""; FILES = {"index.html":"<h1>Halo</h1>"}; activeFile = "index.html"; }
  }
  simpanDaftarProyek(); renderTabs(); renderDaftarProyek(); simpanDB();
  if(outputEl) outputEl.textContent = "Proyek dihapus.";
  tampilLayar('hasil');
}
function manageProyek(id){ let p = DAFTAR_PROYEK.find(x => x.id === id); if(!p) return; let pilih = prompt("Proyek: "+p.nama+"\nKetik: BUKA / GANTI / HAPUS / batal"); if(!pilih) return; pilih = pilih.toLowerCase().trim(); if(pilih === "buka") bukaProyek(id); if(pilih === "ganti") gantiNamaProyek(id); if(pilih === "hapus") hapusProyek(id); }
function renderDaftarProyek(){
  let box = document.getElementById("daftarProyek"); if(!box) return; box.innerHTML = "";
  DAFTAR_PROYEK.forEach(p => {
    let jml = Object.keys(p.files || {}).filter(k => p.files[k] && p.files[k].trim() !== "").length;
    let b = document.createElement("button"); b.textContent = (p.id === ID_PROYEK_AKTIF ? "● " : "") + p.nama + " (" + jml + " file)"; b.className = p.id === ID_PROYEK_AKTIF ? "tab active" : "tab"; b.onclick = () => bukaProyek(p.id);
    let timer; b.addEventListener("touchstart", ()=>{ timer = setTimeout(()=>manageProyek(p.id), 500); }, {passive:true}); b.addEventListener("touchend", ()=>clearTimeout(timer), {passive:true}); b.addEventListener("touchmove", ()=>clearTimeout(timer), {passive:true}); b.oncontextmenu = (e) => { e.preventDefault(); manageProyek(p.id); }; box.appendChild(b);
  });
  let tambah = document.createElement("button"); tambah.textContent = "+ Proyek Baru"; tambah.className = "tab add"; tambah.onclick = () => buatProyekBaru(); box.appendChild(tambah);
}
let DB = null; let DB_JANJI = null;
function bukaDB(){ if(DB) return Promise.resolve(DB); if(DB_JANJI) return DB_JANJI; DB_JANJI = new Promise((res, rej)=>{ let req = indexedDB.open("KodingKamuDB", 1); req.onupgradeneeded = ()=>{ if(!req.result.objectStoreNames.contains("files")) req.result.createObjectStore("files"); }; req.onsuccess = ()=>{ DB = req.result; res(DB); }; req.onerror = ()=>rej(req.error); }); return DB_JANJI; }
async function simpanDB(){ try{ if(editor && activeFile) FILES[activeFile] = editor.value; simpanProyekAktif(); let db = await bukaDB(); let tx = db.transaction("files","readwrite"); let store = tx.objectStore("files"); store.put(FILES, "proyek_terakhir"); store.put(activeFile, "file_aktif"); store.put(new Date().toISOString(), "terakhir_disimpan"); }catch(e){} }
async function muatDB(){ try{ let db = await bukaDB(); return await new Promise((res)=>{ let tx = db.transaction("files","readonly"); let req = tx.objectStore("files").get("proyek_terakhir"); req.onsuccess = ()=>res(req.result || null); req.onerror = ()=>res(null); }); }catch(e){ return null; } }
async function muatFileAktifDB(){ try{ let db = await bukaDB(); return await new Promise((res)=>{ let tx = db.transaction("files","readonly"); let req = tx.objectStore("files").get("file_aktif"); req.onsuccess = ()=>res(req.result || null); req.onerror = ()=>res(null); }); }catch(e){ return null; } }
async function hapusSimpanan(){ if(!confirm("Hapus semua simpanan di HP ini? Semua proyek akan hilang.")) return; try{ let db = await bukaDB(); let tx = db.transaction("files","readwrite"); tx.objectStore("files").clear(); }catch(e){} DAFTAR_PROYEK = []; ID_PROYEK_AKTIF = ""; simpanDaftarProyek(); FILES = { "index.html": "<h1>Halo</h1>\n<p>Pilih template di atas, lalu Jalankan</p>", "style.css": "body{font-family:sans-serif;padding:20px;}", "script.js": "console.log('jalan');", "data.json": "{}", "README.md": "# Proyek Saya" }; activeFile = "index.html"; renderTabs(); renderDaftarProyek(); if(outputEl) outputEl.textContent = "Simpanan dihapus. Proyek baru."; tampilLayar('hasil'); }
window.addEventListener("beforeunload", ()=>{ simpanDB(); });
document.addEventListener("visibilitychange", ()=>{ if(document.hidden) simpanDB(); });
function getBackend(){ return (document.getElementById("renderUrl")?.value || "https://code-5kb0.onrender.com").trim().replace(/\/$/,""); }
function getJatah(){ let tgl = new Date().toDateString(); let d = JSON.parse(localStorage.getItem("jatah")||"{}"); if(d.tgl!==tgl) d={tgl,hitung:0}; return d; }
function tambahJatah(){ let d=getJatah(); if(d.hitung>=MAX_JATAH){ if(jatahBox) jatahBox.textContent="Jatah hari ini habis (50). Coba lagi besok."; return false; } d.hitung++; localStorage.setItem("jatah",JSON.stringify(d)); if(jatahBox) jatahBox.textContent="Hari ini sudah tanya: "+d.hitung+" / "+MAX_JATAH+" kali"; return true; }
if(jatahBox) jatahBox.textContent="Hari ini sudah tanya: "+getJatah().hitung+" / "+MAX_JATAH+" kali";
function getFileTerisi(){ return Object.keys(FILES).filter(n => FILES[n] && FILES[n].trim() !== ""); }
function renderTabs(){ if(!tabsEl) return; tabsEl.innerHTML=""; const daftar = getFileTerisi(); const tampil = daftar.length ? daftar : Object.keys(FILES); tampil.forEach(name=>{ let b=document.createElement("button"); b.textContent=name; b.className = name===activeFile ? "tab active" : "tab"; b.onclick=()=>{ saveEditor(); activeFile=name; editor.value=FILES[name]; updateInfo(); renderTabs(); simpanDB(); undoStack=[]; redoStack=[]; updateTombolUndo(); cekSyntaxOtomatis(); }; let timer; b.addEventListener("touchstart",()=>{ timer=setTimeout(()=>manageFile(name),500); }, {passive:true}); b.addEventListener("touchend",()=>clearTimeout(timer), {passive:true}); b.addEventListener("touchmove",()=>clearTimeout(timer), {passive:true}); b.oncontextmenu=(e)=>{ e.preventDefault(); manageFile(name); }; tabsEl.appendChild(b); }); let add=document.createElement("button"); add.textContent="+ File"; add.className="tab add"; add.onclick=addFile; tabsEl.appendChild(add); editor.value=FILES[activeFile]||""; updateInfo(); updateTombolUndo(); cekSyntaxOtomatis(); }
function updateInfo(){ if(infoBaris) infoBaris.textContent="Berkas: "+activeFile+" ("+getFileTerisi().length+" file) • Tersimpan otomatis"; updateNomorBaris(); }
function updateNomorBaris(){ let el=document.getElementById("nomorBaris"); if(!el || !editor) return; let jml=(editor.value||"").split("\n").length; let pos=editor.selectionStart||0; let baris=(editor.value||"").slice(0,pos).split("\n").length; el.textContent="Baris "+baris+" / "+jml; }
function saveEditor(){ if(activeFile && editor) FILES[activeFile]=editor.value; }
let timerSimpan; let timerUndo; let timerCek;
function onKetik(){
  saveEditor(); updateInfo();
  clearTimeout(timerUndo); timerUndo = setTimeout(()=>{ simpanUndo(); }, 800);
  clearTimeout(timerSimpan); timerSimpan = setTimeout(()=>{ simpanDB(); }, 500);
  clearTimeout(timerCek); timerCek = setTimeout(()=>{ cekSyntaxOtomatis(); }, 1000);
}
function addFile(){ if(Object.keys(FILES).length>=MAX_FILE){ alert("Sudah "+MAX_FILE+" file, hapus dulu satu"); return; } let name=prompt("Nama file baru (contoh: player.js, musuh.css):"); if(!name) return; name=name.trim(); if(!name.includes(".")){ alert("Harus ada titiknya, contoh: player.js"); return; } if(FILES[name]){ alert("File sudah ada"); return; } FILES[name]=""; activeFile=name; renderTabs(); simpanDB(); }
function manageFile(name){ let pilih=prompt("File: "+name+"\nKetik: GANTI / HAPUS / batal"); if(!pilih) return; pilih=pilih.toLowerCase().trim(); if(pilih==="hapus"){ if(Object.keys(FILES).length<=1){ alert("Minimal 1 file"); return; } if(!confirm("Hapus "+name+"?")) return; fileTerhapusTerakhir={nama:name, isi:FILES[name]}; delete FILES[name]; activeFile=Object.keys(FILES)[0]; renderTabs(); simpanDB(); if(outputEl) outputEl.textContent="Dihapus: "+name+". Tekan 'Kembalikan File' kalau salah hapus."; tampilLayar('hasil'); } if(pilih==="ganti"){ let baru=prompt("Nama baru untuk "+name); if(!baru||!baru.includes(".")){ alert("Harus ada titiknya"); return; } if(FILES[baru]){ alert("Nama sudah dipakai"); return; } FILES[baru]=FILES[name]; delete FILES[name]; if(activeFile===name) activeFile=baru; renderTabs(); simpanDB(); } }
function tukarFile(nama){ if(FILES[nama]!==undefined){ saveEditor(); activeFile=nama; editor.value=FILES[nama]; renderTabs(); simpanDB(); } }
function kembalikanFileTerhapus(){ if(!fileTerhapusTerakhir){ alert("Tidak ada file yang baru dihapus"); return; } if(FILES[fileTerhapusTerakhir.nama]){ alert("File itu sudah ada lagi"); return; } if(Object.keys(FILES).length>=MAX_FILE){ alert("Sudah "+MAX_FILE+" file"); return; } FILES[fileTerhapusTerakhir.nama]=fileTerhapusTerakhir.isi; activeFile=fileTerhapusTerakhir.nama; fileTerhapusTerakhir=null; renderTabs(); simpanDB(); if(outputEl) outputEl.textContent="File dikembalikan."; tampilLayar('hasil'); }
function cariDiFile(){ let kata=prompt("Cari kata apa di file "+activeFile+"?"); if(!kata) return; let teks=editor.value||""; let idx=teks.toLowerCase().indexOf(kata.toLowerCase()); if(idx===-1){ alert("Tidak ketemu: "+kata); return; } editor.focus(); editor.selectionStart=idx; editor.selectionEnd=idx+kata.length; let baris=teks.slice(0,idx).split("\n").length; if(outputEl) outputEl.textContent="Ketemu '"+kata+"' di baris "+baris; tampilLayar('hasil'); }
function salinSemuaFile(){ saveEditor(); simpanDB(); let terisi = getFileTerisi(); let semua=terisi.map(n=>"=== "+n+" ===\n"+FILES[n]).join("\n\n"); navigator.clipboard.writeText(semua).then(()=>alert("Semua "+terisi.length+" file terisi disalin")); }
// UPGRADE: jalankan sekarang cek dulu sebelum jalan
function jalankan(){
  saveEditor(); simpanDB();
  sembunyikanErrorPreview();
  let cek = cekSyntax();
  if(!cek.aman){
    tampilkanStatusSyntax(cek);
    let teks = "❌ Jangan jalan dulu, ada error!\n\nFile: " + activeFile + "\nBaris: " + cek.baris + ", Kolom: " + cek.kolom + "\nKata yang salah: " + cek.kataSalah + (cek.kataBetul ? "\nYang betul: " + cek.kataBetul : "") + "\n\nArtinya: " + cek.pesan + "\n\nContoh salah: " + cek.contohSalah + "\nContoh betul: " + cek.contohBetul + "\n\nPencet 🩹 Betulkan Otomatis di bawah untuk betulkan tanpa AI.";
    if(outputEl) outputEl.textContent = teks;
    let indo = document.getElementById("indoBox");
    if(indo){ indo.style.display = "block"; indo.textContent = teks; }
    let tombol = document.getElementById("tombolErrorHasil");
    if(tombol) tombol.style.display = "flex";
    tampilLayar('hasil');
    return;
  }
  if(proyekMode==="1"){ if(activeFile.endsWith(".py")) return jalankanPython(); if(activeFile.endsWith(".lua")) return jalankanLua(); if(activeFile.endsWith(".js")) return jalankanJS1File(); if(outputEl) outputEl.textContent="Mode 1 File ("+activeFile+"): tidak bisa ditampilkan sebagai web. Ganti ke file .py / .js / .lua atau pindah ke Mode File Dinamis."; tampilLayar('hasil'); return; }
  if(activeFile.endsWith(".py")) return jalankanPython(); if(activeFile.endsWith(".lua")) return jalankanLua();
  let html=FILES["index.html"]||"<h1>Belum ada index.html</h1>"; let css=Object.keys(FILES).filter(n=>n.endsWith(".css")).map(n=>FILES[n]).join("\n"); let js=Object.keys(FILES).filter(n=>n.endsWith(".js")).map(n=>FILES[n]).join("\n");
  let gabung = html.replace(/<script[^>]*src=["'][^"']+["'][^>]*><\/script>/gi, "");
  if(gabung.includes("</head>")) gabung=gabung.replace("</head>","<style>"+css+"</style></head>"); else gabung="<style>"+css+"</style>"+gabung;
  let jsAman = "<script>\nwindow.onerror=function(m){parent.postMessage({type:'err',msg:String(m)},'*')};\n" + js + "\n</script>";
  if(gabung.includes("</body>")) gabung=gabung.replace("</body>", jsAman + "</body>"); else gabung += jsAman;
  if(previewEl) previewEl.srcdoc=gabung; if(previewWrap) previewWrap.style.display="block"; if(outputEl) outputEl.textContent="Jalankan Web berhasil. File terisi: "+getFileTerisi().join(", ");
  tampilLayar('preview');
}
window.addEventListener("message", (e)=>{ if(e.data && e.data.type === 'err'){ tampilkanError("Error di Preview: " + e.data.msg + "\nCek file script.js kamu."); } });
function jalankanJS1File(){ try{ let logs=[]; let lamaLog=console.log; console.log=(...a)=>logs.push(a.join(" ")); let hasil=eval(editor.value); console.log=lamaLog; if(outputEl) outputEl.textContent=(logs.join("\n")+"\n"+(hasil!==undefined?"Hasil: "+hasil:"")).trim()||"Jalan, tapi tidak ada print."; tampilLayar('hasil'); }catch(e){ tampilkanError("Error JS: "+e.message); } }
async function jalankanPython(){ saveEditor(); simpanDB(); let code=editor.value||""; if(code.includes("input(")){ tampilkanError("Error: input() tidak bisa di web. Ganti dengan nilai langsung, contoh: nama = \"Budi\""); return; } if(code.includes("import pygame")||code.includes("import turtle")||code.includes("import tkinter")){ tampilkanError("Error: pygame / turtle / tkinter tidak bisa di web. Pakai <canvas> + JavaScript untuk game."); return; } if(!window.loadPyodide){ tampilkanError("Error: Pyodide belum dimuat di index.html. Tambahkan script Pyodide dulu."); return; } if(outputEl) outputEl.textContent="Memuat Python... tunggu sebentar (pertama kali agak lama)..."; tampilLayar('hasil'); try{ if(!pyodideSiap) pyodideSiap=window.loadPyodide(); let py=await pyodideSiap; let out=[]; py.setStdout({batched:(s)=>out.push(s)}); py.setStderr({batched:(s)=>out.push("Error: "+s)}); await py.runPythonAsync(code); if(outputEl) outputEl.textContent=out.join("")||"(Berjalan, tapi tidak ada print)"; }catch(e){ tampilkanError("Error Python: "+e.message); } }
function jalankanLua(){ saveEditor(); simpanDB(); if(!window.fengari){ tampilkanError("Error: Fengari belum dimuat di index.html."); return; } try{ let out=[]; let L=fengari.luaL_newstate(); fengari.luaL_openlibs(L); fengari.lua_pushcfunction(L,(L2)=>{ let n=fengari.lua_gettop(L2); let arr=[]; for(let i=1;i<=n;i++) arr.push(fengari.lua_tojsstring(L2,i)); out.push(arr.join(" ")); return 0; }); fengari.lua_setglobal(L,"print"); let status=fengari.luaL_dostring(L, fengari.to_luastring(editor.value||"")); if(status!==0){ let err=fengari.lua_tojsstring(L,-1); tampilkanError("Error Lua: "+err); return; } if(outputEl) outputEl.textContent=out.join("\n")||"(Berjalan, tapi tidak ada print)"; tampilLayar('hasil'); }catch(e){ tampilkanError("Error Lua: "+e.message); } }
async function panggilBackend(path, body){
  abortCtrl=new AbortController(); let stopRow=document.getElementById("stopRow"); if(stopRow) stopRow.style.display="flex";
  try{ let res=await fetch(getBackend()+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:abortCtrl.signal}); return await res.json(); }catch(e){ if(e.name==="AbortError") return {error:"Dibatalkan"}; return {error:"Backend tidak bisa dihubungi. Cek Render sudah hidup?"}; }finally{ if(stopRow) stopRow.style.display="none"; }
}
function stopAI(){ if(abortCtrl) abortCtrl.abort(); }
function stopGemini(){ stopAI(); }
async function chatAI(){
  let p=chatInput?.value.trim(); if(!p){ alert("Tulis dulu mau buat apa"); return; }
  if(!tambahJatah()) return; saveEditor(); simpanDB();
  if(outputEl) outputEl.textContent="Koding Kamu sedang membuat... tunggu...";
  tampilLayar('hasil');
  let data=await panggilBackend("/buat",{permintaan:p, files:FILES, file:activeFile, model:modelPilih, proyek:proyekMode, history:diskusiHistory, gambar:gambarTerpilih});
  if(data.error){ tampilkanError(data.error); return; }
  if(data.files){ FILES={...FILES,...data.files}; Object.keys(FILES).forEach(k=>{ if(!FILES[k] || !FILES[k].trim()) delete FILES[k]; }); if(!Object.keys(FILES).length) FILES={"index.html":"<h1>Halo</h1>"}; activeFile=Object.keys(FILES)[0]; renderTabs(); simpanDB(); }
  if(outputEl) outputEl.textContent=(data.hasil||"Selesai dibuat.") + (data.model ? " | Model: " + data.model : "");
  tampilLayar('hasil');
  tambahRiwayat(p);
}
function betulkan(){ betulkanPerFile(); }
// UPGRADE: betulkan 2 lapis - lokal dulu, baru AI
async function betulkanPerFile(){
  let cek = cekSyntax();
  if(!cek.aman){
    let sebelum = editor.value;
    betulkanOtomatis();
    if(editor.value !== sebelum) return;
  }
  if(!tambahJatah()) return; saveEditor(); simpanDB(); if(outputEl) outputEl.textContent="Memperbaiki "+activeFile+"... (error susah, pakai AI)"; tampilLayar('hasil');
  let data=await panggilBackend("/betulkan",{files:FILES, fileAktif:activeFile, model:modelPilih, proyek:proyekMode, gambar:gambarTerpilih});
  if(data.error){ tampilkanError(data.error); return; }
  if(data.files && data.files[activeFile]){ FILES=data.files; editor.value=FILES[activeFile]; renderTabs(); simpanDB(); }
  if(outputEl) outputEl.textContent=data.hasil||("Selesai! "+activeFile+" dibetulkan");
  tampilLayar('hasil');
}
async function betulkanSemua(){
  if(!tambahJatah()) return; saveEditor(); simpanDB(); if(!confirm("Betulkan semua file? Ini lebih lama.")) return; if(outputEl) outputEl.textContent="Memperbaiki semua file..."; tampilLayar('hasil');
  let data=await panggilBackend("/betulkan",{files:FILES, model:modelPilih, proyek:proyekMode, gambar:gambarTerpilih});
  if(data.files){ FILES=data.files; editor.value=FILES[activeFile]; renderTabs(); simpanDB(); }
  if(outputEl) outputEl.textContent=data.hasil||"Selesai! Semua dibetulkan";
  tampilLayar('hasil');
}
// UPGRADE: jelaskan sekarang fokus ke error kalau ada error
async function jelaskanKode(){
  if(errorTerakhir || !cekSyntax().aman){
    jelaskanError();
    return;
  }
  saveEditor(); if(outputEl) outputEl.textContent="Koding Kamu sedang menjelaskan..."; tampilLayar('hasil'); let indo=document.getElementById("indoBox");
  let data=await panggilBackend("/jelaskan",{files:FILES, code:editor.value, model:modelPilih, gambar:gambarTerpilih});
  let teks=data.hasil||data.error||"Tidak bisa menjelaskan"; if(indo){ indo.style.display="block"; indo.textContent=teks; } if(outputEl) outputEl.textContent="Penjelasan sudah muncul di Tab Hasil di kotak kuning.";
  tampilLayar('hasil');
}
function toggleDiskusi(){ tampilLayar('diskusi'); }
function baruDiskusi(){ diskusiHistory=[]; if(diskusiBox) diskusiBox.innerHTML=""; updateDiskusiInfo(); }
function updateDiskusiInfo(){ if(diskusiInfo) diskusiInfo.textContent=`Mode: ${modelPilih} | Diskusi: ${diskusiHistory.length/2|0}/5 | Hari ini: ${getJatah().hitung} tanya`; }
async function kirimDiskusi(){
  let inp=document.getElementById("diskusiInput"); let teks=inp?.value.trim(); if(!teks) return; saveEditor(); simpanDB(); tambahBubble(teks,"me"); inp.value=""; diskusiHistory.push({role:"user",text:teks}); tambahBubble("Mengetik...","ai");
  let data=await panggilBackend("/buat",{modeDiskusi:true, history:diskusiHistory, files:FILES, model:modelPilih, gambar:gambarTerpilih});
  let box=document.querySelector(".bubble.ai:last-child"); if(box) box.remove(); let jawab=data.hasil||data.error||"Tidak ada jawaban"; tambahBubble(jawab,"ai"); diskusiHistory.push({role:"model",text:jawab}); if(diskusiHistory.length>10) diskusiHistory=diskusiHistory.slice(-10); updateDiskusiInfo();
}
function tambahBubble(teks,siapa){ if(!diskusiBox) return; let d=document.createElement("div"); d.className="bubble "+siapa; d.textContent=teks; diskusiBox.appendChild(d); diskusiBox.scrollTop=diskusiBox.scrollHeight; }
function pakaiTemplate5(jenis){
  if(!confirm("Ganti semua file di proyek ini dengan template "+jenis+"?")) return;
  if(jenis==="ular"){ FILES={ "index.html":"<!DOCTYPE html><html><head><meta charset='utf-8'><link rel='stylesheet' href='style.css'></head><body><h2>Game Ular</h2><canvas id='c' width='300' height='300'></canvas><p id='skor'>Skor: 0</p><button id='btnMulai'>Mulai</button></body></html>", "style.css":"body{font-family:sans-serif;text-align:center}canvas{border:2px solid #333;background:#fff}", "script.js":"let c=document.getElementById('c');let x=c.getContext('2d');let ular=[{x:5,y:5}];let arah={x:1,y:0};let makan={x:8,y:8};let skor=0;let jalan=false;document.getElementById('btnMulai').onclick=function(){if(jalan)return;jalan=true;setInterval(gambar,150)};function gambar(){let kepala={x:ular[0].x+arah.x,y:ular[0].y+arah.y};ular.unshift(kepala);if(kepala.x===makan.x&&kepala.y===makan.y){skor++;document.getElementById('skor').textContent='Skor: '+skor;makan={x:Math.floor(Math.random()*15),y:Math.floor(Math.random()*15)}}else ular.pop();x.clearRect(0,0,300,300);x.fillStyle='red';x.fillRect(makan.x*20,makan.y*20,20,20);x.fillStyle='green';ular.forEach(p=>x.fillRect(p.x*20,p.y*20,20,20))}document.addEventListener('keydown',e=>{if(e.key==='ArrowUp')arah={x:0,y:-1};if(e.key==='ArrowDown')arah={x:0,y:1};if(e.key==='ArrowLeft')arah={x:-1,y:0};if(e.key==='ArrowRight')arah={x:1,y:0}})", "data.json":'{"nama":"Game Ular"}', "README.md":"# Game Ular\nTekan Mulai, pakai panah keyboard." }; }
  if(jenis==="tugas"){ FILES={ "index.html":"<!DOCTYPE html><html><head><link rel='stylesheet' href='style.css'></head><body><h2>Daftar Tugas</h2><input id='t' placeholder='Tugas baru'><button id='btnTambah'>Tambah</button><ul id='list'></ul></body></html>", "style.css":"body{font-family:sans-serif;padding:20px}li{margin:6px 0}", "script.js":"document.getElementById('btnTambah').onclick=function(){let v=document.getElementById('t').value;if(!v)return;let li=document.createElement('li');li.textContent=v;li.onclick=function(){li.remove()};document.getElementById('list').appendChild(li);document.getElementById('t').value=''}", "data.json":'{"tugas":[]}', "README.md":"# Daftar Tugas\nKlik tugas untuk hapus." }; }
  if(jenis==="kalkulator"){ FILES={ "index.html":"<!DOCTYPE html><html><head><link rel='stylesheet' href='style.css'></head><body><h2>Kalkulator</h2><input id='a' type='number' placeholder='Angka 1'><input id='b' type='number' placeholder='Angka 2'><br><button id='btnTambah'>+</button><button id='btnKurang'>-</button><button id='btnKali'>x</button><button id='btnBagi'>:</button><p id='hasil'>Hasil: -</p></body></html>", "style.css":"body{font-family:sans-serif;text-align:center;padding:20px}input{padding:10px;margin:4px}button{padding:10px 16px;margin:4px}", "script.js":"function hitung(op){let a=Number(document.getElementById('a').value);let b=Number(document.getElementById('b').value);let h=0;if(op==='+')h=a+b;if(op==='-')h=a-b;if(op==='*')h=a*b;if(op==='/')h=a/b;document.getElementById('hasil').textContent='Hasil: '+h}document.getElementById('btnTambah').onclick=function(){hitung('+')};document.getElementById('btnKurang').onclick=function(){hitung('-')};document.getElementById('btnKali').onclick=function(){hitung('*')};document.getElementById('btnBagi').onclick=function(){hitung('/')};", "data.json":'{}', "README.md":"# Kalkulator" }; }
  activeFile="index.html"; renderTabs(); simpanDB(); jalankan();
}
function pilihModel(btn,mode){
  modelPilih=mode;
  document.querySelectorAll("#pilihanModel button").forEach(b=>b.classList.remove("aktif"));
  if(btn) btn.classList.add("aktif");
  let ket = {
    cepat: "GPT-OSS 120B • Groq • Cepat",
    bikin: "Particle-1 • OpenRouter • Bikin Kode",
    pintar: "Nemotron Ultra 550B • OpenRouter • Pintar",
    gambar: "Super VL • OpenRouter • Baca Gambar"
  };
  let elKet = document.getElementById("keteranganModel");
  if(elKet && ket[mode]) elKet.textContent = ket[mode];
  updateDiskusiInfo();
}
function gantiProyek(mode){ proyekMode=mode; document.getElementById("btn1File")?.classList.toggle("aktif",mode==="1"); document.getElementById("btn5File")?.classList.toggle("aktif",mode==="5"); let t1=document.getElementById("tabs1"); let ft=document.getElementById("fileTabs"); if(t1) t1.style.display=mode==="1"?"flex":"none"; if(ft) ft.style.display=mode==="1"?"none":"flex"; let ip=document.getElementById("infoProyek"); if(ip) ip.textContent="Proyek: "+(mode==="1"?"1 File":"File Dinamis"); }
let ukuranFont=14; function ubahUkuran(d){ ukuranFont=Math.max(10,Math.min(22,ukuranFont+d)); if(editor) editor.style.fontSize=ukuranFont+"px"; }
function layarPenuh(){ if(document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.(); }
function installPWA(){ alert("Di Chrome: titik 3 > Tambahkan ke Layar Utama / Install App"); }
function salinKode(){ saveEditor(); simpanDB(); navigator.clipboard.writeText(editor.value).then(()=>alert("Disalin: "+activeFile)); }
function salinLink(){ let i=document.getElementById("linkHasil"); if(i){ i.select(); navigator.clipboard.writeText(i.value); alert("Link disalin"); } }
async function bagikan(){ saveEditor(); simpanDB(); let data=await panggilBackend("/simpan",{code:editor.value, files:FILES, proyek:proyekMode}); if(data.id){ let link=location.origin+location.pathname+"?lihat="+data.id; let box=document.getElementById("linkBox"); if(box) box.style.display="block"; let inp=document.getElementById("linkHasil"); if(inp) inp.value=link; tampilLayar('hasil'); } else alert("Gagal bagikan"); }
function download(){ saveEditor(); simpanDB(); let blob=new Blob([editor.value],{type:"text/plain"}); let a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=activeFile; a.click(); }
function bersihkan(){ simpanUndo(); if(!confirm("Hapus isi file "+activeFile+"?")) return; FILES[activeFile]=""; editor.value=""; renderTabs(); simpanDB(); }
function tambahRiwayat(teks){ let list=document.getElementById("riwayatList"); if(!list) return; if(list.textContent.includes("Belum ada")) list.innerHTML=""; let d=document.createElement("div"); d.textContent=teks.slice(0,60); d.onclick=()=>{ if(chatInput) chatInput.value=teks; }; list.prepend(d); }
(function(){ let s=document.getElementById("symbols"); if(!s) return; ["<",">","{","}","(",")","[","]",";","=","\"","'","/","_","-"].forEach(ch=>{ let b=document.createElement("button"); b.textContent=ch; b.onclick=()=>{ simpanUndo(); let pos=editor.selectionStart; editor.value=editor.value.slice(0,pos)+ch+editor.value.slice(pos); editor.focus(); editor.selectionStart=editor.selectionEnd=pos+1; saveEditor(); simpanDB(); }; s.appendChild(b); }); })();
function unduhBackup(){ saveEditor(); simpanProyekAktif(); let data = { tanggal: new Date().toISOString(), proyekAktif: ID_PROYEK_AKTIF, daftarProyek: DAFTAR_PROYEK }; let blob = new Blob([JSON.stringify(data, null, 2)], {type:"application/json"}); let a = document.createElement("a"); a.href = URL.createObjectURL(blob); let t = new Date(); a.download = "backup-semua-proyek-" + t.getFullYear() + "-" + (t.getMonth()+1) + "-" + t.getDate() + ".json"; a.click(); if(outputEl) outputEl.textContent = "Backup " + DAFTAR_PROYEK.length + " proyek diunduh."; tampilLayar('hasil'); }
function pulihkanBackup(file){ if(!file) return; let reader = new FileReader(); reader.onload = function(){ try{ let data = JSON.parse(reader.result); if(data.daftarProyek){ if(!confirm("Ganti semua proyek dengan backup ini? "+data.daftarProyek.length+" proyek")) return; DAFTAR_PROYEK = data.daftarProyek; ID_PROYEK_AKTIF = data.proyekAktif || DAFTAR_PROYEK[0]?.id || ""; let p = DAFTAR_PROYEK.find(x=>x.id===ID_PROYEK_AKTIF) || DAFTAR_PROYEK[0]; if(p){ FILES = p.files; activeFile = p.fileAktif; } } else if(data.files){ if(!confirm("Ganti proyek ini dengan backup lama?")) return; FILES = data.files; activeFile = data.fileAktif && FILES[data.fileAktif] ? data.fileAktif : Object.keys(FILES)[0]; } else throw new Error("bukan backup"); simpanDaftarProyek(); renderTabs(); renderDaftarProyek(); simpanDB(); if(outputEl) outputEl.textContent = "Dipulihkan dari backup " + (data.tanggal||""); tampilLayar('hasil'); }catch(e){ alert("File backup rusak"); } }; reader.readAsText(file); }
async function simpanBackupVersi(){ try{ saveEditor(); simpanProyekAktif(); let db = await bukaDB(); let lama = await new Promise((res)=>{ let tx = db.transaction("files","readonly"); let req = tx.objectStore("files").get("backup_versi"); req.onsuccess = ()=>res(req.result || []); req.onerror = ()=>res([]); }); lama.push({ tanggal: new Date().toISOString(), fileAktif: activeFile, files: JSON.parse(JSON.stringify(FILES)) }); if(lama.length > 5) lama = lama.slice(-5); let tx2 = db.transaction("files","readwrite"); tx2.objectStore("files").put(lama, "backup_versi"); if(outputEl) outputEl.textContent = "Backup otomatis tersimpan (" + lama.length + "/5 versi) - " + new Date().toLocaleTimeString(); }catch(e){} }
async function pulihkanVersiTerakhir(){ try{ let db = await bukaDB(); let versi = await new Promise((res)=>{ let tx = db.transaction("files","readonly"); let req = tx.objectStore("files").get("backup_versi"); req.onsuccess = ()=>res(req.result || []); req.onerror = ()=>res([]); }); if(!versi.length){ alert("Belum ada backup versi"); return; } let terakhir = versi[versi.length-1]; if(!confirm("Pulihkan ke versi " + new Date(terakhir.tanggal).toLocaleString() + "?")) return; FILES = terakhir.files; activeFile = terakhir.fileAktif && FILES[terakhir.fileAktif] ? terakhir.fileAktif : Object.keys(FILES)[0]; renderTabs(); simpanDB(); }catch(e){ alert("Gagal pulihkan versi"); } }
let isiTerakhirBackup = JSON.stringify(FILES); setInterval(()=>{ let isiSekarang = JSON.stringify(FILES); if(isiSekarang !== isiTerakhirBackup){ isiTerakhirBackup = isiSekarang; simpanBackupVersi(); } }, 5 * 60 * 1000); setInterval(()=>{ simpanProyekAktif(); }, 5000);
(async()=>{ let id=new URLSearchParams(location.search).get("lihat"); if(id){ try{ let r=await fetch(getBackend()+"/lihat/"+id); let d=await r.json(); if(d.files){ buatProyekBaru("Dari Link " + id); FILES = d.files; activeFile = Object.keys(FILES)[0]; renderTabs(); simpanDB(); } else if(d.code){ editor.value=d.code; FILES[activeFile]=d.code; renderTabs(); simpanDB(); } else { let lama=await muatDB(); if(lama){ FILES=lama; let fa=await muatFileAktifDB(); if(fa && FILES[fa]) activeFile=fa; } renderTabs(); } }catch(e){ renderTabs(); } } else { if(DAFTAR_PROYEK.length){ let p = DAFTAR_PROYEK.find(x=>x.id===ID_PROYEK_AKTIF) || DAFTAR_PROYEK[0]; ID_PROYEK_AKTIF = p.id; FILES = p.files; activeFile = p.fileAktif && p.files[p.fileAktif] ? p.fileAktif : Object.keys(FILES)[0]; } else { let lama = await muatDB(); if(lama && Object.keys(lama).length){ FILES = lama; let fa = await muatFileAktifDB(); if(fa && FILES[fa]) activeFile = fa; } let idBaru = "p_" + Date.now(); DAFTAR_PROYEK.push({id:idBaru, nama:"Proyek Pertama", tanggal:new Date().toISOString(), files: JSON.parse(JSON.stringify(FILES)), fileAktif: activeFile}); ID_PROYEK_AKTIF = idBaru; simpanDaftarProyek(); } renderTabs(); } renderDaftarProyek(); isiTerakhirBackup = JSON.stringify(FILES); })();
updateDiskusiInfo();
updateTombolUndo();
