// === FORMATTER MINI - BUAT KODE KAMU LANGSUNG RAPI ===
function rapikanKode(){
  let editor = document.getElementById("codeBos");
  if(!editor) return;
  if(typeof simpanUndo === "function") simpanUndo();
  let kode = editor.value || "";
  let namaFile = window.activeFile || "";
  let baris = kode.split("\n");
  let hasil = [];
  let indent = 0;
  let barisAsal = [...baris];

  for(let i=0;i<baris.length;i++){
    let b = baris[i].trim();
    if(!b){ hasil.push(""); continue; }

    // Kalau baris diawali penutup, kurangi indent dulu
    if(b.startsWith("}") || b.startsWith(")") || b.startsWith("]")){
      indent = Math.max(0, indent - 1);
    }

    let rapi = "  ".repeat(indent) + b;

    // === KHUSUS PYTHON ===
    if(namaFile.endsWith(".py")){
      rapi = "  ".repeat(indent) + b.replace(/\s*=\s*/g, " = ").replace(/,\s*/g, ", ").replace(/:\s*$/g, ":").replace(/\s+/g, " ");
    } else {
      // === KHUSUS JS / HTML / DLL ===
      rapi = rapi.replace(/\s*=\s*/g, " = ").replace(/\s*\+\s*/g, " + ").replace(/\+\s+\+/g, "++").replace(/\s*>\s*/g, " > ").replace(/\s*<\s*/g, " < ").replace(/if\s*\(/g, "if (").replace(/for\s*\(/g, "for (").replace(/while\s*\(/g, "while (").replace(/,\s*/g, ", ").replace(/;\s*/g, "; ").replace(/\s+;/g, ";").replace(/\(\s+/g, "(").replace(/\s+\)/g, ")").replace(/\s*{\s*/g, " { ").replace(/\s+/g, " ").trimEnd();
    }

    hasil.push(rapi);

    // Tambah indent kalau baris ini buka blok baru
    if(namaFile.endsWith(".py")){
      if(b.endsWith(":")) indent++;
    } else {
      if(b.endsWith("{")) indent++;
    }
  }

  editor.value = hasil.join("\n").trim() + "\n";
  if(typeof saveEditor === "function") saveEditor();
  if(typeof renderTabs === "function") renderTabs();
  if(typeof simpanDB === "function") simpanDB();
  if(typeof cekSyntaxOtomatis === "function") cekSyntaxOtomatis();

  // === HITUNG SKOR - CARA B UNTUK FORMATTER ===
  // B = Dari baris kotor yang ditemukan, berapa yang berhasil dirapikan
  let totalBaris = 0;
  let barisKotorDitemukan = 0;
  let barisBerhasil = 0;
  for(let i=0;i<barisAsal.length;i++){
    let asal = barisAsal[i] || "";
    let baru = hasil[i] || "";
    if(!asal.trim()) continue;
    totalBaris++;
    if(asal !== baru){
      barisKotorDitemukan++;
      barisBerhasil++;
    }
  }
  let skorRapi = 100;
  if(barisKotorDitemukan > 0){
    skorRapi = Math.round((barisBerhasil / barisKotorDitemukan) * 100);
  }

  let outputEl = document.getElementById("output");
  if(outputEl) outputEl.textContent = "✅ Kode sudah dirapikan.\n\n--- SKOR B ---\n" +
    "Total baris: " + totalBaris + "\n" +
    "Baris kotor yang ditemukan: " + barisKotorDitemukan + "\n" +
    "Baris yang berhasil dirapikan: " + barisBerhasil + "\n" +
    "Skor Keberhasilan: " + skorRapi + "%";
  if(typeof tampilLayar === "function") tampilLayar('hasil');
}
