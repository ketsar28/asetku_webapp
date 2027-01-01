# Rencana Pengembangan

Status per 1 Januari 2027. Langkah memasang aplikasi di server ada di [DEPLOYMENT.md](DEPLOYMENT.md).

## Sudah selesai sejak UTS

| Bagian | Yang berubah |
|---|---|
| Keamanan akun | Wajib ganti password awal, sesi lain berakhir saat password diganti, password contoh bisa diatur lewat `.env` |
| Keuangan | Setoran modal awal, filter arus kas per aset, kartu finansial dengan perkiraan balik modal, rekap PPN mencakup penjualan, nomor dokumen resmi untuk berita acara dan kwitansi |
| Kecepatan | Data yang dikirim dipangkas, foto katalog diperkecil, grafik dibuat tanpa pustaka tambahan |
| Tampilan | Halaman depan, menu seragam untuk semua peran, pencarian cepat, halaman notifikasi dan bantuan, animasi ringan, halaman 404 dan gangguan |
| Pengujian | 20 uji unit dan 51 pemeriksaan alur otomatis |
| Server | Skrip pemasangan, pembaruan, jadwal, dan konfigurasi Nginx siap dipakai |

## Berikutnya

Urut dari yang paling berpengaruh pada penilaian dan peragaan.

| # | Pekerjaan | Alasan | Selesai bila |
|---|---|---|---|
| 1 | Pasang di VPS | Peragaan tidak lagi bergantung pada laptop | Daftar uji di `DEPLOYMENT.md` terpenuhi |
| 2 | Uji pengguna di luar tim | Bukti uji dan bahan perbaikan | Lembar B di `UJI-ALUR-DAN-UAT.md` terisi minimal lima peserta |
| 3 | Ukur perbandingan manual | Membuktikan manfaat dengan angka | Lembar C terisi |
| 4 | Perbaiki temuan uji pengguna | | Tiap temuan punya status |
| 5 | Poster digital dan video akhir | Tercantum di proposal untuk tahap UAS | Tautan video dan poster siap dikumpulkan |
| 6 | Laba atau rugi penjualan aset terhadap nilai buku | Sekarang penjualan dicatat sebagai pendapatan penuh | Neraca dan laporan laba rugi cocok |
| 7 | Penyusutan masuk laba rugi bulanan | Sekarang hanya masuk neraca | Laba tiap bulan sudah dikurangi penyusutan |
| 8 | Midtrans mode sandbox | Saat ini baru simulasi; perlu alamat publik dari nomor 1 dan akun Midtrans | Pembayaran percobaan berubah lunas sendiri |

## Utang teknis yang diketahui

Tidak mengganggu pemakaian sekarang, tetapi perlu diingat bila kode di sekitarnya diubah.

| Hal | Catatan |
|---|---|
| Checkout dan refund untuk sewa dan pembelian ditulis terpisah | Logikanya mirip. Perubahan aturan harus dilakukan di dua tempat |
| Biaya perawatan dan setoran PPN tidak melewati `APPROVAL_LIMIT` | Batas persetujuan hanya berlaku untuk pengeluaran manual |
| Satu lembur per hari dicek oleh aplikasi | Belum ada aturan unik di database |
| Pembatas percobaan masuk disimpan di memori | Cukup untuk satu server; hitungannya kembali nol saat aplikasi dinyalakan ulang |

Setelah mengubah alur uang, jalankan `npm run check` dan `npm run test:alur`.
