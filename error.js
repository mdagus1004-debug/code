// === ERROR.JS - CUMA URUS ERROR, TIDAK URUS YANG LAIN ===
let errorTerakhir = null;
const TYPO = { "funtion":"function","fuction":"function","funciton":"function","consol":"console","consoel":"console","documen":"document","documnet":"document","getElementByid":"getElementById","alret":"alert","aleart":"alert","retrun":"return","retun":"return","pritn":"print","prnt":"print","improt":"import","fromm":"from","ture":"true","flase":"false","nul":"null","undfined":"undefined","lenght":"length","lenth":"length","innerHTLM":"innerHTML","innerHtml":"innerHTML" };

// === BARU: BANTU CARI KATA YANG BERDIRI SENDIRI ===
// Supaya "document" yang sudah benar tidak dianggap "documen" yang salah
function escapeRegex(s){ return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
function regexKata(kata){ return new RegExp("\\b" + escapeRegex(kata) + "\\b", "g"); }

function cariTypo(kode){
  for(let salah in TYPO){
    let re = regexKata(salah);
    let m = re.exec(kode);
    if(m){
      let idx = m.index;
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
  let editor = document.getElementById("codeBos");
  if(!editor) return { aman:true };
  let kode = editor.value || "";
  let barisArr = kode.split("\n");
  if(window.activeFile && window.activeFile.endsWith(".js")){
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
  if(window.activeFile && window.activeFile.endsWith(".html")){
    let typo = cariTypo(kode);
    if(typo) return { aman:false, baris:typo.baris, kolom:typo.kolom, kataSalah:typo.kataSalah, kataBetul:typo.kataBetul, pesan:"Kamu tulis "+typo.kataSalah+", yang betul "+typo.kataBetul, contohSalah:typo.kataSalah, contohBetul:typo.kataBetul };
    let buka = (kode.match(/<div/g)||[]).length, tutup = (kode.match(/<\/div>/g)||[]).length;
    if(buka > tutup) return { aman:false, baris:barisArr.length, kolom:1, kataSalah:"</div>", kataBetul:"</div>", pesan:"Kurang "+(buka-tutup)+" penutup </div>. Setiap <div> harus ada </div>.", contohSalah:"<div> tanpa </div>", contohBetul:"<div> ... </div>" };
    if(buka < tutup) return { aman:false, baris:barisArr.length, kolom:1, kataSalah:"</div>", kataBetul:"", pesan:"Kelebihan penutup </div>.", contohSalah:"</div> berlebih", contohBetul:"hapus </div> yang berlebih" };
  }
  if(window.activeFile && window.activeFile.endsWith(".css")){
    let kurang = hitungKurung(kode,"{","}");
    if(kurang > 0) return { aman:false, baris:barisArr.length, kolom:1, kataSalah:"}", kataBetul:"}", pesan:"Kurang "+kurang+" tanda tutup } di CSS.", contohSalah:"body{ ... tanpa }", contohBetul:"body{ ... }" };
    if(kurang < 0) return { aman:false, baris:barisArr.length, kolom:1, kataSalah:"}", kataBetul:"", pesan:"Kelebihan tanda tutup } di CSS.", contohSalah:"} berlebih", contohBetul:"hapus } yang berlebih" };
  }
  if(window.activeFile && window.activeFile.endsWith(".py")){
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
  if(window.activeFile && window.activeFile.endsWith(".json")){
    try{ JSON.parse(kode); }catch(e){
      return { aman:false, baris:1, kolom:1, kataSalah:"JSON", kataBetul:"", pesan:"JSON tidak valid. Cek koma dan tanda petik. Pesan asli: "+e.message, contohSalah:"{ nama: Budi }", contohBetul:'{ "nama": "Budi" }' };
    }
  }
  return { aman:true };
}
function tampilkanStatusSyntax(hasil){
  let el = document.getElementById("statusSyntax");
  let tombol = document.getElementById("tombolErrorHasil");
  let editor = document.getElementById("codeBos");
  if(!el) return;
  if(hasil.aman){
    el.className = "ok"; el.id = "statusSyntax";
    el.textContent = "✅ Aman — belum ada error di " + (window.activeFile||"");
    if(editor) editor.classList.remove("error");
    if(tombol) tombol.style.display = "none";
    errorTerakhir = null;
  } else {
    el.className = "err"; el.id = "statusSyntax";
    el.textContent = "❌ Baris " + hasil.baris + " salah — kata: " + hasil.kataSalah;
    if(editor) editor.classList.add("error");
    if(tombol) tombol.style.display = "flex";
    errorTerakhir = { ...hasil, file: window.activeFile };
  }
}
function cekSyntaxOtomatis(){
  let hasil = cekSyntax();
  tampilkanStatusSyntax(hasil);
  return hasil;
}
function cekSyntaxManual(){
  let hasil = cekSyntaxOtomatis();
  let outputEl = document.getElementById("output");
  if(hasil.aman){
    if(outputEl) outputEl.textContent = "✅ Aman! Tidak ada error di " + window.activeFile + ". Silakan JALANKAN.";
    tampilLayar('hasil');
  } else {
    let teks = "❌ Salah di " + window.activeFile + ", Baris " + hasil.baris + ", Kolom " + hasil.kolom + "\n\nKata yang salah: " + hasil.kataSalah + (hasil.kataBetul ? "\nYang betul: " + hasil.kataBetul : "") + "\n\nArtinya: " + hasil.pesan + "\n\nContoh salah: " + hasil.contohSalah + "\nContoh betul: " + hasil.contohBetul;
    if(outputEl) outputEl.textContent = teks;
    let indo = document.getElementById("indoBox");
    if(indo){ indo.style.display = "block"; indo.textContent = teks; }
    tampilLayar('hasil');
  }
}
function betulkanOtomatis(){
  let editor = document.getElementById("codeBos");
  let outputEl = document.getElementById("output");
  if(!editor) return;
  if(typeof simpanUndo === "function") simpanUndo();
  let kode = editor.value || "";
  let diubah = [];

  // A: CUMA GANTI KATA YANG BERDIRI SENDIRI (pakai \b)
  // Jadi "document" tidak akan jadi "documentt" lagi
  for(let salah in TYPO){
    let re = regexKata(salah);
    if(re.test(kode)){
      kode = kode.replace(regexKata(salah), TYPO[salah]);
      diubah.push(salah + " → " + TYPO[salah]);
    }
  }
  if(window.activeFile && window.activeFile.endsWith(".py")){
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
  if(window.activeFile && window.activeFile.endsWith(".html")){
    let buka = (kode.match(/<div/g)||[]).length, tutup = (kode.match(/<\/div>/g)||[]).length;
    if(buka > tutup){ kode += "\n" + "</div>".repeat(buka-tutup); diubah.push("tambah " + (buka-tutup) + " penutup </div>"); }
  }

  // B: JUJUR - KALAU TIDAK ADA YANG DIGANTI, JANGAN BILANG BERHASIL
  if(!diubah.length){
    if(outputEl) outputEl.textContent = "Tidak ada yang perlu dibetulkan di " + window.activeFile + ". Kodenya sudah benar, silakan JALANKAN.";
    let indo = document.getElementById("indoBox");
    if(indo){ indo.style.display = "block"; indo.textContent = "Tidak ada yang perlu dibetulkan. Sudah benar."; }
    tampilLayar('hasil');
    return;
  }

  editor.value = kode;
  if(typeof saveEditor === "function") saveEditor();
  if(typeof renderTabs === "function") renderTabs();
  if(typeof simpanDB === "function") simpanDB();

  // Cek lagi habis dibetulkan, biar tidak bohong
  let hasilBaru = cekSyntaxOtomatis();
  if(hasilBaru.aman){
    if(outputEl) outputEl.textContent = "✅ Berhasil dibetulkan beneran (tanpa AI, tanpa makan jatah):\n" + diubah.join("\n") + "\n\nSilakan JALANKAN lagi.";
  } else {
    if(outputEl) outputEl.textContent = "Sudah dibetulkan ini:\n" + diubah.join("\n") + "\n\nTapi masih ada error lain di Baris " + hasilBaru.baris + ": " + hasilBaru.pesan + "\nIni bukan typo gampang, coba Perbaiki File Ini di menu Lainnya.";
  }
  let indo2 = document.getElementById("indoBox");
  if(indo2){ indo2.style.display = "none"; indo2.textContent = ""; }
  tampilLayar('hasil');
}
function jelaskanError(){
  let outputEl = document.getElementById("output");
  if(!errorTerakhir){
    let hasil = cekSyntax();
    if(hasil.aman){
      if(outputEl) outputEl.textContent = "Tidak ada error di " + window.activeFile + ". Tidak ada yang perlu dijelaskan.";
      tampilLayar('hasil');
      return;
    }
    errorTerakhir = { ...hasil, file: window.activeFile };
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
    errorTerakhir = { ...hasil, file: window.activeFile };
  }
  let e = errorTerakhir;
  let pertanyaan = "Kenapa di " + e.file + ", Baris " + e.baris + ", kata " + e.kataSalah + " ini error? " + e.pesan + " Tolong jelaskan dengan contoh yang betul.";
  tampilLayar('diskusi');
  let inp = document.getElementById("diskusiInput");
  if(inp){ inp.value = pertanyaan; inp.focus(); }
}
