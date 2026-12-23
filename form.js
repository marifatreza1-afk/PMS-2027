// Mengisi FM.TB.303 asli (form.docx) tanpa mengubah tata letaknya.
// lap: {kapal, tanggal, lokasi, nomor, items:[{kode,nama,uraian[],rh,next,hasil,foto:[{foto,w,h}]}], mat:[{item,kode,jml}], ttd:[dibuat,diketahui] masing-masing {foto(png),w,h,tanggal,nama,jab}}
const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const anak=(n,t)=>[...n.children].filter(c=>c.namespaceURI===W&&c.localName===t),satu=(n,t)=>anak(n,t)[0];
const teks=n=>[...n.getElementsByTagNameNS(W,'t')].map(t=>t.textContent).join('').replace(/\s+/g,' ').trim();
async function isiForm(bytes,lap){
 const zip=await JSZip.loadAsync(bytes),path='word/document.xml',doc=new DOMParser().parseFromString(await zip.file(path).async('string'),'application/xml');
 const body=satu(doc.documentElement,'body'),tbl=re=>{const t=anak(body,'tbl').find(t=>re.test(teks(t)));if(!t)throw new Error('Susunan form.docx berubah');return t};
 const el=(n,a={},...k)=>{const e=doc.createElementNS(W,'w:'+n);for(const i in a)e.setAttributeNS(W,'w:'+i,a[i]);e.append(...k);return e};
 const bersih=s=>String(s??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,'');
 const run=(s,b,sz=22)=>{const r=el('r',{},el('rPr',{},...(b?[el('b')]:[]),el('sz',{val:sz}),el('szCs',{val:sz})));
  bersih(s).split(/\r?\n/).forEach((x,i)=>{if(i)r.append(el('br'));const t=el('t');t.textContent=x;t.setAttribute('xml:space','preserve');r.append(t)});return r};
 const sel=(tr,i)=>anak(tr,'tc')[i],isi=(tc,s,b)=>{const p=satu(tc,'p');anak(p,'r').forEach(r=>r.remove());if(s)p.append(run(s,b,/^\d+ BULANAN$/.test(s)?20:22))};
 const trPr=(tr,...n)=>{let p=satu(tr,'trPr');if(!p){p=el('trPr');const x=satu(tr,'tblPrEx');x?x.after(p):tr.prepend(p)}for(const t of n)if(!satu(p,t)){const e=el(t),j=satu(p,'jc');j&&t!=='jc'?j.before(e):p.append(e)}return p};

 const T0=tbl(/^NAMA KAPAL/),T1=tbl(/^No\.\s*KodeItemR\/H/),T2=tbl(/^Uraian Pekerjaan/),T3=tbl(/^No\.\s*ItemKode Barang/);
 const tr0=satu(T0,'tr'),tr1=tr0.cloneNode(true),k0=anak(tr0,'tc'),k1=anak(tr1,'tc');isi(k0[1],lap.kapal);isi(k0[4],lap.tanggal);
 // Baris kedua seperti contoh TB.Martha Queen; tidak ada di form kosong Rev 01 MEI 2026
 isi(k1[0],'LOKASI KAPAL',true);isi(k1[1],lap.lokasi);isi(k1[3],'NO LAPORAN',true);isi(k1[4],lap.nomor);tr0.after(tr1);
 // Kolom label dilebarkan sedikit supaya LOKASI KAPAL muat satu baris
 const gc=anak(satu(T0,'tblGrid'),'gridCol');[1980,2835].forEach((w,i)=>{gc[i].setAttributeNS(W,'w:w',w);for(const k of[k0,k1])satu(satu(k[i],'tcPr'),'tcW').setAttributeNS(W,'w:w',w)});
 // Item pekerjaan
 const ulang=(T,n)=>{const r=anak(T,'tr');trPr(r[0],'cantSplit','tblHeader');while(anak(T,'tr').length-1<n)T.append(r[r.length-1].cloneNode(true));return anak(T,'tr').slice(1)};
 ulang(T1,lap.items.length).forEach((tr,i)=>{trPr(tr,'cantSplit');const x=lap.items[i];if(x)[x.kode,x.nama,x.rh,x.next].forEach((v,k)=>isi(sel(tr,k+1),v));
  // Nomor otomatis Word tidak muat untuk tiga angka, jadi ditulis sebagai teks
  if(lap.items.length>99){const q=satu(satu(sel(tr,0),'p'),'pPr');['pStyle','numPr','tabs','ind'].forEach(n=>satu(q,n)?.remove());isi(sel(tr,0),i<99?`${i+1}.`:`${i+1}`,true)}});
 // Uraian dan hasil: satu kotak, tiap pekerjaan diberi nomor dan kode
 const kotak=(tr,baris)=>{const tc=sel(tr,0),p0=satu(tc,'p');lap.items.forEach((x,i)=>{
   tc.append(el('p',{},el('pPr',{},el('spacing',{before:i?80:0})),run(`${i+1}. ${x.kode} - ${x.nama}`,true)));
   baris(x).forEach(([tanda,s])=>tc.append(el('p',{},el('pPr',{},el('ind',tanda?{left:640,hanging:240}:{left:340})),run(tanda?'• '+s:s))))});if(lap.items.length)p0.remove()};
 const r2=anak(T2,'tr');for(const i of[0,2])satu(satu(sel(r2[i],0),'p'),'pPr').prepend(el('keepNext'));kotak(r2[1],x=>x.uraian.flatMap(u=>u.split('\n').map((s,i)=>[!i,s.replace(/^- /,'')])));kotak(r2[3],x=>x.hasil?[[false,x.hasil]]:[]);
 // Material
 ulang(T3,lap.mat.length).forEach((tr,i)=>{const m=lap.mat[i];if(m)[String(i+1),m.item,m.kode,m.jml].forEach((v,k)=>isi(sel(tr,k),v))});
 // Dokumentasi foto: satu tabel per pekerjaan
 const F=anak(body,'tbl').filter(t=>/^No\.\s*Kode\s*\d+Item$/.test(teks(t))),asal=F[0].cloneNode(true),awal=F[0].previousElementSibling;
 for(let n=F[0],akhir=F[F.length-1];n;){const s=n.nextElementSibling;const z=n===akhir;n.remove();if(z)break;n=s}
 let at=awal,rels='',nf=0;
 const gambar=(f,lebar=1820000,tinggi=1700000)=>{const rid='rIdFoto'+nf,id=2000+nf,ext=f.foto.startsWith('data:image/png')?'png':'jpg',k=Math.min(lebar/f.w,tinggi/f.h),cx=Math.round(f.w*k),cy=Math.round(f.h*k);
  zip.file(`word/media/foto${nf}.${ext}`,f.foto.split(',')[1],{base64:true});rels+=`<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/foto${nf}.${ext}"/>`;nf++;
  const x=`<w:r xmlns:w="${W}"><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="Foto ${nf}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${id}" name="foto${nf}.${ext}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
  return doc.importNode(new DOMParser().parseFromString(x,'application/xml').documentElement,true)};
 const kecil=()=>el('p',{},el('pPr',{},el('spacing',{after:0})));
 lap.items.forEach((x,i)=>{
  const t=asal.cloneNode(true),[a,b,c]=anak(t,'tr');isi(sel(a,2),x.kode,true);isi(sel(b,0),String(i+1));isi(sel(b,2),x.nama,true);
  for(const r of[a,b])for(const p of r.getElementsByTagNameNS(W,'p')){let q=satu(p,'pPr');if(!q){q=el('pPr');p.prepend(q)}q.prepend(el('keepNext'))}
  // Kotak foto: ganti placeholder dengan sel biasa
  for(const s of anak(c,'sdt')){const tc=satu(satu(s,'sdtContent'),'tc'),p=satu(tc,'p');[...p.children].forEach(n=>n.localName!=='pPr'&&n.remove());s.replaceWith(tc)}
  [a,b,c].forEach(r=>trPr(r,'cantSplit'));
  const h=satu(satu(c,'trPr'),'trHeight');if(!x.foto.length)h.setAttributeNS(W,'w:val','700');
  const kosong=c.cloneNode(true),n=Math.max(1,Math.ceil(x.foto.length/3));
  for(let r=0;r<n;r++){const tr=r?kosong.cloneNode(true):c;if(r)t.append(tr);for(let k=0;k<3;k++){const f=x.foto[r*3+k];if(f)satu(sel(tr,k),'p').append(gambar(f))}}
  at.after(t);const sp=kecil();t.after(sp);at=sp});
 // Tanda tangan Dibuat Oleh dan Diketahui Oleh. Kolom verifikasi kantor dibiarkan kosong
 const TT=anak(tbl(/^Dibuat Oleh/),'tr');TT.forEach((tr,i)=>{trPr(tr,'cantSplit');if(i<TT.length-1)for(const p of tr.getElementsByTagNameNS(W,'p'))satu(p,'pPr').prepend(el('keepNext'))});
 lap.ttd.forEach((x,i)=>{if(!x)return;const p=satu(sel(TT[1],i),'p');satu(satu(p,'pPr'),'jc')?.remove();const q=satu(p,'pPr'),rp=satu(q,'rPr'),jc=el('jc',{val:'center'});rp?rp.before(jc):q.append(jc);p.append(gambar(x,1650000,780000));
  satu(sel(TT[2],i),'p').append(run(x.tanggal));isi(sel(TT[3],i),x.nama);if(x.jab)isi(sel(TT[4],i),x.jab)});
 zip.file(path,new XMLSerializer().serializeToString(doc));
 if(nf){const rp='word/_rels/document.xml.rels',ct='[Content_Types].xml',ty=await zip.file(ct).async('string');
  zip.file(rp,(await zip.file(rp).async('string')).replace('</Relationships>',rels+'</Relationships>'));
  const baru=[['jpg','jpeg'],['png','png']].filter(([x])=>!new RegExp(`Extension="${x}"`,'i').test(ty)).map(([x,m])=>`<Default Extension="${x}" ContentType="image/${m}"/>`).join('');
  zip.file(ct,ty.replace(/(<Types[^>]*>)/,'$1'+baru))}
 for(const k in zip.files)if(zip.files[k].dir)delete zip.files[k];
 return zip.generateAsync({type:'blob',compression:'DEFLATE',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})}
