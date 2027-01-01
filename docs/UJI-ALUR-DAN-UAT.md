# Hasil Uji dan Lembar Uji Pengguna

Dokumen ini punya tiga bagian: hasil uji yang sudah dijalankan, lembar uji bersama pengguna (UAT), dan lembar perbandingan dengan pencatatan manual. Bagian kedua dan ketiga sengaja kosong karena harus diisi dari orang dan pengukuran sungguhan.

## A. Hasil uji fungsi

Dijalankan 1 Januari 2027 pada mode produksi dengan database uji terpisah. Setelah aplikasi terpasang di server, uji alur dan penelusuran halaman diulang lewat <https://asetku.ketsarali.my.id> dengan hasil yang sama, lalu datanya dikembalikan ke kondisi awal.

| Jenis | Perintah | Hasil |
|---|---|---|
| Uji unit | `npm test` | 20 dari 20 lulus |
| Uji alur lewat API | `BASE=http://localhost:3101 npm run test:alur` | 51 dari 51 pemeriksaan lulus |
| Pemeriksaan tipe dan struktur | `npm run typecheck`, `npm run verify` | Lulus |
| Penelusuran halaman | Semua tautan dibuka sebagai tamu dan kelima peran (93 alamat) | Semua terbuka; satu alamat yang memang sengaja salah menampilkan halaman 404 |
| Tampilan di berbagai layar | Semua halaman utama dan jendela isian dibuka di lebar 320, 360, 390, 768, 1024, 1280, 1366, dan 1920 piksel | Tidak ada tulisan bertumpuk atau terpotong, dan halaman tidak bergeser ke samping |

Kolom **Cara**: *otomatis* berarti dicek oleh `scripts/uji-alur.mjs`, *manual* berarti dijalankan dan diperiksa dengan tangan.

| Kode | Skenario | Yang diharapkan | Cara | Hasil |
|---|---|---|---|---|
| T01 | Daftar akun | Password lemah ditolak; password huruf + angka diterima | Otomatis | Lulus |
| T02 | Salah password berulang | Percobaan dibatasi | Otomatis | Lulus |
| T03 | Lupa password | Password baru bisa dipakai; tautan hanya berlaku sekali | Manual | Lulus |
| T04 | Detail aset | Spesifikasi tampil, harga beli tidak bocor ke penyewa | Otomatis | Lulus |
| T06 | Pesan aset | Total = sewa + PPN 11%; tanggal beririsan ditolak; dari tiga pesanan serentak hanya satu lolos | Otomatis | Lulus |
| T07 | Asuransi | Bertambah 10% dari sewa, minimal Rp 5.000 | Otomatis | Lulus |
| T08 | Unggah bukti | Wajib untuk transfer; status menunggu verifikasi; bukti tidak bisa dibuka penyewa lain | Otomatis | Lulus |
| T09 | Verifikasi bayar | Lunas; sewa, asuransi, dan PPN tercatat terpisah | Otomatis | Lulus |
| T10 | Tolak pesanan lunas | Uang kembali penuh ke dompet; menolak dua kali tidak menggandakan refund | Otomatis | Lulus |
| T11 | PIN dompet | PIN mudah ditebak ditolak; PIN salah ditolak | Otomatis | Lulus |
| T12 | Bayar dengan saldo | Lunas, saldo berkurang | Otomatis | Lulus |
| T13 | Tarik saldo | Saldo berkurang; admin menandai sudah ditransfer | Otomatis | Lulus |
| T14 | Serah terima | Aset dipinjam; berita acara bernomor resmi | Otomatis | Lulus |
| T15 | Perpanjang sewa | Tagihan baru terbentuk; permintaan kedua ditolak | Otomatis | Lulus |
| T16 | Kembali dalam keadaan rusak | Denda masuk kas; aset hilang dari katalog | Otomatis | Lulus |
| T17 | Tugas terjadwal | Permintaan tanpa kunci ditolak | Otomatis | Lulus |
| T17 | Batas bayar 24 jam | Sewa dan pembelian yang tidak dibayar dibatalkan; stok kembali tersedia | Manual | Lulus setelah diperbaiki |
| T18 | Kwitansi | Tampil dengan nomor resmi | Otomatis | Lulus |
| T19 | Ekspor Excel data sewa | Berkas terunduh | Otomatis | Lulus |
| T20 | Penggajian | Slip memuat lembur, dibayar, masuk kas | Otomatis | Lulus |
| T21 | Tutup buku | Transaksi pada bulan tertutup ditolak; hanya admin yang bisa membuka | Otomatis | Lulus |
| T22 | Batalkan transaksi | Hilang dari laporan, tersimpan di jejak audit | Otomatis | Lulus |
| T23 | Pengeluaran besar | Menunggu persetujuan admin | Otomatis | Lulus |
| T24 | Setoran PPN | Setoran melebihi sisa ditolak; setoran pas membuat sisa nol | Otomatis | Lulus |
| T25 | Rekonsiliasi | Selisih dihitung server | Otomatis | Lulus |
| T26 | Stock opname | Yang ditandai ditemukan, sisanya tercatat hilang | Otomatis | Lulus |
| T27 | Hak akses | Halaman dan API menolak peran yang tidak berhak; pengalihan tetap di alamat publik | Otomatis | Lulus |
| T28 | Backup | File `.sql` terbentuk | Manual | Lulus |
| T29 | Setoran modal | Dicatat sebagai modal, bukan pendapatan | Otomatis | Lulus |
| T30 | Arus kas per aset | Hanya transaksi aset itu yang tampil | Otomatis | Lulus |
| T31 | Ganti password | Perangkat lain langsung keluar | Otomatis | Lulus |
| T32 | Batas data karyawan | Karyawan tidak bisa membuka data sewa | Otomatis | Lulus |
| T33 | Beli aset | Stok ditahan, selesai sampai serah terima, penjualan dan PPN masuk kas | Otomatis | Lulus |
| T34 | Lembur | Nominal sesuai rumus; pengajuan kedua pada hari yang sama ditolak | Otomatis | Lulus |
| T35 | Reimburse | Dibayar dan masuk kas keluar | Otomatis | Lulus |

T05 (pindai QR) dihapus bersama fiturnya.

### Yang ditemukan dan diperbaiki pada putaran ini

| Temuan | Perbaikan |
|---|---|
| Halaman sangat lambat saat peragaan. Halaman yang baru pertama dibuka memerlukan 22,7 detik | Penyebabnya mode pengembangan, yang merakit halaman saat dibuka. Peragaan kini memakai mode produksi: halaman selesai dikirim server dalam 0,05–0,23 detik |
| Tautan yang salah menampilkan halaman kosong atau bahasa Inggris | Halaman 404, akses ditolak, dan gangguan kini berbahasa Indonesia dan punya tombol kembali |
| Data yang dikirim ke browser terlalu besar (daftar aset 353 KB, sewa 225 KB, keuangan 344 KB) | Hanya kolom yang dipakai yang dikirim: 144 KB, 140 KB, dan 23 KB |
| Tombol aksi di tabel sewa dan pesanan beli keluar dari layar | Kolom diringkas |
| Filter aset diabaikan bila diketik sebelum daftar selesai dimuat | Filter kini menunggu daftarnya |
| Pesanan beli yang lewat batas bayar baru batal saat halaman Pesanan dibuka, jadi stok tertahan | Pembatalan ikut dijalankan tugas terjadwal |
| Kas pada data contoh bernilai minus | Setoran modal awal ditambahkan dan masuk neraca |

### Tampilan di HP, tablet, dan laptop

Yang diperbaiki setelah pemeriksaan tampilan:

- Nominal besar keluar dari kartunya di HP dan tablet. Ukuran hurufnya sekarang mengikuti lebar kartu.
- Tabel harus digeser ke samping, sehingga tombol seperti *Tutup buku* dan *Simpan* tidak terlihat. Di bawah 1280 piksel, tiap baris tampil sebagai kartu.
- Gambar di tabel aset menimpa kolom sebelahnya di tablet.
- Dua kartu di halaman depan saling menutupi di HP kecil.
- Notifikasi singkat menutupi jendela isian yang baru dibuka.

## B. Lembar uji pengguna

Minta peserta di luar tim menyelesaikan tugas berikut tanpa dibantu. Catat selesai atau tidak, waktu, dan ucapan atau kebingungan mereka.

| Peran | Tugas | Selesai (Ya/Tidak) | Waktu | Catatan |
|---|---|---|---|---|
| Penyewa | Sewa satu kamera selama tiga hari dan bayar dengan transfer | | | |
| Penyewa | Cari kwitansi dari sewa yang sudah selesai | | | |
| Staf | Periksa bukti bayar, setujui, lalu serahkan aset | | | |
| Staf | Terima kembali aset yang rusak dan isi dendanya | | | |
| Keuangan | Temukan pemasukan dari satu aset selama tiga bulan terakhir | | | |
| Keuangan | Tutup buku bulan lalu | | | |
| Karyawan | Ajukan lembur kemarin lengkap dengan foto | | | |

Setelah itu peserta mengisi *System Usability Scale*. Nilai 1 = sangat tidak setuju, 5 = sangat setuju.

1. Saya ingin sering menggunakan sistem ini.
2. Saya merasa sistem ini terlalu rumit.
3. Saya merasa sistem ini mudah digunakan.
4. Saya perlu bantuan orang teknis untuk menggunakan sistem ini.
5. Fitur-fitur sistem ini terintegrasi dengan baik.
6. Saya merasa ada terlalu banyak ketidakkonsistenan pada sistem ini.
7. Kebanyakan orang akan cepat belajar menggunakan sistem ini.
8. Saya merasa sistem ini sangat membingungkan.
9. Saya merasa percaya diri menggunakan sistem ini.
10. Saya perlu belajar banyak hal sebelum bisa memakai sistem ini.

**Menghitung skor:** butir ganjil = jawaban − 1, butir genap = 5 − jawaban. Jumlahkan, lalu kalikan 2,5. Nilai 68 adalah rata-rata umum; 80 ke atas tergolong baik. Usahakan minimal lima peserta.

| Peserta | Peran | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | Skor |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| | | | | | | | | | | | | |
| | | | | | | | | | | | | |
| | | | | | | | | | | | | |
| | | | | | | | | | | | | |
| | | | | | | | | | | | | |

## C. Dibandingkan dengan pencatatan manual

| Ukuran | Cara mengukur | Manual | AsetKu |
|---|---|---|---|
| Waktu mencatat satu sewa sampai masuk laporan | Stopwatch, rata-rata dari 10 transaksi | | |
| Waktu menyusun laporan bulanan | Dari mulai sampai laporan jadi | | |
| Kesalahan per 100 transaksi | Cocokkan dengan kwitansi atau mutasi bank | | |
| Selisih saldo | Saldo catatan dibanding saldo rekening | | |
| Riwayat perubahan | Bisa diketahui siapa mengubah apa dan kapan (Ya/Tidak) | | |
