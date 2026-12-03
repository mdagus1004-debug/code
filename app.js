let MODE_PROYEK='5';
let FILE='index.html';
let modelTerpilih="hemat";
let controllerGemini=null, sedangTanya=false, sedangJalanPython=false;

function pilihModel(tombol,k){document.querySelectorAll('#pilihanModel button').forEach(b=>b.classList.remove('aktif'));tombol.classList.add('aktif');modelTerpilih=k;updateDiskusiInfo();}
function getHariIni(){return new Date().toISOString().slice(0,10);}
function ambilJatah(){let d=JSON.parse(localStorage.getItem('codingBos_jatah')||'{"tanggal":"","jumlah":0}'); if(d.tanggal!==getHariIni()) d={tanggal:getHariIni(),jumlah:0}; return d;}
function tampilkanJatah(){let d=ambilJatah(); let el=document.getElementById('jatahBox'); if(el) el.innerText="Hari ini sudah tanya: "+d.jumlah+" kali"; updateDiskusiInfo();}
function tambahJatah(){let d=ambilJatah(); d.jumlah++; localStorage.setItem('codingBos_jatah',JSON.stringify(d)); tampilkanJatah();}
function stopGemini(){if(controllerGemini) controllerGemini.abort(); sedangTanya=false; document.getElementById('stopRow').style.display='none'; document.getElementById('output').innerText="Dibatalkan.";}
function mulaiTanya(){sedangTanya=true; controllerGemini=new AbortController(); document.getElementById('stopRow').style.display='flex'; return controllerGemini.signal;}
function selesaiTanya(){sedangTanya=false; controllerGemini=null; document.getElementById('stopRow').style.display='none';}
function ambilDiskusi(){try{return JSON.parse(localStorage.getItem('codingBos_diskusi')||'[]')}catch(e){return []}}
function simpanDiskusi(a){localStorage.setItem('codingBos_diskusi',JSON.stringify(a.slice(-5)));}
function toggleDiskusi(){let w=document.getElementById('diskusiWrap'); let p=document.getElementById('diskusiPanah'); let b=w.style.display==='none'; w.style.display=b?'block':'none'; p.innerText=b?'▲ Tutup':'▼ Buka';}
function updateDiskusiInfo(){let d=ambilDiskusi(); let j=ambilJatah(); let el=document.getElementById('diskusiInfo'); if(el) el.innerText="Mode: "+modelTerpilih+" | Diskusi: "+d.length+"/5 | Hari ini: "+j.jumlah+" tanya";}
function renderDiskusi(){let d=ambilDiskusi(); let box=document.getElementById('diskusiBox'); if(!d.length) box.innerHTML='<div style="color:#9CA3AF;font-size:12px;text-align:center">Belum ada diskusi.</div>'; else box.innerHTML=d.map(x=>'<div class="bubble '+(x.role==='me'?'me':'ai')+'">'+x.teks.replace(/</g,"&lt;")+'</div>').join(''); box.scrollTop=box.scrollHeight; updateDiskusiInfo();}
function baruDiskusi(){if(!confirm('Hapus semua diskusi? Code tidak ikut terhapus.')) return; localStorage.removeItem('codingBos_diskusi'); renderDiskusi();}

async function kirimDiskusi(){
  let inp=document.getElementById('diskusiInput'); let q=inp.value.trim(); if(!q) return;
  if(sedangTanya){document.getElementById('output').innerText="Masih menunggu jawaban. Tekan Stop dulu.";return;}
  let d=ambilDiskusi(); d.push({role:'me',teks:q}); simpanDiskusi(d); renderDiskusi(); inp.value='';
  let out=document.getElementById('output'); out.innerText="Diskusi dikirim..."; let signal=mulaiTanya();
  try{
    let history=ambilDiskusi().map(x=>({role:x.role==='me'?'user':'model',text:x.teks}));
    let res=await fetch(getRenderUrl()+"/buat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({permintaan:q,file:FILE,model:modelTerpilih,history:history,code:getSemuaFileText(),modeDiskusi:true,files:FILES}),signal});
    let data=await res.json(); selesaiTanya(); tambahJatah();
    let jawaban=data.hasil||("Error: "+(data.error||"Tidak diketahui"));
    let dd=ambilDiskusi(); dd.push({role:'ai',teks:jawaban.slice(0,2000)}); simpanDiskusi(dd); renderDiskusi();
    out.innerText="Diskusi: "+jawaban.slice(0,2000);
  }catch(e){selesaiTanya(); out.innerText="Tidak bisa tersambung ke Render.";}
}

// === 5 FILE ===
let FILES={
'index.html':`<!DOCTYPE html>\n<html>\n<head>\n<link rel="stylesheet" href="style.css">\n</head>\n<body>\n<h1>Game Ular Kamu</h1>\n<canvas id="g" width="300" height="300"></canvas>\n<p>Skor: <span id="skor">0</span></p>\n<p>Tekan panah di keyboard</p>\n<script src="script.js"><\/script>\n</body>\n</html>`,
'style.css':`body{text-align:center;font-family:sans-serif;background:#111827;color:#fff}\ncanvas{background:#000;border:2px solid #3B5BDB}\nh1{color:#fff}`,
'script.js':`let c=document.getElementById('g').getContext('2d');\nlet x=150,y=150,dx=10,dy=0,skor=0;\ndocument.onkeydown=e=>{if(e.key=='ArrowUp'){dx=0;dy=-10}if(e.key=='ArrowDown'){dx=0;dy=10}if(e.key=='ArrowLeft'){dx=-10;dy=0}if(e.key=='ArrowRight'){dx=10;dy=0}};\nsetInterval(()=>{x+=dx;y+=dy;c.fillStyle='#000';c.fillRect(0,0,300,300);c.fillStyle='#3B5BDB';c.fillRect(x,y,10,10);if(x>300)x=0;if(x<0)x=300;if(y>300)y=0;if(y<0)y=300;},100);`,
'data.json':`{\n  "namaGame": "Game Ular Kamu",\n  "skorTertinggi": 0,\n  "pemain": "Kamu"\n}`,
'README.md':`# Game Ular Kamu\n\nCara Main:\n- Tekan tombol panah di keyboard\n- Ular jalan otomatis\n\nFile:\n- index.html = tampilan\n- style.css = warna\n- script.js = logika game\n- data.json = simpan skor\n`
};
let FILES1={js:`console.log("Halo Kamu");`,py:`print("Halo Kamu")`,html:`<h1>Halo Kamu</h1>`};

function getSemuaFileText(){ if(MODE_PROYEK==='5') return Object.keys(FILES).map(k=>`=== ${k} ===\n${FILES[k]}`).join('\n\n'); return FILES1[FILE]||''; }

function gantiProyek(mode){
  MODE_PROYEK=mode; localStorage.setItem('codingBos_proyek',mode);
  document.getElementById('btn1File').classList.toggle('aktif',mode==='1');
  document.getElementById('btn5File').classList.toggle('aktif',mode==='5');
  document.getElementById('tabs5').style.display=mode==='5'?'flex':'none';
  document.getElementById('tabs1').style.display=mode==='1'?'flex':'none';
  document.getElementById('infoProyek').innerText='Proyek: '+mode+' File';
  if(mode==='5') tukarFile('index.html'); else tukarFile('js');
}

function pakaiTemplate5(nama){
  if(nama==='tugas'){
    FILES['index.html']=`<!DOCTYPE html><html><head><link rel="stylesheet" href="style.css"></head><body><h1>Daftar Tugas Kamu</h1><input id="t" placeholder="Tulis tugas..."><button onclick="tambah()">Tambah</button><ul id="list"></ul><script src="script.js"><\/script></body></html>`;
    FILES['style.css']=`body{font-family:sans-serif;padding:20px;background:#F3F4F6}input{padding:10px;width:70%;border-radius:8px;border:1px solid #ccc}button{padding:10px;background:#3B5BDB;color:#fff;border:none;border-radius:8px}li{padding:8px;background:#fff;margin:5px 0;border-radius:8px}`;
    FILES['script.js']=`function tambah(){let v=document.getElementById('t').value;if(!v)return;let li=document.createElement('li');li.innerText=v;li.onclick=()=>li.style.textDecoration='line-through';document.getElementById('list').appendChild(li);document.getElementById('t').value='';}`;
    FILES['data.json']=`{"tugas":["Belajar koding","Buat game"]}`;
    FILES['README.md']=`# Daftar Tugas Kamu\n\nTulis tugas, tekan Tambah, klik tugas kalau sudah selesai.`;
  }
  if(nama==='kalkulator'){
    FILES['index.html']=`<!DOCTYPE html><html><head><link rel="stylesheet" href="style.css"></head><body><h1>Kalkulator Kamu</h1><input id="a" type="number" placeholder="Angka 1"><input id="b" type="number" placeholder="Angka 2"><br><button onclick="hitung('+')">+</button><button onclick="hitung('-')">-</button><button onclick="hitung('*')">x</button><button onclick="hitung('/')">:</button><h2 id="hasil">Hasil: -</h2><script src="script.js"><\/script></body></html>`;
    FILES['style.css']=`body{font-family:sans-serif;text-align:center;padding:20px}input{padding:10px;margin:5px;border-radius:8px;border:1px solid #ccc}button{padding:10px 20px;background:#3B5BDB;color:#fff;border:none;border-radius:8px;margin:3px}h1{color:#3B5BDB}`;
    FILES['script.js']=`function hitung(op){let a=parseFloat(document.getElementById('a').value);let b=parseFloat(document.getElementById('b').value);let h=op=='+'?a+b:op=='-'?a-b:op=='*'?a*b:a/b;document.getElementById('hasil').innerText='Hasil: '+h;}`;
    FILES['data.json']=`{"terakhir":0}`;
    FILES['README.md']=`# Kalkulator Kamu\n\nIsi 2 angka, tekan + - x :`;
  }
  if(nama==='ular'){
    FILES['index.html']=`<!DOCTYPE html><html><head><link rel="stylesheet" href="style.css"></head><body><h1>Game Ular Kamu</h1><canvas id="g" width="300" height="300"></canvas><p>Skor: <span id="skor">0</span></p><script src="script.js"><\/script></body></html>`;
    FILES['style.css']=`body{text-align:center;font-family:sans-serif;background:#111827;color:#fff}canvas{background:#000;border:2px solid #3B5BDB}`;
    FILES['script.js']=`let c=document.getElementById('g').getContext('2d');let x=150,y=150,dx=10,dy=0;document.onkeydown=e=>{if(e.key=='ArrowUp'){dx=0;dy=-10}if(e.key=='ArrowDown'){dx=0;dy=10}if(e.key=='ArrowLeft'){dx=-10;dy=0}if(e.key=='ArrowRight'){dx=10;dy=0}};setInterval(()=>{x+=dx;y+=dy;c.fillStyle='#000';c.fillRect(0,0,300,300);c.fillStyle='#3B5BDB';c.fillRect(x,y,10,10);if(x>300)x=0;if(x<0)x=300;if(y>300)y=0;if(y<0)y=300;},100);`;
    FILES['data.json']=`{"skorTertinggi":0,"pemain":"Kamu"}`;
    FILES['README.md']=`# Game Ular Kamu\n\nTekan panah di keyboard.`;
  }
  tukarFile(FILE); onKetik(); document.getElementById('output').innerText='Template '+nama+' 5 file dimuat. Tekan Jalankan.'; setTimeout(()=>jalankan(),500);
}

const SIMBOL={'index.html':["<h1>","<p>","<div>","<button>","<img>","<br>"],'style.css':["{","}","color:","background:","padding:","margin:",";","px"],'script.js':["let","const","function","if","else","console.log(","{","}","(",")",";"],'data.json':["{","}","[","]","\"",":",","],'README.md':["# ","## ","**","*","- "],'js':["let","const","function","if","else"],'py':["print(","if","for","def"],'html':["<h1>","<p>","<div>"]};
let RENDER_URL="https://coding-bos-backend.onrender.com"; let ukuranHuruf=14;
function getRenderUrl(){let v=document.getElementById('renderUrl').value.trim();return v?v.replace(/\/$/,''):RENDER_URL;}
function gantiMode(){document.body.classList.toggle("light");localStorage.setItem("mode",document.body.classList.contains("light")?"light":"dark");}
function ubahUkuran(d){ukuranHuruf=Math.max(10,Math.min(24,ukuranHuruf+d));document.getElementById("codeBos").style.fontSize=ukuranHuruf+"px";localStorage.setItem("ukuran",ukuranHuruf);}
function layarPenuh(){let el=document.getElementById("codeBos");if(document.fullscreenElement)document.exitFullscreen();else el.requestFullscreen();}
function buatSimbol(){let box=document.getElementById("symbols");box.innerHTML="";(SIMBOL[FILE]||[]).forEach(s=>{let b=document.createElement("button");b.innerText=s;b.onclick=()=>{let t=document.getElementById("codeBos");let a=t.selectionStart,e=t.selectionEnd;t.value=t.value.substring(0,a)+s+t.value.substring(e);t.focus();t.selectionStart=t.selectionEnd=a+s.length;onKetik();};box.appendChild(b);});}
function terjemahkanError(t){let e=(t||"").toLowerCase(); if(e.includes("syntaxerror")) return "Ada yang salah ketik. Cek titik dua, kurung, atau koma."; if(e.includes("nameerror")||e.includes("is not defined")) return "Ada nama yang dipakai tapi belum dibuat."; if(e.includes("zerodivision")) return "Tidak bisa bagi dengan nol."; return "";}
function tampilkanError(t){let indo=terjemahkanError(t); let box=document.getElementById("indoBox"); if(indo){box.style.display="block";box.innerHTML="<b>Penjelasan:</b><br>"+indo;} else box.style.display="none";}
function sembunyikanIndo(){document.getElementById("indoBox").style.display="none";}
function onKetik(){let v=document.getElementById('codeBos').value; if(MODE_PROYEK==='5') FILES[FILE]=v; else FILES1[FILE]=v; localStorage.setItem('codingBos_files5',JSON.stringify(FILES)); localStorage.setItem('codingBos_files1',JSON.stringify(FILES1)); localStorage.setItem('codingBos_file',FILE); document.getElementById('infoBaris').innerText=`Berkas: ${FILE} | Baris: ${v.split('\n').length}`;}
function loadSimpan(){try{let s=JSON.parse(localStorage.getItem('codingBos_files5'));if(s)FILES={...FILES,...s}; let s1=JSON.parse(localStorage.getItem('codingBos_files1'));if(s1)FILES1={...FILES1,...s1};}catch(e){} if(localStorage.getItem("mode")==="light")document.body.classList.add("light"); let u=parseInt(localStorage.getItem("ukuran")||"14");ukuranHuruf=u;document.getElementById("codeBos").style.fontSize=u+"px"; let m=localStorage.getItem('codingBos_proyek')||'5'; gantiProyek(m); tampilkanRiwayat(); cekLinkMasuk(); renderDiskusi(); tampilkanJatah();}
function tukarFile(f){FILE=f;document.querySelectorAll('.tabs button').forEach(b=>b.classList.remove('aktif'));let el=document.getElementById('tab-'+f);if(el)el.classList.add('aktif'); let isi=MODE_PROYEK==='5'?FILES[f]:FILES1[f]; document.getElementById('codeBos').value=isi||''; document.getElementById('previewWrap').style.display='none'; sembunyikanIndo(); buatSimbol(); onKetik();}
loadSimpan();

async function salinKode(){try{await navigator.clipboard.writeText(document.getElementById('codeBos').value);document.getElementById('output').innerText="Kode disalin.";}catch(e){document.getElementById('output').innerText="Kode disalin.";}}
async function bagikan(){let out=document.getElementById('output'); let kode=getSemuaFileText(); if(!kode.trim()){out.innerText="Tulis kode dulu.";return;} out.innerText="Tunggu sebentar..."; try{let res=await fetch(getRenderUrl()+"/simpan",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:kode,bahasa:FILE,files:MODE_PROYEK==='5'?FILES:null,proyek:MODE_PROYEK})}); let data=await res.json(); let link=window.location.origin+window.location.pathname+"?lihat="+data.id; document.getElementById('linkBox').style.display='block'; document.getElementById('linkHasil').value=link; out.innerText=`Link dibuat:\n\n${link}`;}catch(e){out.innerText="Tidak bisa tersambung ke Render.";}}
async function salinLink(){try{await navigator.clipboard.writeText(document.getElementById('linkHasil').value);document.getElementById('output').innerText="Link disalin.";}catch(e){}}
async function cekLinkMasuk(){let p=new URLSearchParams(window.location.search); let id=p.get('lihat'); if(!id) return; let out=document.getElementById('output'); out.innerText="Tunggu sebentar..."; try{let res=await fetch(getRenderUrl()+"/lihat/"+id); let data=await res.json(); if(data.error||!data.code){out.innerText="Link tidak ketemu.";return;} if(data.files){FILES=data.files; gantiProyek('5');} else {FILES[FILE]=data.code;} tukarFile(FILE); out.innerText="Membuka link teman kamu."; setTimeout(()=>jalankan(),600);}catch(e){out.innerText="Tidak bisa mengambil kode.";}}
let promptInstall=null; window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptInstall=e;});
async function installPWA(){if(promptInstall){promptInstall.prompt();let r=await promptInstall.userChoice;if(r.outcome==='accepted') document.getElementById('output').innerText="Aplikasi ter-install."; promptInstall=null;}else document.getElementById('output').innerText="Cara Install: Titik 3 > Tambahkan ke Layar Utama";}
if('serviceWorker' in navigator){let sw=`self.addEventListener('fetch', e=>{ e.respondWith(fetch(e.request).catch(()=>new Response('Offline'))); });`; let blob=new Blob([sw],{type:'text/javascript'}); navigator.serviceWorker.register(URL.createObjectURL(blob)).catch(()=>{});}
function simpanRiwayat(q){let r=JSON.parse(localStorage.getItem('codingBos_riwayat')||'[]'); r.unshift({q:q,waktu:new Date().toLocaleString('id-ID')}); r=r.slice(0,10); localStorage.setItem('codingBos_riwayat',JSON.stringify(r)); tampilkanRiwayat();}
function tampilkanRiwayat(){let r=JSON.parse(localStorage.getItem('codingBos_riwayat')||'[]'); let el=document.getElementById('riwayatList'); if(!r.length){el.innerHTML='Belum ada riwayat.';return;} el.innerHTML=r.map(x=>`<div onclick="document.getElementById('chatInput').value='${x.q.replace(/'/g,"")}';chatAI()">💬 ${x.q}</div>`).join('');}
let pyodideSiap=null;
async function jalankanPython(code){let out=document.getElementById('output'); out.innerText="Tunggu sebentar..."; try{if(!pyodideSiap) pyodideSiap=await loadPyodide(); let hasil=[]; pyodideSiap.setStdout({batched:(s)=>hasil.push(s)}); await pyodideSiap.runPythonAsync(code); out.innerText="Hasil Python:\n\n"+(hasil.join('\n')||"Python berjalan.");}catch(e){out.innerText="Error Python:\n\n"+e.message; tampilkanError(e.message);}}

async function jalankan(){
  let out=document.getElementById('output');
  if(MODE_PROYEK==='5'){
    let html=FILES['index.html']||'';
    let css=FILES['style.css']||'';
    let js=FILES['script.js']||'';
    html=html.replace(/<link[^>]*style\.css[^>]*>/gi,'<style>'+css+'</style>');
    html=html.replace(/<script[^>]*script\.js[^>]*><\/script>/gi,'<script>'+js+'<\/script>');
    if(!html.includes('<style>')) html=html.replace('</head>','<style>'+css+'</style></head>');
    if(!html.includes(js.slice(0,20))) html=html.replace('</body>','<script>'+js+'</script></body>');
    document.getElementById('previewWrap').style.display='block'; document.getElementById('preview').srcdoc=html;
    out.innerText="5 File digabung dan berjalan. Lihat di bawah.\n\nFile yang dipakai: index.html + style.css + script.js\nData: data.json\nCatatan: README.md"; sembunyikanIndo(); return;
  }
  let code=FILES1[FILE]||'';
  if(FILE==='py'){jalankanPython(code);return;}
  if(FILE==='js'){try{let logs=[];let old=console.log;console.log=(...a)=>logs.push(a.join(' '));let h=eval(code);console.log=old;out.innerText="Berhasil:\n\n"+logs.join('\n');}catch(e){out.innerText="Error:\n\n"+e.message; tampilkanError(e.message);} return;}
  if(FILE==='html'){document.getElementById('previewWrap').style.display='block';document.getElementById('preview').srcdoc=code;out.innerText="HTML berjalan.";return;}
}
function bersihkan(){if(!confirm('Hapus berkas ini?'))return; if(MODE_PROYEK==='5') FILES[FILE]=''; else FILES1[FILE]=''; document.getElementById('codeBos').value=''; onKetik();}
function download(){let b=new Blob([getSemuaFileText()],{type:'text/plain'});let a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='koding-kamu-5-file.txt';a.click();}

async function chatAI(){
  let q=document.getElementById('chatInput').value.trim(); let out=document.getElementById('output');
  if(!q){out.innerText="Ketik dulu.";return;} if(sedangTanya){out.innerText="Masih menunggu jawaban. Tekan Stop dulu.";return;}
  simpanRiwayat(q); out.innerText="Tunggu sebentar..."; let signal=mulaiTanya();
  try{
    let res=await fetch(getRenderUrl()+"/buat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({permintaan:q,file:FILE,model:modelTerpilih,code:getSemuaFileText(),files:FILES,proyek:MODE_PROYEK}),signal});
    let data=await res.json(); selesaiTanya(); tambahJatah();
    if(data.files){FILES=data.files; tukarFile(FILE); out.innerText="Gemini membuatkan 5 file. Model: "+data.model+"\n\n"+(data.hasil||''); setTimeout(()=>jalankan(),600);}
    else if(data.hasil){let cb=data.hasil;let m=data.hasil.match(/```(?:\w+)?\n([\s\S]*?)```/);if(m)cb=m[1].trim(); if(MODE_PROYEK==='5') FILES[FILE]=cb; else FILES1[FILE]=cb; document.getElementById('codeBos').value=cb; onKetik(); out.innerText="Gemini membuatkan. Model: "+data.model+"\n\n"+data.hasil; setTimeout(()=>jalankan(),600);}
    else out.innerText="Error: "+(data.error||"Tidak diketahui");
  }catch(e){selesaiTanya(); out.innerText="Tidak bisa tersambung ke Render.";}
}

async function betulkan(){
  let code=getSemuaFileText(); let out=document.getElementById('output');
  if(!code.trim()){out.innerText="Tulis kode dulu.";return;} if(sedangTanya){out.innerText="Masih menunggu jawaban.";return;}
  out.innerText="Tunggu sebentar..."; let signal=mulaiTanya();
  try{
    let res=await fetch(getRenderUrl()+"/betulkan",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:code,mode:FILE,model:modelTerpilih,files:FILES,proyek:MODE_PROYEK}),signal});
    let data=await res.json(); selesaiTanya(); tambahJatah();
    if(data.files){FILES=data.files; tukarFile(FILE); out.innerText="Gemini memperbaiki 5 file.\n\n"+data.hasil; setTimeout(()=>jalankan(),600);}
    else if(data.hasil){let cb=data.hasil;let m=data.hasil.match(/```(?:\w+)?\n([\s\S]*?)```/);if(m)cb=m[1].trim(); if(MODE_PROYEK==='5') FILES[FILE]=cb; else FILES1[FILE]=cb; document.getElementById('codeBos').value=cb; onKetik(); out.innerText="Gemini memperbaiki.\n\n"+data.hasil; setTimeout(()=>jalankan(),600);}
    else out.innerText="Error: "+(data.error||"Tidak diketahui");
  }catch(e){selesaiTanya(); out.innerText="Tidak bisa tersambung ke Render.";}
}

async function jelaskanKode(){
  let code=getSemuaFileText(); let out=document.getElementById('output');
  if(!code.trim()){out.innerText="Tulis kode dulu.";return;} if(sedangTanya){out.innerText="Masih menunggu jawaban.";return;}
  out.innerText="Tunggu sebentar..."; let signal=mulaiTanya();
  try{
    let res=await fetch(getRenderUrl()+"/jelaskan",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:code,bahasa:FILE,model:modelTerpilih,files:FILES,proyek:MODE_PROYEK}),signal});
    let data=await res.json(); selesaiTanya(); tambahJatah();
    if(data.hasil) out.innerText="Penjelasan Bahasa Manusia:\n\n"+data.hasil; else out.innerText="Error: "+(data.error||"Tidak diketahui");
  }catch(e){selesaiTanya(); out.innerText="Tidak bisa tersambung ke Render.";}
}

document.getElementById('chatInput').addEventListener('keydown',e=>{if(e.key==='Enter') chatAI();});
document.getElementById('diskusiInput').addEventListener('keydown',e=>{if(e.key==='Enter') kirimDiskusi();});
