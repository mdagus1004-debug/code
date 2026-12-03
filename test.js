function jalankanTes() {
  let hasil = [];

  try {
    let rapi = typeof rapikanKode === "function" ? "ADA" : "TIDAK ADA";
    hasil.push("rapikanKode: " + rapi);
  } catch(e) {
    hasil.push("rapikanKode ERROR: " + e.message);
  }

  try {
    let cek = typeof cekSyntax === "function" ? "ADA" : "TIDAK ADA";
    hasil.push("cekSyntax: " + cek);
  } catch(e) {
    hasil.push("cekSyntax ERROR: " + e.message);
  }

  hasil.push("App.files: " + (window.App && window.App.files ? "ADA" : "TIDAK ADA"));
  hasil.push("App.activeFile: " + (window.App ? window.App.activeFile : "TIDAK ADA"));

  console.log(hasil.join("\n"));
  alert(hasil.join("\n"));
}
