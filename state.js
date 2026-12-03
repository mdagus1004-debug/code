// ================= state.js =================
// File ini yang bikin App pertama kali
// Harus jalan paling pertama, sebelum proyek.js dan app.js

window.App = {
  files: {
    "index.html": "<h1>Halo</h1>\n<p>Pilih template di atas, lalu Jalankan</p>",
    "style.css": "body{font-family:sans-serif;padding:20px;}",
    "script.js": "console.log('jalan');",
    "data.json": "{}",
    "README.md": "# Proyek Saya"
  },
  activeFile: "index.html",
  proyekMode: "5",
  proyek: [],
  idProyekAktif: null
};
