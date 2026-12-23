# PMS 2027 (PWA), developed by FleetOne

Crew mengisi Laporan Verifikasi PMS (FM.TB.303) dari HP tanpa internet. Item, kode, dan uraian diambil dari FM.TB.307C.
Alur: kapal > bulan > sheet > isi > unduh Word FM.TB.303.

## Memasang (sama seperti Engine Performance Test)
1. Buat repository publik baru di GitHub, misalnya `PMS-2027`.
2. Ekstrak zip ini, lalu unggah semua isinya (bukan zip-nya) lewat Add file > Upload files.
3. Settings > Pages > Branch: main > Save. Tunggu beberapa menit.
4. Buka alamatnya di Chrome HP saat online, tekan Pasang aplikasi.

Aplikasi, form.docx, dan rencana kapal ikut publik di repository. Isian dan foto crew hanya tersimpan di HP masing-masing.

## Aturan
- Yang masuk: semua sel kuning S di FM.TB.307C pada bulan itu. Satu kode PMS = satu item.
- ME PORT + ME STBD satu laporan, AE NO 1 + AE NO 2 satu laporan, sheet lain satu laporan per sheet.
- R/H berikutnya = R/H pelaksanaan + interval, bisa diubah. Pekerjaan berbasis kalender terisi BULANAN, 2 BULANAN, dst.
- Foto dari Kamera diberi nama kapal, tanggal, dan jam, dan salinannya masuk folder Download. Foto Galeri tidak diubah.
- Tanda tangan Dibuat Oleh dan Diketahui Oleh adalah gambar, dibuat ulang di setiap laporan, dan terhapus kalau isi laporan diubah. Kolom verifikasi kantor dibiarkan kosong.

## Memperbarui
Ubah berkas, naikkan `pms27-v7` di sw.js, unggah, buka saat online, tutup, buka lagi.
Ganti revisi form: ganti form.docx. Tambah kapal atau ubah rencana: rencana.js dibuat ulang dari file FM.TB.307C. Untuk TB.MASTER SATU, AE1931 dan AE2931 sengaja tidak dimasukkan.
