// Uji alur dari awal sampai akhir lewat API, seperti yang dilakukan pengguna di layar.
// Membuat data baru, jadi jalankan pada database uji: BASE=http://localhost:3101 npm run test:alur
const BASE = process.env.BASE;
if (!BASE) { console.error("Isi BASE dengan alamat server yang memakai database uji, mis. BASE=http://localhost:3101"); process.exit(1); }
const DEMO = process.env.SEED_DEMO_PASSWORD || "Password123!", KARYAWAN = process.env.EMPLOYEE_DEFAULT_PASSWORD || "123456789";
let lulus = 0, gagal = 0;
const cek = (kode, nama, ok, info = "") => { ok ? lulus++ : gagal++; console.log(`${ok ? "LULUS" : "GAGAL"}  ${kode}  ${nama}${ok ? "" : `  -> ${JSON.stringify(info).slice(0, 220)}`}`); };
class Sesi {
  cookie = "";
  async kirim(url, method = "GET", body) {
    const form = body instanceof FormData, r = await fetch(BASE + url, { method, redirect: "manual", headers: { cookie: this.cookie, ...(body && !form ? { "content-type": "application/json" } : {}) }, body: body ? (form ? body : JSON.stringify(body)) : undefined });
    const c = r.headers.getSetCookie().find((x) => x.startsWith("token=")); if (c) this.cookie = c.split(";")[0];
    const t = await r.text(); let d; try { d = JSON.parse(t); } catch { d = t; } return { s: r.status, d, to: r.headers.get("location") };
  }
  async masuk(email, password = DEMO) { const r = await this.kirim("/api/auth/login", "POST", { email, password }); if (r.s !== 200) throw new Error(`Masuk ${email}: ${JSON.stringify(r.d)}`); return this; }
}
const sendiri = (to) => new URL(to, BASE).origin === new URL(BASE).origin; // pengalihan tidak boleh ke alamat internal server
const hari = (n) => new Date(Date.now() + 7 * 3600e3 + n * 86400e3).toISOString().slice(0, 10), acak = Date.now().toString(36);
const gambar = () => { const f = new FormData(); f.append("file", new Blob([Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64")]), "bukti.png"); return f; };

const admin = await new Sesi().masuk("admin@example.com"), staf = await new Sesi().masuk("staff@example.com"), uang = await new Sesi().masuk("finance@example.com"), sewa = new Sesi(), lain = new Sesi(), email = `uji-${acak}@example.com`;
let r = await sewa.kirim("/api/auth/register", "POST", { name: "Penyewa Uji", email, password: "tanpaangka" }); cek("T01a", "Daftar dengan password lemah ditolak", r.s === 400, r);
r = await sewa.kirim("/api/auth/register", "POST", { name: "Penyewa Uji", email, password: "Rahasia123" }); cek("T01b", "Daftar penyewa baru", r.s === 200, r);
await sewa.masuk(email, "Rahasia123"); await lain.masuk("bagas@example.com");

const katalog = (await sewa.kirim("/api/assets")).d.filter((a) => a.rentalUnit === "day" && Number(a.rentalRate) > 0), [A, B, C] = katalog.slice(-3);
r = await sewa.kirim(`/api/assets/${A.id}`); cek("T04", "Detail aset tampil tanpa membocorkan harga beli", r.s === 200 && r.d.specs && !("purchaseCost" in r.d), r.d);
const pesan = (s, a, m, n, x = {}) => s.kirim("/api/loans", "POST", { assetIds: [a.id], startDate: hari(m), expectedReturnDate: hari(n), purpose: "Uji alur", terms: true, ...x });
const ambil = async (s, g) => (await s.kirim(`/api/loans?group=${g}`)).d[0];
r = await pesan(sewa, A, 30, 31); const g1 = r.d.groupNo, l1 = await ambil(sewa, g1);
cek("T06a", "Total tagihan = tarif x 2 hari + PPN 11%", r.s === 200 && Number(l1.totalAmount) === Number(A.rentalRate) * 2 + Math.round(Number(A.rentalRate) * 2 * 0.11), r);
r = await pesan(lain, A, 31, 32); cek("T06b", "Tanggal yang sudah dipesan tidak bisa dipesan orang lain", r.s === 409, r);
const serentak = await Promise.all([pesan(sewa, B, 40, 41), pesan(lain, B, 40, 41), pesan(sewa, B, 41, 42)]); cek("T06c", "Tiga pesanan serentak pada tanggal beririsan: hanya satu lolos", serentak.filter((x) => x.s === 200).length === 1, serentak);
r = await sewa.kirim("/api/checkout", "POST", { loanId: l1.id, insurance: true }); const l1a = await ambil(sewa, g1); cek("T07", "Asuransi 10% menambah tagihan", Number(l1a.insuranceFee) === Math.max(5000, Math.round(Number(l1.rentalFee) * 0.1)), l1a);
r = await sewa.kirim(`/api/loans/${l1.id}/proof`, "POST", { paymentMethod: "transfer", bankName: "BCA", accountName: "Penyewa Uji", accountNo: "1234567890" }); cek("T08a", "Bayar tanpa bukti ditolak", r.s === 400, r);
const up = await sewa.kirim("/api/upload?kind=proofs", "POST", gambar()); r = await sewa.kirim(`/api/loans/${l1.id}/proof`, "POST", { proofUrl: up.d.url, paymentMethod: "transfer", bankName: "BCA", accountName: "Penyewa Uji", accountNo: "1234567890" });
cek("T08b", "Unggah bukti: status menunggu verifikasi", r.s === 200 && (await ambil(sewa, g1)).paymentStatus === "verifying", r);
r = await lain.kirim(up.d.url); cek("T08c", "Bukti bayar tidak bisa dibuka penyewa lain", r.s >= 400, r.s);
r = await staf.kirim(`/api/loans/${l1.id}/verify`, "POST", { action: "approve" }); cek("T09a", "Staf menerima pembayaran: lunas", r.s === 200 && (await ambil(sewa, g1)).paymentStatus === "paid", r);
const kas = async (no) => (await uang.kirim(`/api/finance?limit=all`)).d.rows.filter((t) => t.refNo === no || t.refNo === `RF-${no}`);
let k = await kas(l1.requestNumber); cek("T09b", "Buku kas: sewa, asuransi, dan PPN tercatat terpisah", ["rental", "rental_ins", "rental_vat"].every((x) => k.some((t) => t.source === x)), k.map((t) => t.source));
r = await staf.kirim(`/api/loans/${l1.id}`, "POST", { action: "reject", note: "Aset dipakai internal" }); const dompet = async () => (await sewa.kirim("/api/wallet")).d;
cek("T10a", "Pesanan lunas ditolak: uang kembali penuh ke dompet", Number((await dompet()).balance) === Number(l1a.totalAmount), await dompet());
const dua = await staf.kirim(`/api/loans/${l1.id}`, "POST", { action: "reject", note: "ulang" }); cek("T10b", "Menolak dua kali tidak menggandakan refund", dua.s === 409 && Number((await dompet()).balance) === Number(l1a.totalAmount), dua);
r = await sewa.kirim("/api/wallet/pin", "POST", { pin: "123456" }); cek("T11a", "PIN yang mudah ditebak ditolak", r.s === 400, r); await sewa.kirim("/api/wallet/pin", "POST", { pin: "274913" });
r = await pesan(sewa, C, 0, 1); const g2 = r.d.groupNo, l2 = await ambil(sewa, g2), cukup = Number(l2.totalAmount) + 10000 <= Number(l1a.totalAmount);
r = await sewa.kirim("/api/payments/wallet", "POST", { loanId: l2.id, pin: "999111" }); cek("T11b", "PIN salah ditolak", r.s >= 400, r);
if (cukup) { r = await sewa.kirim("/api/payments/wallet", "POST", { loanId: l2.id, pin: "274913" }); cek("T12", "Bayar dengan saldo dompet", r.s === 200 && (await ambil(sewa, g2)).paymentStatus === "paid", r); }
const sisa = Number((await dompet()).balance), tarik = Math.min(sisa, 20000);
r = await sewa.kirim("/api/wallet/withdraw", "POST", { amount: tarik, pin: "274913", bankName: "BCA", accountName: "Penyewa Uji", accountNo: "1234567890" }); cek("T13a", "Tarik saldo ke rekening", r.s === 200 && Number((await dompet()).balance) === sisa - tarik, r);
const w = (await admin.kirim("/api/wallet/withdrawals")).d.find((x) => x.user?.name === "Penyewa Uji" && x.status === "pending"); r = await admin.kirim("/api/wallet/withdrawals", "POST", { id: w.id, approve: true, note: "REF-1" }); cek("T13b", "Admin menandai sudah ditransfer", r.s === 200, r);
await staf.kirim(`/api/loans/${l2.id}`, "POST", { action: "approve" }); r = await staf.kirim(`/api/loans/${l2.id}`, "POST", { action: "checkout", paymentMethod: "cash" }); cek("T14a", "Serah terima: aset dipinjam", r.s === 200 && (await staf.kirim(`/api/assets/${C.id}`)).d.status === "borrowed", r);
r = await staf.kirim(`/api/loans/${l2.id}/handover`); cek("T14b", "Berita acara bernomor resmi", /BAST\/ASETKU\/\d{4}\/[IVX]+\/LN-\d+/.test(r.d), r.s);
r = await sewa.kirim(`/api/loans/${l2.id}/receipt`); cek("T18", "Kwitansi bernomor resmi", /KW\/ASETKU\/\d{4}\/[IVX]+\/LN-\d+/.test(r.d), r.s);
r = await sewa.kirim(`/api/loans/${l2.id}/extend`, "POST", { newEnd: hari(2) }); const ulang = await sewa.kirim(`/api/loans/${l2.id}/extend`, "POST", { newEnd: hari(3) });
cek("T15", "Perpanjang sewa yang sedang berjalan; permintaan kedua ditolak", r.s === 200 && r.d.total === Number(C.rentalRate) + Math.round(Number(C.rentalRate) * 0.11) && ulang.s === 409, [r, ulang]);
r = await staf.kirim(`/api/loans/${l2.id}`, "POST", { action: "checkin", condition: "damaged", damageFee: 75000, paymentMethod: "cash" }); k = await kas(l2.requestNumber); const a2 = (await staf.kirim(`/api/assets/${C.id}`)).d;
cek("T16a", "Kembali rusak: denda kerusakan masuk kas", r.s === 200 && k.some((t) => t.source === "damage" && t.amount === 75000), r); cek("T16b", "Aset rusak tercatat dan kartu finansialnya terisi", a2.condition === "damaged" && a2.finance.revenue > 0, a2.finance);
r = await sewa.kirim("/api/assets"); cek("T16c", "Aset rusak tidak muncul di katalog penyewa", !r.d.some((x) => x.id === C.id));
r = await staf.kirim("/api/export?type=loans"); cek("T19", "Ekspor Excel", r.s === 200, r.s);
r = await uang.kirim("/api/finance", "POST", { type: "expense", category: "Operasional", amount: 6000000, description: "Uji batas", txDate: `${hari(0)}T10:00:00`, paymentMethod: "cash" }); cek("T23", "Pengeluaran besar dari keuangan menunggu persetujuan admin", r.d.approval === "pending", r);
const m = (await uang.kirim("/api/finance", "POST", { type: "income", category: "Setoran modal", amount: 1000000, description: "Uji modal", txDate: `${hari(0)}T10:00:00`, paymentMethod: "cash" })).d; cek("T29", "Setoran modal dicatat sebagai modal, bukan pendapatan", m.source === "capital", m);
r = await uang.kirim("/api/finance", "DELETE", { id: m.id, reason: "Uji batal" }); const au = await uang.kirim("/api/finance/audit"); cek("T22", "Transaksi dibatalkan dan tersimpan di jejak audit", r.s === 200 && JSON.stringify(au.d).includes("Uji batal"), r);
r = await uang.kirim(`/api/finance?asset=${C.id}&limit=all`); cek("T30", "Filter arus kas per aset", r.d.rows.length > 0 && r.d.rows.every((t) => t.assetId === C.id), r.d.rows?.length);
r = await new Sesi().kirim("/api/cron/reminders"); cek("T17a", "Penjadwal menolak permintaan tanpa kunci", r.s === 401, r.s);

// Pembelian aset: pengajuan, bukti, verifikasi, persetujuan, serah terima
const jual = (await sewa.kirim("/api/assets")).d.find((a) => Number(a.salePrice) > 0 && a.id !== B.id); r = await sewa.kirim("/api/purchases", "POST", { assetIds: [jual.id], purpose: "Uji beli", terms: true });
const beli = async () => (await sewa.kirim("/api/purchases")).d.find((x) => x.assetId === jual.id || x.asset?.id === jual.id), b1 = await beli();
cek("T33a", "Aset yang dipesan untuk dibeli langsung hilang dari katalog", r.s === 200 && !(await lain.kirim("/api/assets")).d.some((x) => x.id === jual.id), r);
const up2 = await sewa.kirim("/api/upload?kind=proofs", "POST", gambar()); await sewa.kirim(`/api/purchases/${b1.id}/proof`, "POST", { proofUrl: up2.d.url, paymentMethod: "transfer", bankName: "BCA", accountName: "Penyewa Uji", accountNo: "1234567890" });
await staf.kirim(`/api/purchases/${b1.id}/verify`, "POST", { action: "approve" }); await staf.kirim(`/api/purchases/${b1.id}`, "POST", { action: "approve" }); r = await staf.kirim(`/api/purchases/${b1.id}`, "POST", { action: "handover" });
const b2 = await beli(); k = await kas(b1.orderNumber); cek("T33b", "Beli aset sampai serah terima; penjualan dan PPN masuk kas", r.s === 200 && b2.status === "completed" && b2.paymentStatus === "paid" && k.length >= 2, [r, b2?.status, k.map((t) => t.source)]);

// Lembur, reimburse, dan gaji
const fac = await new Sesi().masuk("agus@asetku.org", KARYAWAN), foto = (await fac.kirim("/api/upload?kind=claims", "POST", gambar())).d.url, bulan = hari(0).slice(0, 7);
const lembur = { workDate: hari(0), startTime: "18:00", endTime: "21:00", dayType: "workday", activity: "Uji lembur tiga jam", photoUrl: foto };
r = await fac.kirim("/api/overtime", "POST", lembur); const lb = r.d, gp = (await admin.kirim("/api/employees")).d.find((e) => e.name === "Agus Setiawan"), jam = (Number(gp.baseSalary) + Number(gp.allowance)) / 173;
cek("T34a", "Lembur 3 jam hari kerja = 1,5 + 2 + 2 kali upah per jam", r.s === 200 && Math.abs(Number(lb.amount) - jam * 5.5) <= 1, [lb.amount, jam * 5.5]);
r = await fac.kirim("/api/overtime", "POST", lembur); cek("T34b", "Lembur kedua pada hari yang sama ditolak", r.s >= 400, r.s);
await admin.kirim(`/api/overtime/${lb.id}`, "POST", { action: "approve" });
r = await fac.kirim("/api/reimbursements", "POST", { category: "Lainnya", expenseDate: hari(0), amount: 50000, description: "Uji nota", receiptUrl: foto }); const rb = r.d; r = await admin.kirim(`/api/reimbursements/${rb.id}`, "POST", { action: "pay", paymentMethod: "cash" });
cek("T35", "Reimburse dibayar dan masuk kas keluar", r.s === 200 && (await kas(rb.claimNo)).some((t) => t.type === "expense" && t.amount === 50000), r);
await admin.kirim("/api/payroll", "POST", { period: bulan }); const slip = async () => (await admin.kirim(`/api/payroll?period=${bulan}`)).d.find((p) => p.employee.name === "Agus Setiawan"), s1 = await slip();
if (s1.status === "draft") { await admin.kirim("/api/payroll/pay", "POST", { ids: [s1.id], paymentMethod: "transfer", bankName: "BCA", accountName: "PT AsetKu", accountNo: "1234567890" }); const s2 = await slip(); cek("T20", "Slip gaji memuat lembur, dibayar, dan masuk kas", s2.status === "paid" && Number(s2.overtime) >= Number(lb.amount) - 1 && (await kas(s2.slipNo)).some((t) => t.amount === Number(s2.net)), [s1.overtime, s2]); }

// Tutup buku, PPN, rekonsiliasi, dan stock opname
const tahun = Number(bulan.slice(0, 4)), lalu = new Date(Date.UTC(tahun, Number(bulan.slice(5)) - 4, 1)).toISOString().slice(0, 7);
await uang.kirim("/api/finance/close", "POST", { action: "close", period: lalu }); r = await uang.kirim("/api/finance", "POST", { type: "expense", category: "Operasional", amount: 1000, description: "Uji periode tertutup", txDate: `${lalu}-10T10:00:00`, paymentMethod: "cash" });
const bukaUang = await uang.kirim("/api/finance/close", "POST", { action: "reopen", period: lalu, reason: "Uji" }), bukaAdmin = await admin.kirim("/api/finance/close", "POST", { action: "reopen", period: lalu, reason: "Uji selesai" });
cek("T21a", "Transaksi pada bulan yang sudah ditutup ditolak", r.s >= 400, r); cek("T21b", "Hanya admin yang dapat membuka kembali bulan tertutup", bukaUang.s === 403 && bukaAdmin.s === 200, [bukaUang.s, bukaAdmin.s]);
const ppn = async () => (await uang.kirim(`/api/finance/tax?year=${tahun}`)).d.vat.find((v) => v.period === bulan).left, sisaPpn = await ppn(); r = await uang.kirim("/api/finance/tax", "POST", { period: bulan, amount: sisaPpn + 1, paymentMethod: "cash" });
const setor = await uang.kirim("/api/finance/tax", "POST", { period: bulan, amount: sisaPpn, paymentMethod: "cash" }); cek("T24", "Setoran PPN melebihi sisa ditolak; setoran pas membuat sisa nol", r.s === 400 && setor.s === 200 && (await ppn()) === 0, [sisaPpn, r, setor]);
const buku = (await uang.kirim("/api/finance/reconcile")).d.balances.find((x) => x.channel === "cash"); r = await uang.kirim("/api/finance/reconcile", "POST", { channel: "cash", bank: buku.bank, actual: buku.book - 25000 }); cek("T25", "Selisih rekonsiliasi dihitung server", r.s === 200 && Math.round(r.d.diff) === -25000, r);
const op = (await staf.kirim("/api/stock-opname", "POST", { name: `Uji ${acak}` })).d, kode = (await staf.kirim("/api/assets")).d.find((x) => x.status === "available").assetCode; const ada = await staf.kirim(`/api/stock-opname/${op.id}`, "POST", { code: kode.toLowerCase() }), asing = await staf.kirim(`/api/stock-opname/${op.id}`, "POST", { code: "TIDAK-ADA" }); r = await staf.kirim(`/api/stock-opname/${op.id}`, "PATCH");
const hasil = (await staf.kirim(`/api/stock-opname/${op.id}`)).d.items; cek("T26", "Stock opname: yang ditandai ditemukan, sisanya tercatat hilang", ada.s === 200 && asing.s === 404 && hasil.filter((i) => i.status === "found").length === 1 && r.d.missing === hasil.length - 1, [ada, asing.s, r]);

for (const [s, p, n] of [[sewa, "/finance", "penyewa"], [sewa, "/users", "penyewa"], [uang, "/assets", "keuangan"]]) { r = await s.kirim(p); cek("T27", `Halaman ${p} tertutup untuk ${n}`, r.s === 307 && r.to?.includes("/akses-ditolak") && sendiri(r.to), r.to); }
r = await sewa.kirim("/api/users"); cek("T27", "API pengguna menolak penyewa", r.s === 403, r.s); r = await new Sesi().kirim("/loans"); cek("T27", "Tamu diarahkan ke halaman masuk", r.s === 307 && r.to?.includes("/login?next=") && sendiri(r.to), r.to);
const hp = await new Sesi().masuk(email, "Rahasia123"); await sewa.kirim("/api/profile", "PATCH", { currentPassword: "Rahasia123", newPassword: "Rahasia456" }); r = await hp.kirim("/api/wallet"); cek("T31", "Ganti password mengeluarkan perangkat lain", r.s === 401 && (await sewa.kirim("/api/wallet")).s === 200, r.s);
const budi = await new Sesi().masuk("budi@asetku.org", KARYAWAN); r = await budi.kirim("/api/loans"); cek("T32", "Karyawan tidak bisa membuka data sewa", r.s === 403, r.s);
const salah = new Sesi(); let batas = 0; for (let i = 0; i < 10; i++) { r = await salah.kirim("/api/auth/login", "POST", { email: `salah-${acak}@example.com`, password: "x" }); if (r.s === 429) batas++; } cek("T02", "Percobaan masuk berulang dibatasi", batas > 0, r);
console.log(`\n${lulus} lulus, ${gagal} gagal`); process.exit(gagal ? 1 : 0);
