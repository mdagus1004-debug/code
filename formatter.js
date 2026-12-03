function rapikanKode(){
  let editor = document.getElementById("codeBos");
  if(!editor) return;
  if(typeof simpanUndo === "function") simpanUndo();
  let kode = editor.value || "";
  let namaFile = App.activeFile || "";
  let baris = kode.split("\n");
  let hasil = [];
  let indent = 0;
  let barisAsal = [...baris];
  if(namaFile.endsWith(".html")){
    hasil = baris.map(b => b.replace(/\s+$/g, ""));
    editor.value = hasil.join("\n").trim() + "\n";
    if(typeof saveEditor === "function") saveEditor();
    if(typeof renderTabs === "function") renderTabs();
    if(typeof simpanDB === "function") simpanDB();
    if(typeof cekSyntaxOtomatis === "function") cekSyntaxOtomatis();
    let outputEl = document.getElementById("output");
    if(outputEl) outputEl.textContent = "✅ HTML sudah dirapikan (spasi ujung dibersihkan, tag tidak diutak-atik).";
    if(typeof tampilLayar === "function") tampilLayar('hasil');
    return;
  }

  // BARU - Lindungi teks dulu, biar isi "..." tidak ikut dirapikan
  // Sama rem-nya seperti di error.js
  function lindungiSatuBaris(b){
    let strings = [];
    let aman = b.replace(/(["'])(?:\\.|(?!\1).)*\1/g, function(m){
      strings.push(m);
      return "___STR" + (strings.length-1) + "___";
    });
    return { aman: aman, strings: strings };
  }
  function kembalikanSatuBaris(aman, strings){
    return aman.replace(/___STR(\d+)___/g, function(m, n){ return strings[Number(n)] || m; });
  }

  for(let i=0;i<baris.length;i++){
    let bAsli = baris[i];
    let b = bAsli.trim();
    if(!b){ hasil.push(""); continue; }

    // BARU - Python: else / elif / except / finally harus turun 1 indent dulu
    if(namaFile.endsWith(".py")){
      if(/^(else|elif|except|finally)\b/.test(b)){
        indent = Math.max(0, indent - 1);
      }
    } else {
      if(b.startsWith("}") || b.startsWith(")") || b.startsWith("]")){
        indent = Math.max(0, indent - 1);
      }
    }

    let rapi = "";
    if(namaFile.endsWith(".py")){
      let l = lindungiSatuBaris(b);
      let aman = l.aman.replace(/\s*=\s*/g, " = ").replace(/,\s*/g, ", ").replace(/:\s*$/g, ":").replace(/\s+/g, " ");
      // Jangan ubah ==, !=, >=, <= jadi = terpisah
      aman = aman.replace(/= =/g, "==").replace(/! =/g, "!=").replace(/> =/g, ">=").replace(/< =/g, "<=").replace(/\+ =/g, "+=").replace(/- =/g, "-=");
      aman = kembalikanSatuBaris(aman, l.strings);
      rapi = "  ".repeat(indent) + aman;
    } else {
      let l = lindungiSatuBaris(b);
      let aman = l.aman;
      aman = aman.replace(/\s*=\s*/g, " = ").replace(/\s*\+\s*/g, " + ").replace(/\+\s+\+/g, "++").replace(/if\s*\(/g, "if (").replace(/for\s*\(/g, "for (").replace(/while\s*\(/g, "while (").replace(/,\s*/g, ", ").replace(/;\s*/g, "; ").replace(/\s+;/g, ";").replace(/\(\s+/g, "(").replace(/\s+\)/g, ")").replace(/\s*{\s*/g, " { ").replace(/\s+/g, " ").trimEnd();
      aman = kembalikanSatuBaris(aman, l.strings);
      aman = aman.replace(/= >/g, "=>").replace(/- >/g, "->");
      rapi = "  ".repeat(indent) + aman;
    }
    hasil.push(rapi);

    if(namaFile.endsWith(".py")){
      if(b.endsWith(":")) indent++;
      // Kalau baris ini bukan : tapi indent masih naik dari sebelumnya, biarkan - cekSyntax yang urus
    } else {
      if(b.endsWith("{")) indent++;
    }
  }
  editor.value = hasil.join("\n").trim() + "\n";
  if(typeof saveEditor === "function") saveEditor();
  if(typeof renderTabs === "function") renderTabs();
  if(typeof simpanDB === "function") simpanDB();
  if(typeof cekSyntaxOtomatis === "function") cekSyntaxOtomatis();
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
