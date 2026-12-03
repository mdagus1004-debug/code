let pyodideSiap = null;
self.onmessage = async function(e){
  let data = e.data || {};
  if(data.tipe !== "python") return;
  try{
    if(!pyodideSiap){
      self.postMessage({tipe:"status", teks:"Download Python... 10%", persen:10});
      importScripts("https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js");
      self.postMessage({tipe:"status", teks:"Siapkan mesin Python... 50%", persen:50});
      pyodideSiap = await loadPyodide();
      self.postMessage({tipe:"status", teks:"Siap! Menjalankan kode... 90%", persen:90});
    }
    let py = pyodideSiap;
    let out = [];
    py.setStdout({batched:(s)=>out.push(s)});
    py.setStderr({batched:(s)=>out.push("Error: "+s)});
    await py.runPythonAsync(data.kode || "");
    self.postMessage({tipe:"selesai", hasil: out.join("") || "(Berjalan, tapi tidak ada print)"});
  }catch(err){
    self.postMessage({tipe:"error", pesan: String(err && err.message ? err.message : err)});
  }
};
