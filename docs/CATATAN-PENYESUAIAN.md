# Catatan Penyesuaian

Permintaan perubahan yang diterima selama pengembangan dan keadaannya sekarang.

| Permintaan | Keadaan | Letak di aplikasi |
|---|---|---|
| Fitur QR dihapus | Selesai. Stock opname memakai kode aset yang diketik atau tombol **Ada** | Stock Opname |
| Tim Facility mendapat menu Perawatan Aset | Selesai | Akun karyawan, menu Perawatan Aset |
| Bukti transfer wajib diunggah penyewa | Selesai. Server juga menolak bila bukti kosong | Halaman pembayaran |
| Isian wajib ditandai bintang merah | Selesai | Semua formulir |
| Jendela dialog hanya tertutup lewat tombol tutup | Selesai. Klik di luar jendela tidak menghilangkan isian | Semua dialog |
| Riwayat finansial di detail aset: harga beli, nilai buku, pendapatan, biaya servis, balik modal | Selesai | Kelola Aset → Detail |
| Arus kas bisa disaring per aset | Selesai | Laporan Keuangan → Aset |
| Nomor dokumen resmi pada berita acara dan kwitansi | Selesai. Contoh: `BAST/ASETKU/2027/I/LN-0012` | Berita acara, kwitansi |

## Empat fungsi utama dalam proposal

| Fungsi | Yang membuktikannya |
|---|---|
| Melihat ketersediaan, memilih tanggal, dan menghitung biaya tanpa jadwal bentrok | Kalender, hitungan otomatis, uji T06 dan T07 |
| Membayar dengan bukti dan memantau status | Halaman pembayaran, notifikasi, uji T08 dan T09 |
| Menyetujui atau menolak, refund ke dompet ber-PIN, penarikan | Dompet, uji T10 sampai T13 |
| Serah terima dan pencatatan keuangan yang bisa diunduh | Berita acara, arus kas, ekspor Excel, uji T14, T16, T18, dan T19 |

Kode uji merujuk ke [UJI-ALUR-DAN-UAT.md](UJI-ALUR-DAN-UAT.md).
