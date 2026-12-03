// worker.js - Kerja berat Python di belakang layar, biar layar tidak beku
// Worker tidak bisa pegang document / localStorage, cuma bisa terima pesan & kirim balik

let pyodideSiap = null;
let sedangLoad = false;

async function loadPyodideSekali(){
  if(pyodideSiap) return pyodideSiap;
  if(sedangLoad) return pyodideSiap;
  sedangLoad = true;

  // Kasih tahu app.js: mulai loading
  self.postMessage({ tipe: "status", teks: "Download Python... 10%", persen: 10 });

  // Load Pyodide dari CDN - ini yang berat, makanya di worker
  importScripts("https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js");

  self.postMessage({ tipe: "status", teks: "Siapkan mesin Python... 50%", persen: 50 });

  pyodideSiap = await loadPyodide();

  self.postMessage({ tipe: "status", teks: "Siap! Menjalankan kode... 90%", persen: 90 });
  return pyodideSiap;
}

self.onmessage = async function(e){
  let data = e.data || {};
  if(data.tipe !== "python") return;

  try{
    let py = await loadPyodideSekali();

    let out = [];
    py.setStdout({ batched: (s)=> out.push(s) });
    py.setStderr({ batched: (s)=> out.push("Error: " + s) });

    // Jalankan kode yang dikirim dari app.js
    await py.runPythonAsync(data.kode || "");

    // Kirim balik hasil ke app.js
    self.postMessage({ tipe: "selesai", hasil: out.join("") || "(Berjalan, tapi tidak ada print)" });

  }catch(err){
    self.postMessage({ tipe: "error", pesan: String(err && err.message ? err.message : err) });
  }
};
