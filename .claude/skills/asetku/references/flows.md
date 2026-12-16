# Alur & state machine AsetKu (sumber kebenaran: kode; file disebut per bagian)

## Model data inti (prisma/schema.prisma)
- `User` (role admin|staff|finance|user|employee, isActive, walletBalance, pinHash/pinFailed/pinLockedUntil, employeeId?)
- `Asset` (assetCode unik `GDG|OLR|ELK|KDR|FRN|AVD|PRS-###`, status available|borrowed|disposed|sold, condition good|damaged|maintenance, rentalRate+rentalUnit day|month, salePrice?, purchaseCost?, specs teks)
- `LoanRequest` = 1 aset per baris. Grup keranjang via `groupNo`. Perpanjangan = baris baru `extensionOf = requestNumber induk`.
  status: pending|approved|rejected|on_loan|returned|overdue (tidak ada "cancelled": batal = rejected + adminNote)
  paymentStatus (varchar): unpaid|verifying|paid|refunded (+ refund_due legacy)
- `Purchase` = 1 aset per baris, grup `groupNo` (GRB-). status pending|approved|rejected|completed; paymentStatus sama.
- `Transaction` = buku kas (type income|expense, category, source, refNo, assetId tanpa FK, approval approved|pending|rejected, voidedAt)
- `WalletTx` mutasi dompet (type payment|refund|withdraw|adjust, balanceAfter, status done|pending|rejected)
- HR: `Employee`, `Payroll` (unik employeeId+period, status draft|paid), `OvertimeRequest`, `Reimbursement`
- Lain: `PeriodClose`, `AuditLog`, `Budget`, `Reconciliation`, `Notification` (ref unik = dedupe), `PasswordReset`, `StockOpname(+Item)`, `AssetLog`, `MaintenanceRecord`, `Department`, `Category`

## Harga (src/lib/pricing.ts)
- Sewa: `days = max(1, round((end-start)/hari) + 1)` (inklusif dua ujung); fee = rate × (unit month ? ceil(days/30) : days). Dihitung di server (`api/loans/route.ts`), salinan tampilan di `catalog/page.tsx`.
- `charges(rent, insured)`: asuransi = insured ? max(5000, round(10% rent)) : 0; PPN = round(rent × 11/12 × 12%) (efektif 11%, asuransi tidak kena PPN); total = rent+asuransi+PPN.
- `saleCharges(price, insured)`: asuransi 2% min 5000; PPN sama.
- `due(l) = totalAmount || rentalFee` (data lama sebelum PPN).

## Sewa (src/app/api/loans/**)
| Aksi | Endpoint / role | Dari → ke | Efek samping |
|---|---|---|---|
| Ajukan | POST /api/loans (user/staff/admin, peminjam = pemanggil) | → pending/unpaid | `lockAssets` lalu cek: aset available+good, bukan sale-only, tidak bentrok (BLOCKING = pending/approved/on_loan/overdue, overlap inklusif), mulai ≥ hari ini, terms===true. notifyRoles admin+staff |
| Pilih metode / asuransi | POST /api/checkout | - | hitung ulang asuransi+PPN untuk grup unpaid; ditolak bila sudah ada paymentOrderId |
| Bayar dompet | POST /api/payments/wallet (+PIN) | unpaid → paid | klaim atomik, walletMove(-total), loanIncomeTx |
| Upload bukti | POST /api/loans/[id]/proof | unpaid → verifying | paymentOrderId `MAN-...`, proofUrl wajib `/api/files/proofs/...` |
| Verifikasi | POST /api/loans/[id]/verify action=approve|refund|reject | verifying → paid / (paid→rejected+refund) / unpaid | approve = settleOrder; refund = catat masuk lalu refundToWallet; reject = bukti tidak valid |
| Online | POST /api/payments (PAYMENT_MODE demo|midtrans) → webhook /api/payments/notify | unpaid → paid | settleOrder (idempoten; bila pesanan sudah batal → otomatis refund ke dompet) |
| Setujui | POST /api/loans/[id] {action:"approve"} (admin/staff) | pending → approved | tidak wajib lunas |
| Tolak | {action:"reject", note wajib} | pending/approved → rejected | diblok saat verifying; bila paid → refundToWallet |
| Batal | DELETE /api/loans/[id] (pemilik/staff) | pending → rejected | bila paid → refund |
| Serahkan | {action:"checkout"} | approved → on_loan | aset available→borrowed (updateMany bersyarat), AssetLog; bila belum lunas → catat pemasukan (bayar di loket) + paid. Perpanjangan: induk harus on_loan/overdue, tanggal kembali induk digeser, aset tidak disentuh |
| Lewat batas | markOverdue() di GET /api/loans & cron | on_loan → overdue | hanya baris induk (extensionOf null), batas = akhir hari jatuh tempo WIB |
| Terima kembali | {action:"checkin", condition, damageFee?, paymentMethod?} | on_loan/overdue → returned | late = lateDays(); denda telat & rusak = income (default tunai); perpanjangan aktif ikut returned; perpanjangan pending/approved dibatalkan (+refund); aset → available + kondisi |
| Perpanjang | POST /api/loans/[id]/extend | buat baris pending baru | hanya induk on_loan, mulai = kembali lama + 1 hari, tanpa asuransi, lock aset |
| Batal otomatis | GET /api/cron/reminders (Bearer CRON_SECRET) | pending/approved+unpaid > PAY_DEADLINE_HOURS → rejected | updateMany bersyarat; pengingat 4 jam sebelumnya; pengingat jatuh tempo (<36 jam) & telat (ref unik) |
Semua aksi pada satu pesanan mengunci barisnya dulu (`SELECT ... FOR UPDATE` di loan_requests).

## Jual-beli (src/app/api/purchases/**, src/lib/purchase.ts)
- POST /api/purchases (user, 1–20 aset): aset available+good+salePrice>0 tanpa sewa aktif → **tahan stok** (updateMany available→sold, soldAt) + baris PB- per aset, grup GRB-. Harga dari server.
- /purchases/checkout: asuransi / metode. /purchases/wallet: bayar dompet+PIN. /purchases/[id]/proof → verifying → /verify approve|refund|reject.
- POST /purchases/[id] approve (pending→approved), reject (→rejected, refund bila paid, releaseAssets), handover (approved→completed, catat pemasukan bila belum lunas, aset tetap/menjadi sold). DELETE = batal oleh pembeli (pending).
- `expireStale()` (dipanggil di GET /api/purchases): pesanan unpaid lewat batas → rejected + stok dilepas + notifikasi.
- Ledger: saleIncomeTx → "Penjualan aset" (sale), "Premi asuransi" (sale_ins), "PPN keluaran 11%" (sale_vat).

## Dompet (src/lib/wallet.ts, src/app/api/wallet/**)
- `walletMove(tx, userId, delta, info)`: increment atomik, throw 409 bila saldo < 0, tulis WalletTx.
- `checkPin`: klaim percobaan dulu (increment), 5x salah → kunci 15 menit (429). Admin bisa reset PIN (PATCH /api/users).
- `refundToWallet` / `refundPurchase`: klaim paid→refunded (409 bila sudah), kredit dompet, ledger 2 baris: "Refund ..." (source refund, nilai tanpa PPN) + "Retur PPN keluaran" (source refund_vat).
- Penarikan: POST /api/wallet/withdraw (PIN) → WalletTx pending; staff/admin proses di /api/wallet/withdrawals.

## Buku kas (Transaction) — siapa menulis apa
| source | type | category | ditulis oleh |
|---|---|---|---|
| manual | income/expense | bebas | POST /api/finance (finance ≥ APPROVAL_LIMIT → approval pending, admin PATCH) |
| rental / rental_ins / rental_vat | income | Pendapatan sewa / Premi asuransi / PPN keluaran 11% | loanIncomeTx (finance.ts) |
| sale / sale_ins / sale_vat | income | Penjualan aset / Premi asuransi / PPN keluaran 11% | saleIncomeTx (purchase.ts) |
| fine / damage | income | Denda keterlambatan / Denda kerusakan | checkin |
| purchase | expense | Pembelian aset | POST /api/assets (bila purchaseCost) |
| maintenance | expense | Perawatan aset (refNo MT-id) | /api/maintenance(/repair) |
| refund / refund_vat | expense | Refund sewa/pembelian / Retur PPN keluaran | refundToWallet, refundPurchase |
| payroll | expense | Gaji karyawan (refNo slipNo) | /api/payroll/pay |
| reimburse | expense | Reimburse karyawan (refNo claimNo) | /api/reimbursements/[id] |
| tax_vat | expense | Setoran PPN (refNo PPN-YYYY-MM) | /api/finance/tax (dibatasi sisa PPN periode) |
Laporan hanya membaca `voidedAt = null AND approval = "approved"`. Hanya `manual` yang bisa di-void.
Klasifikasi laporan (reports.ts `kind`): rental_vat/sale_vat → PPN keluaran, refund_vat → mengurangi PPN, refund → refund, tax_vat → setoran PPN, purchase → capex, income lain → revenue, expense lain → opex.

## Periode & waktu
- Semua periode "YYYY-MM" dalam WIB: `periodOf(d)`, `parseDayStart/parseDayEnd("YYYY-MM-DD")`, `monthStart(period, n)` di src/lib/finance.ts. `per()` di src/lib/prisma.ts versi WIB.
- Tutup buku: POST /api/finance/close (admin/finance, bulan yang sudah lewat, ditolak bila masih ada transaksi pending). Buka kembali: admin + alasan. Penegakan: middleware Prisma `$use` → error code PERIOD_CLOSED → HTTP 409.
- Sewa: `returnDeadline(d)` = d + 17 jam (23:59 WIB hari kembali); `lateDays`, `overdueBefore` di src/lib/loan.ts.

## Pajak & penyusutan
- `vatRecap(year)` (tax.ts): per bulan sales/DPP (rental+sale), PPN keluaran (rental_vat+sale_vat), retur (refund_vat, fallback data lama), disetor (tax_vat), sisa, batas setor akhir bulan berikutnya, status Nihil/Lunas/Berjalan/Belum disetor/Terlambat.
- Penyusutan garis lurus tanpa nilai sisa, umur per kategori (default 48 bulan), nilai buku tidak pernah negatif (depreciation.ts).

## HR
- Payroll: POST /api/payroll {period} buat draft untuk karyawan aktif (skipDuplicates) → PATCH edit draft (net tidak boleh < 0) → POST /api/payroll/pay klaim draft→paid + kas keluar per slip. Rumus: net = pokok + tunjangan + bonus KPI + lembur − BPJS 3% − potongan lain (payroll.ts).
- Lembur: POST /api/overtime (employee) maks 1 pengajuan per tanggal kerja, 0,5–12 jam, ≤ 62 hari ke belakang, foto wajib → admin approve/reject (klaim pending) → `attachToPayroll`/`addToSlip` (increment atomik ke slip draft periode itu, atau periode berikut bila sudah dibayar). Rumus overtimePay (overtime.ts): upah/jam = (pokok+tunjangan)/173; hari kerja jam-1 1,5x lalu 2x; libur jam 1–8 2x, ke-9 3x, ≥10 4x.
- Reimburse: POST /api/reimbursements (employee, kategori CLAIM_CATEGORIES, ≤ 50 jt, ≤ 92 hari, nota wajib) → admin pay (klaim pending→paid + kas keluar) / reject (catatan wajib).
- Akun karyawan: `ensureEmployeeAccount` (employee-account.ts) email = namadepan@asetku.org, password awal 123456789.

## Perawatan & stock opname
- POST /api/maintenance: jadwalkan (aset tidak sedang dipinjam/terjual/dibuang, tanpa catatan terbuka lain), kondisi → maintenance, biaya > 0 → expense MT-id. PATCH: scheduled→in_progress→completed saja; selesai → kondisi good bila tidak ada catatan terbuka lain.
- /api/maintenance/repair: antrean aset rusak/perlu perawatan; POST batch ≤ 50 aset, biaya per aset, done=true langsung selesai.
- Stock opname: POST buat sesi (snapshot aset di gudang), POST /[id] {code} scan → found, PATCH tutup (atomik) → sisa missing. Hasil tidak mengubah Asset.

## Cron (header Authorization: Bearer CRON_SECRET)
- /api/cron/reminders (harian): overdue, pengingat, batal otomatis.
- /api/cron/finance (harian): rekonsiliasi Midtrans + deteksi anomali (anomaly.ts) → notifikasi admin/keuangan.
- /api/cron/monthly-report (tgl 1): laporan bulan lalu + lampiran Excel.
