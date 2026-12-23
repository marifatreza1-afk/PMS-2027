const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const BLN='Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember'.split(' '),ROM='I II III IV V VI VII VIII IX X XI XII'.split(' '),TH=RENCANA.tahun,n2=x=>String(x).padStart(2,'0');
let db,lap=null,key='',foto={},pasang=null;

/* ---------- Penyimpanan: satu laporan per kapal, bulan, dan sheet. Foto disimpan terpisah ---------- */
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function buka(){const r=indexedDB.open('pms2027-laporan',1);r.onupgradeneeded=()=>{r.result.createObjectStore('laporan');r.result.createObjectStore('foto')};db=await req(r)}
const st=(n,m='readonly')=>db.transaction(n,m).objectStore(n),rentang=k=>IDBKeyRange.bound(k+'|',k+'|\uffff');
function tulis(n,fn){return new Promise((ok,no)=>{const t=db.transaction(n,'readwrite');fn(t.objectStore(n));t.oncomplete=ok;t.onerror=t.onabort=()=>no(t.error)})}
const galat=x=>pesan(x?.name==='QuotaExceededError'?'Penyimpanan HP penuh. Unduh laporan, lalu hapus isian lama.':'Gagal menyimpan: '+(x?.message||x));
const simpan=()=>tulis('laporan',s=>s.put(lap,key)).catch(galat);
let pt;function pesan(m){const p=$('#pesan');p.textContent=m;p.hidden=false;clearTimeout(pt);pt=setTimeout(()=>p.hidden=true,4000)}

/* ---------- Data ---------- */
const kapalOf=id=>RENCANA.kapal.find(k=>k.id===id),sheetOf=(k,id)=>k?.sheet.find(s=>s.id===id),kerja=(s,b)=>s.items.filter(i=>!i.lama&&i.bulan.includes(b));
const kunci=(k,b,s)=>`${k}|${TH}-${n2(b)}|${s}`;
const awal=x=>({rh:x.ket,next:x.ket,hasil:''}),isian=(l,x)=>({...awal(x),...l?.items[x.id]});
// Pekerjaan yang dihapus oleh revisi rencana tetap tampil di laporan yang sudah telanjur diisi
const terisi=x=>{const v=isian(lap,x);return!!(foto[x.id]?.length||v.hasil.trim()||v.man||v.rh.trim()!==x.ket)},daftar=(s,b)=>s.items.filter(i=>i.bulan.includes(b)&&(!i.lama||terisi(i)));
const selesai=(l,x)=>{const v=isian(l,x);return!!(v.hasil.trim()&&v.rh.trim())};
const jumlah=(l,it)=>it.filter(x=>selesai(l,x)).length;
const tag=(n,t)=>`<span class="tag${n===t?' ok':''}">${n===t?'Lengkap':`${n} / ${t}`}</span>`;
// 12.345 dan 12345 dibaca sama; hasilnya selalu ditulis 12.345 seperti contoh form
const angka=s=>{s=s.trim();if(/^\d{1,3}(\.\d{3})+$/.test(s))return+s.replace(/\./g,'');return/^\d+$/.test(s)?+s:null},ribu=n=>n.toLocaleString('id-ID');

/* ---------- Halaman ---------- */
const kepala=(j,p,balik)=>`<div class="top">${balik!=null?`<button data-ke="${balik}">‹ Kembali</button>`:''}<h1>${e(j)}</h1><p>${p}</p></div>`;
async function hKapal(){return kepala('PMS 2027','Laporan Verifikasi PMS (FM.TB.303), bisa diisi tanpa internet.')+
 `<h2>Pilih kapal</h2>${RENCANA.kapal.map(k=>`<button class="nav" data-ke="${k.id}"><span><b>${e(k.nama)}</b><small>Rencana PMS ${TH}</small></span></button>`).join('')}
 <button class="b alt" id="pasang"${pasang?'':' hidden'}>Pasang aplikasi</button><img src="fleetone.png" alt="Developed by FleetOne" width="800" height="316" style="display:block;width:min(60vw,220px);height:auto;margin:28px auto 0;mix-blend-mode:multiply"><p class="mut" style="text-align:center">versi 7</p>`}
async function semua(k){const m={},s=st('laporan'),[a,b]=await Promise.all([req(s.getAllKeys(rentang(k.id))),req(s.getAll(rentang(k.id)))]);a.forEach((x,i)=>m[x]=b[i]);return m}
async function hBulan(k){const L=await semua(k),d=new Date(),kini=d.getFullYear()===TH?d.getMonth()+1:0;
 return kepala(k.nama,`Pilih bulan PMS ${TH}`,'')+`<div class="bln">${BLN.map((n,i)=>{let t=0,j=0;for(const s of k.sheet){const it=kerja(s,i+1);t+=it.length;j+=jumlah(L[kunci(k.id,i+1,s.id)],it)}
  return`<button class="nav${i+1===kini?' kini':''}" data-ke="${k.id}/${i+1}"><b>${n}</b><small>${t} pekerjaan</small><small>${j===t?'Lengkap':j?`${j} terisi`:'Belum diisi'}</small></button>`}).join('')}</div>`}
async function hSheet(k,b){const L=await semua(k);
 return kepala(`${BLN[b-1]} ${TH}`,`${e(k.nama)}. Satu pilihan menjadi satu laporan.`,k.id)+k.sheet.map(s=>{const it=kerja(s,b);
  return`<button class="nav" data-ke="${k.id}/${b}/${s.id}"${it.length?'':' disabled'}><span><b>${e(s.nama)}</b><small>${it.length?`${it.length} pekerjaan`:'Tidak ada jadwal bulan ini'}</small></span>${it.length?tag(jumlah(L[kunci(k.id,b,s.id)],it),it.length):''}</button>`}).join('')}
async function hIsi(k,b,s){key=kunci(k.id,b,s.id);
 const l=await req(st('laporan').get(key));lap=l||{tgl:'',lokasi:'',nomor:'',items:{},mat:[]};lap.ttd??={};foto={};
 const t=st('foto'),[fk,fv]=await Promise.all([req(t.getAllKeys(rentang(key))),req(t.getAll(rentang(key)))]);fk.forEach((x,i)=>{const id=x.split('|')[3];(foto[id]??=[]).push({k:x,...fv[i]})});
 const it=daftar(s,b),grup={};it.forEach(x=>x.grup&&(grup[x.grup]??=[]).push(x.id));
 return kepala(s.nama,`${e(k.nama)}, ${BLN[b-1]} ${TH}`,`${k.id}/${b}`)+
 `<div class="it" style="margin-top:0"><label style="margin:0">Tanggal laporan<input type="date" id="tgl" value="${e(lap.tgl)}"></label><label>Lokasi kapal<input id="lokasi" value="${e(lap.lokasi)}" autocomplete="off"></label><label>No laporan<input id="nomor" value="${e(lap.nomor)}" autocomplete="off" autocapitalize="characters" placeholder="001/303/KODE KAPAL/E/${ROM[b-1]}/${TH}"></label></div>
 ${it.some(x=>x.bagian)?'':'<h2>Item pekerjaan</h2>'}${it.map((x,i)=>{const v=isian(lap,x),g=grup[x.grup];
  return`${x.bagian&&x.bagian!==it[i-1]?.bagian?`<h2>${e(x.bagian)}</h2>`:''}<section class="it${selesai(lap,x)?' ok':''}" data-id="${x.id}"><div class="kd"><b>${i+1}. ${x.kode}</b><span class="tag">${x.jam?`${ribu(x.jam)} jam`:e(x.ket||'Jam kerja')}</span></div><h3>${e(x.nama)}</h3>${x.lama?'<p class="mut">Sudah tidak ada di rencana revisi. Tetap tampil karena sudah diisi.</p>':''}
  ${x.uraian.length?`<ul>${x.uraian.map(u=>`<li>${e(u.replace(/^- /,''))}</li>`).join('')}</ul>`:'<p class="mut">Uraian kosong di FM.TB.307C.</p>'}
  <div class="two"><label>R/H pelaksanaan<input data-f="rh" autocomplete="off"${x.ket?'':' inputmode="numeric"'} value="${e(v.rh)}"></label><label>R/H berikutnya<input data-f="next" autocomplete="off"${x.ket?'':' inputmode="numeric"'} value="${e(v.next)}"></label></div>
  <label>Hasil pemeriksaan / pemeliharaan / perawatan<textarea data-f="hasil" rows="2">${e(v.hasil)}</textarea></label>
  ${g?.length>1&&g[0]===x.id?`<button class="k biru" data-salin="${x.grup}">Salin R/H dan hasil ke cylinder lain</button>`:''}
  <div class="two"><div class="btn alt">📷 Kamera<input type="file" accept="image/*" capture="environment" data-foto="kamera" aria-label="Kamera untuk ${x.kode} ${e(x.nama)}"></div><div class="btn alt">🖼️ Galeri<input type="file" accept="image/*" multiple data-foto="galeri" aria-label="Galeri untuk ${x.kode} ${e(x.nama)}"></div></div><div class="ft"></div></section>`}).join('')}
 <h2>Material / spare part yang digunakan</h2><div id="mat"></div><button class="b alt" id="tmat">Tambah material</button>
 <h2>Tanda tangan</h2><p class="mut" style="margin-top:8px">Isi laporan dulu sampai selesai. Kalau isi laporan diubah, tanda tangan terhapus dan harus diulang.</p>
 ${Object.entries(TTD).map(([j,n])=>{const v=lap.ttd[j]||{};return`<div class="it" data-t="${j}"><h3 style="margin:0">${n}</h3><label>Nama<input data-tf="nama" value="${e(v.nama)}" autocomplete="off" autocapitalize="words"></label>${j==='buat'?`<label>Jabatan<input data-tf="jab" value="${e(v.jab)}" autocomplete="off" autocapitalize="words"></label>`:''}<label>Tanggal tanda tangan<input type="date" data-tf="tgl" value="${e(v.tgl)}"></label><div class="tt"></div></div>`}).join('')}
 <div class="bar"><p class="mut" id="stat"></p><button class="b" id="word" style="margin-top:4px">Unduh FM.TB.303 (Word)</button></div><button class="b alt" id="hapus" style="color:#b3261e;border-color:#b3261e">Hapus isian laporan ini</button>`}

/* ---------- Tanda tangan ---------- */
const TTD={buat:'Dibuat Oleh',tahu:'Diketahui Oleh (Nakhoda)'},teken=()=>Object.keys(TTD).filter(j=>lap.ttd[j]?.foto);
function gTtd(){$$('[data-t]').forEach(c=>{const v=lap.ttd[c.dataset.t];c.classList.toggle('ok',!!v?.foto);$('.tt',c).innerHTML=v?.foto?`<img src="${v.foto}" alt="Tanda tangan ${e(v.nama)}"><button class="k" data-ht>Hapus tanda tangan</button>`:'<button class="b alt" data-tt>✍️ Tanda tangan</button>'})}
// Tanda tangan hanya berlaku untuk isi yang dilihat saat ditandatangani
function batalTtd(j=teken()){j=j.filter(x=>lap.ttd[x]?.foto);if(!j.length)return;for(const x of j){const{foto,w,h,...sisa}=lap.ttd[x];lap.ttd[x]=sisa}gTtd();pesan('Isi berubah, tanda tangan dihapus. Tanda tangani lagi setelah selesai.')}
const pad=$('#pad'),kv=$('#pad canvas');let garis=[],padJ='';
function lukis(g){g.lineWidth=3;g.lineCap=g.lineJoin='round';g.strokeStyle='#0b1f5c';for(const p of garis){g.beginPath();g.moveTo(...p[0]);if(p.length===1)g.lineTo(p[0][0]+.1,p[0][1]);for(let i=1;i<p.length;i++){const a=p[i],b=p[i+1]||a;g.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2)}g.stroke()}}
function gPad(){const r=kv.getBoundingClientRect(),s=devicePixelRatio||1;kv.width=r.width*s;kv.height=r.height*s;const g=kv.getContext('2d');g.scale(s,s);lukis(g)}
function bukaPad(j){const v=lap.ttd[j]??={};if(!v.nama?.trim()){pesan('Isi nama dulu, lalu tanda tangan.');$(`[data-t=${j}] [data-tf=nama]`).focus();return}
 if(!v.tgl){const d=new Date();v.tgl=`${d.getFullYear()}-${n2(d.getMonth()+1)}-${n2(d.getDate())}`;$(`[data-t=${j}] [data-tf=tgl]`).value=v.tgl;simpan()}
 padJ=j;garis=[];$('#pad p').textContent=`${TTD[j]}: ${v.nama.trim()}`;$('#padpesan').textContent='Tanda tangan dengan jari di kotak putih.';pad.showModal();gPad()}
function simpanPad(){const t=garis.flat(),x=t.map(p=>p[0]),y=t.map(p=>p[1]),x0=Math.min(...x)-4,y0=Math.min(...y)-4,w=Math.max(...x)-x0+4,h=Math.max(...y)-y0+4;
 if(t.length<5||Math.max(w,h)<40){$('#padpesan').textContent='Tanda tangan belum terlihat jelas. Coba lagi.';return}
 const s=Math.min(3,900/w,500/h),c=document.createElement('canvas');c.width=Math.round(w*s);c.height=Math.round(h*s);const g=c.getContext('2d');g.scale(s,s);g.translate(-x0,-y0);lukis(g);
 Object.assign(lap.ttd[padJ],{foto:c.toDataURL('image/png'),w:c.width,h:c.height});simpan();pad.close();gTtd();status();pesan('Tanda tangan tersimpan')}
{let p=null;const di=ev=>{const r=kv.getBoundingClientRect();return[ev.clientX-r.left,ev.clientY-r.top]};
 kv.addEventListener('pointerdown',ev=>{if(p)return;ev.preventDefault();kv.setPointerCapture(ev.pointerId);p={id:ev.pointerId,g:[di(ev)]};garis.push(p.g);gPad()});
 kv.addEventListener('pointermove',ev=>{if(ev.pointerId!==p?.id)return;const c=ev.getCoalescedEvents?.()||[];p.g.push(...(c.length?c:[ev]).map(di));gPad()});
 for(const n of['pointerup','pointercancel'])kv.addEventListener(n,ev=>{if(ev.pointerId===p?.id)p=null});
 pad.addEventListener('close',()=>p=null);
 addEventListener('resize',()=>pad.open&&gPad());
 $('#padulang').onclick=()=>{garis=[];gPad()};$('#padbatal').onclick=()=>pad.close();$('#padsimpan').onclick=simpanPad}

let ctx=null;
const rute=()=>decodeURIComponent(location.hash.slice(2)).split('/').filter(Boolean);
let giliran=0;
async function gambar(){const g=++giliran,[ki,bi,si]=rute(),k=kapalOf(ki),b=+bi>=1&&+bi<=12?+bi:0,s=sheetOf(k,si);let h;ctx=null;pad.close();
 if(k&&b&&s&&kerja(s,b).length)h=await hIsi(k,b,s);else if(k&&b)h=await hSheet(k,b);else if(k)h=await hBulan(k);else h=await hKapal();
 if(g!==giliran)return;$('#isi').innerHTML=h;scrollTo(0,0);if($('#word')){ctx={k,b,s,it:daftar(s,b)};$$('section.it').forEach(gFoto);gMat();gTtd();status()}}
const cari=id=>ctx.it.find(x=>x.id===id);
function status(){const n=jumlah(lap,ctx.it),t=ctx.it.length,f=Object.values(foto).reduce((a,x)=>a+x.length,0);$('#stat').textContent=`${n} dari ${t} pekerjaan sudah diisi, ${f} foto${lap.tgl?'':'. Tanggal laporan belum diisi'}. Tanda tangan ${teken().length} dari 2`}
function gFoto(sec){const id=sec.dataset.id;$('.ft',sec).innerHTML=(foto[id]||[]).map((f,i)=>`<div><img src="${f.foto}" alt="Foto ${i+1} ${e(cari(id).nama)}"><button class="k" data-hf="${f.k}">Hapus</button></div>`).join('')}
function gMat(){$('#mat').innerHTML=lap.mat.map((m,i)=>`<div class="it" data-m="${i}"><label style="margin:0">Item<input data-mf="item" value="${e(m.item)}"></label><div class="two"><label>Kode barang / part number<input data-mf="kode" value="${e(m.kode)}"></label><label>Jumlah<input data-mf="jml" value="${e(m.jml)}"></label></div><button class="k" data-hm="${i}">Hapus material</button></div>`).join('')||'<p class="mut" style="margin-top:8px">Belum ada material. Boleh dikosongkan.</p>'}

/* ---------- Foto ---------- */
async function kecilkan(file,cap){const u=URL.createObjectURL(file),im=new Image();im.src=u;try{await im.decode()}catch{throw new Error('Foto tidak bisa dibuka.')}finally{URL.revokeObjectURL(u)}
 const k=Math.min(1,1100/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas'),w=c.width=Math.round(im.naturalWidth*k),h=c.height=Math.round(im.naturalHeight*k),g=c.getContext('2d');g.drawImage(im,0,0,w,h);
 if(cap){let z=Math.round(Math.min(w,h)*.05);const F=s=>`600 ${s}px system-ui,sans-serif`;g.font=F(z);const lebar=Math.max(...cap.map(t=>g.measureText(t).width));z=Math.min(z,Math.floor(z*(w-z*1.6)/lebar));
  g.fillStyle='rgba(1,12,40,.72)';g.fillRect(0,h-z*1.35*cap.length-z,w,z*1.35*cap.length+z);g.font=F(z);g.textBaseline='top';cap.forEach((t,i)=>{g.fillStyle=i?'#fff':'#ffc400';g.fillText(t,z*.8,h-z*1.35*(cap.length-i)-z*.4)})}
 return{foto:c.toDataURL('image/jpeg',.78),w,h}}
async function tambahFoto(sec,files,kamera){const x=cari(sec.dataset.id),kk=key,kap=ctx.k.nama;let i=0;batalTtd();simpan();
 for(const file of files){try{pesan('Menyimpan foto…');const d=new Date(),jam=`${n2(d.getHours())}:${n2(d.getMinutes())}`,tg=`${n2(d.getDate())}-${n2(d.getMonth()+1)}-${d.getFullYear()}`;
  const f=await kecilkan(file,kamera?[kap,`${tg}  ${jam}`,`${x.kode} ${x.nama}`]:null),k=`${kk}|${x.id}|${Date.now()}${n2(i++)}`;
  await tulis('foto',s=>s.put(f,k));if(key===kk){if(teken().length){batalTtd();simpan()}(foto[x.id]??=[]).push({k,...f});if(sec.isConnected)gFoto(sec);if(ctx)status()}
  pesan(kamera?'Foto tersimpan, salinannya ada di folder Download':'Foto tersimpan');
  if(kamera)unduh(await(await fetch(f.foto)).blob(),`${x.kode} ${x.nama} ${tg} ${jam.replace(':','')}${n2(d.getSeconds())}.jpg`)}catch(er){er instanceof DOMException?galat(er):pesan(er.message)}}}
function unduh(blob,nama){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=nama.replace(/[\\/:*?"<>|]+/g,'-');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}

/* ---------- Kejadian ---------- */
document.addEventListener('input',ev=>{const t=ev.target;if(!ctx)return;
 if(t.dataset.tf){const j=t.closest('[data-t]').dataset.t;(lap.ttd[j]??={})[t.dataset.tf]=t.value;batalTtd([j]);simpan();status();return}
 if(t.id==='tgl')lap.tgl=t.value;else if(t.id==='lokasi'||t.id==='nomor')lap[t.id]=t.value;
 else if(t.dataset.f){const sec=t.closest('section'),x=cari(sec.dataset.id),v=lap.items[x.id]=isian(lap,x),f=t.dataset.f;v[f]=t.value;
  // R/H berikutnya dihitung dari interval selama crew belum mengubahnya sendiri
  if(f==='next')v.man=!!t.value.trim();
  if(f==='rh'&&x.jam&&!v.man){const n=angka(t.value);v.next=n==null?'':ribu(n+x.jam);$('[data-f=next]',sec).value=v.next}
  sec.classList.toggle('ok',selesai(lap,x))}
 else if(t.dataset.mf)lap.mat[t.closest('[data-m]').dataset.m][t.dataset.mf]=t.value;else return;
 batalTtd();simpan();status()});
document.addEventListener('change',ev=>{const t=ev.target;if(t.dataset.foto&&ctx){const f=[...t.files];t.value='';if(f.length)tambahFoto(t.closest('section'),f,t.dataset.foto==='kamera')}
 // Rapikan angka jam menjadi 12.345 setelah selesai mengetik
 if(ctx&&(t.dataset.f==='rh'||t.dataset.f==='next')){const n=angka(t.value);if(n!=null&&t.value!==ribu(n)){t.value=ribu(n);const x=cari(t.closest('section').dataset.id);lap.items[x.id][t.dataset.f]=t.value;simpan()}}});
let siap=0;
document.addEventListener('click',async ev=>{const t=ev.target.closest('button');if(!t)return;
 if(t.dataset.ke!=null){location.hash='#/'+t.dataset.ke;return}
 if(t.id==='pasang'){t.hidden=true;await pasang?.prompt();pasang=null;return}
 if(!ctx)return;
 if(t.id==='tmat'){lap.mat.push({item:'',kode:'',jml:''});batalTtd();simpan();gMat();$('#mat .it:last-child input').focus()}
 if('tt'in t.dataset)bukaPad(t.closest('[data-t]').dataset.t);
 if('ht'in t.dataset){const j=t.closest('[data-t]').dataset.t,{foto:_,w,h,...sisa}=lap.ttd[j];lap.ttd[j]=sisa;simpan();gTtd();status()}
 if(t.dataset.hm){lap.mat.splice(+t.dataset.hm,1);batalTtd();simpan();gMat()}
 if(t.dataset.hf){if(t.dataset.y!=='1'){t.dataset.y='1';t.textContent='Yakin?';setTimeout(()=>{t.dataset.y='';t.textContent='Hapus'},3000);return}
  const sec=t.closest('section'),id=sec.dataset.id;try{await tulis('foto',s=>s.delete(t.dataset.hf));foto[id]=foto[id].filter(f=>f.k!==t.dataset.hf);batalTtd();simpan();gFoto(sec);status()}catch(x){galat(x)}}
 if(t.dataset.salin){const src=isian(lap,cari(t.closest('section').dataset.id));let n=0;
  for(const x of ctx.it.filter(y=>y.grup===t.dataset.salin)){const v=lap.items[x.id]=isian(lap,x),sec=$(`section[data-id="${x.id}"]`);let u=0;for(const f of['rh','next','hasil'])if(!v[f].trim()&&src[f].trim()){v[f]=src[f];$(`[data-f=${f}]`,sec).value=src[f];u=1}n+=u;sec.classList.toggle('ok',selesai(lap,x))}
  if(n)batalTtd();simpan();status();pesan(n?`Disalin ke ${n} cylinder. Kolom yang sudah terisi tidak diubah.`:'Tidak ada kolom kosong yang perlu diisi.')}
 if(t.id==='hapus'){if(!siap){siap=1;t.textContent='Ketuk lagi untuk menghapus isian dan foto';setTimeout(()=>{siap=0;t.textContent='Hapus isian laporan ini'},3500);return}
  siap=0;try{await tulis('laporan',s=>s.delete(key));await tulis('foto',s=>s.delete(rentang(key)));await gambar();pesan('Isian dihapus')}catch(x){galat(x)}}
 if(t.id==='word'){const{k,b,s,it}=ctx;t.disabled=true;t.textContent='Membuat Word…';try{
  const r=await fetch('form.docx');if(!r.ok)throw new Error('form.docx tidak ditemukan');
  const tg=s=>{if(!s)return'';const[y,m,d]=s.split('-');return`${+d} ${BLN[m-1]} ${y}`},tanggal=tg(lap.tgl).toUpperCase();
  const blob=await isiForm(await r.arrayBuffer(),{kapal:k.nama,tanggal,lokasi:(lap.lokasi||'').trim(),nomor:(lap.nomor||'').trim(),items:it.map(x=>({kode:x.kode,nama:x.nama,uraian:x.uraian,...isian(lap,x),foto:foto[x.id]||[]})),mat:lap.mat.filter(q=>q.item||q.kode||q.jml),ttd:Object.keys(TTD).map(j=>{const v=lap.ttd[j];return v?.foto&&{...v,nama:v.nama.trim(),jab:(v.jab||'').trim(),tanggal:tg(v.tgl)}})});
  unduh(blob,`FM.TB.303 LAPORAN VERIFIKASI PMS_${s.nama} ${BLN[b-1].toUpperCase()} ${TH} ${k.nama}.docx`);pesan('Laporan diunduh ke folder Download')}catch(x){pesan('Gagal membuat Word: '+x.message)}finally{t.disabled=false;t.textContent='Unduh FM.TB.303 (Word)'}}
});
addEventListener('hashchange',()=>gambar().catch(galat));
addEventListener('beforeinstallprompt',x=>{x.preventDefault();pasang=x;const b=$('#pasang');if(b)b.hidden=false});
(async()=>{try{await buka();await gambar();navigator.storage?.persist?.()}catch(x){$('#isi').innerHTML=`<div class="top"><h1>Aplikasi tidak bisa menyimpan data</h1><p>Buka lewat Chrome biasa, bukan mode penyamaran. (${e(x.message)})</p></div>`}
 if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})})();
