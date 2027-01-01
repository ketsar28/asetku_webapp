# Peran dan Alur Sistem

## Siapa melakukan apa

| Peran | Yang dikerjakan |
|---|---|
| **Penyewa** | Mendaftar, mencari aset, melihat kalender ketersediaan, menyewa dan membeli lewat keranjang, memilih asuransi, membayar, mengunggah bukti, memperpanjang, membatalkan, mengelola dompet dan PIN, menarik saldo, mengunduh kwitansi |
| **Staf gudang** | Menyetujui atau menolak pesanan, memeriksa bukti bayar, serah terima, menerima pengembalian dan menetapkan denda kerusakan, mengelola aset, perawatan, stock opname, memproses penarikan saldo |
| **Keuangan** | Arus kas, analitik, PPN, neraca, anggaran, rekonsiliasi, tutup buku, jejak audit, mencatat transaksi dan setoran modal |
| **Karyawan** | Mengajukan lembur dan reimburse, mengelola profil. Tim Facility juga mengerjakan perawatan aset |
| **Admin** | Semua fungsi di atas kecuali mengajukan lembur dan reimburse, ditambah akun pengguna, data karyawan, penggajian, persetujuan lembur, reimburse, dan pengeluaran besar, serta membuka kembali bulan yang sudah ditutup |

## Alur sewa

```mermaid
flowchart TD
  A[Pilih aset di katalog] --> B[Tentukan tanggal, ajukan]
  B --> C[Halaman pembayaran: asuransi opsional, PPN 11%]
  C --> D{Cara bayar}
  D -->|Transfer / QRIS| E[Unggah bukti] --> F{Staf memeriksa}
  D -->|Dompet + PIN| G[Lunas]
  D -->|Tunai| H[Dibayar saat serah terima]
  F -->|Diterima| G
  F -->|Bukti keliru| C
  F -->|Pesanan ditolak| R[Uang kembali ke dompet]
  G --> I{Pesanan disetujui?}
  H --> I
  I -->|Ya| J[Serah terima dan berita acara]
  I -->|Tidak, sudah lunas| R
  J --> K[Pengembalian: cek kondisi, hitung denda]
  K --> L[Selesai, kwitansi]
  J -. perpanjang .-> C
  C -. lewat 24 jam belum dibayar .-> X[Dibatalkan otomatis]
  R --> W[Dipakai lagi atau ditarik ke rekening]
```

Dua pesanan untuk aset dan tanggal yang beririsan tidak bisa sama-sama lolos. Server mengunci data aset selama pemeriksaan jadwal, jadi permintaan kedua menunggu lalu ditolak.

## Alur beli

```mermaid
flowchart LR
  A[Keranjang beli] --> B[Ajukan: stok ditahan] --> C[Bayar] --> D[Disetujui] --> E[Serah terima] --> F[Aset terjual]
  B -. ditolak, batal, atau tidak dibayar .-> G[Stok kembali ke katalog, uang kembali ke dompet]
```

## Alur perawatan

```mermaid
flowchart LR
  A[Kondisi Rusak atau Perlu perawatan] --> B[Muncul di Perawatan Aset] --> C[Dikerjakan: biaya dan vendor] --> D[Selesai: kondisi Baik] --> E[Biaya masuk buku kas dan kartu finansial aset]
```

## Alur lembur dan reimburse

```mermaid
flowchart LR
  A[Karyawan mengajukan + foto] --> B{Admin memeriksa}
  B -->|Lembur disetujui| C[Masuk slip gaji] --> D[Gaji dibayar] --> E[Kas keluar]
  B -->|Reimburse dibayar| E
  B -->|Ditolak| F[Alasan dikirim ke karyawan]
```

## Apa yang tercatat otomatis di buku kas

| Kejadian | Catatan |
|---|---|
| Sewa lunas | Masuk: pendapatan sewa, premi asuransi, dan PPN keluaran, masing-masing satu baris |
| Aset terjual | Masuk: penjualan aset, premi asuransi, dan PPN keluaran |
| Terlambat atau rusak | Masuk: denda keterlambatan atau denda kerusakan |
| Pesanan lunas ditolak atau dibatalkan | Keluar: refund dan retur PPN; saldo dompet bertambah |
| Aset baru dengan harga beli | Keluar: pembelian aset (investasi, bukan beban operasional) |
| Perawatan selesai | Keluar: perawatan aset |
| Gaji dan reimburse dibayar | Keluar: gaji karyawan, reimburse karyawan |
| Setoran PPN | Keluar: mengurangi utang pajak, bukan beban |
| Setoran modal (dicatat Keuangan) | Masuk: menambah kas dan ekuitas, bukan pendapatan |

Transaksi pada bulan yang sudah ditutup tidak bisa ditambah, diubah, atau dibatalkan dari fitur mana pun.
