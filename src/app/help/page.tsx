"use client";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "../icons";
import { useMe } from "../session";
type QA = [q: string, a: React.ReactNode];
const L = ({ h, children }: { h: string; children: React.ReactNode }) => <Link href={h} className="link">{children}</Link>;
const SEWA: QA[] = [
  ["Bagaimana cara menyewa?", <>Buka <L h="/catalog">katalog</L>, tekan <b>Sewa</b> pada aset yang dibutuhkan, lalu <b>Atur tanggal</b>. Setelah diajukan, kamu langsung diarahkan ke halaman pembayaran.</>],
  ["Kenapa pesanan saya batal sendiri?", "Pesanan yang belum dibayar sampai batas waktunya dibatalkan otomatis supaya asetnya bisa dipakai orang lain. Batas waktu tertulis di halaman pembayaran."],
  ["Pesanan ditolak, uang saya ke mana?", <>Masuk utuh ke <L h="/wallet">dompet</L>. Saldo bisa dipakai untuk pesanan berikutnya atau ditarik ke rekening dengan PIN 6 angka.</>],
  ["Bisakah memperpanjang sewa?", <>Bisa, lewat tombol <b>Perpanjang</b> di <L h="/loans">Sewa Saya</L> selama tanggal berikutnya masih kosong.</>],
  ["Berapa denda keterlambatan?", "Dihitung per hari keterlambatan dari tarif sewa aset, lalu ditagih saat barang dikembalikan."],
];
const STAF: QA[] = [
  ["Urutan memproses sewa", <>Di <L h="/loans">Sewa & Serah Terima</L>: <b>Cek bukti</b>, <b>Setujui</b>, <b>Serahkan</b>, lalu <b>Terima kembali</b>. Berita acara tersedia setelah disetujui dan kwitansi setelah lunas.</>],
  ["Kapan memilih “Tolak bukti” dan kapan “Tolak pesanan & refund”?", "Tolak bukti bila uang belum masuk atau buktinya keliru. Tolak pesanan & refund bila uang sudah diterima tetapi pesanannya tidak bisa dilayani."],
  ["Aset kembali dalam keadaan rusak", <>Pilih kondisi <b>Rusak</b> saat menerima kembali dan isi biaya gantinya. Aset otomatis masuk daftar di <L h="/maintenance">Perawatan Aset</L>.</>],
  ["Cara stock opname", <>Mulai sesi di <L h="/stock-opname">Stock Opname</L>, lalu ketik kode pada label aset atau tekan <b>Ada</b> di daftarnya. Aset yang belum dicek sampai sesi ditutup tercatat hilang.</>],
];
const UANG: QA[] = [
  ["Kenapa transaksi otomatis tidak bisa dihapus?", "Catatan sewa, denda, dan gaji berasal dari proses aslinya. Hanya catatan manual yang bisa dibatalkan, dan alasannya tersimpan di jejak audit."],
  ["Kapan harus tutup buku?", <>Setelah semua transaksi bulan itu lengkap. Periode yang sudah <L h="/finance/close">ditutup</L> tidak bisa diubah lagi.</>],
  ["Melihat arus kas satu aset", <>Di <L h="/finance">Laporan Keuangan</L>, isi kolom <b>Aset</b> dengan kode atau namanya.</>],
];
const KARYAWAN: QA[] = [
  ["Mengajukan lembur", <>Isi jam mulai, jam selesai, dan pekerjaannya di <L h="/overtime">Input Lembur</L>. Setelah disetujui, upahnya masuk ke slip gaji bulan itu.</>],
  ["Mengganti biaya pribadi", <>Unggah foto nota di <L h="/reimburse">Reimburse</L>. Kamu menerima pemberitahuan saat disetujui dan dibayar.</>],
];
const UMUM: QA[] = [
  ["Mencari sesuatu dengan cepat", <>Tekan <b>Ctrl + K</b> di halaman mana pun, lalu ketik nama menu atau aset.</>],
  ["Lupa password", <>Pakai tautan “Lupa password?” di halaman masuk, atau minta admin membuatkan password baru.</>],
  ["Akun terbuka di perangkat lain", <>Buka <L h="/profile">Profil & Keamanan</L>, lalu tekan <b>Keluarkan perangkat lain</b>.</>],
];
export default function Help() {
  const role = useMe()?.role ?? "user", [q, setQ] = useState("");
  const isi: [string, string, QA[]][] = role === "user" ? [["Menyewa & membeli", "cart", SEWA]] : role === "employee" ? [["Pengajuan karyawan", "clock", KARYAWAN]] : role === "finance" ? [["Keuangan", "chart", UANG]] : role === "staff" ? [["Operasional gudang", "box", STAF], ["Yang sering ditanyakan penyewa", "cart", SEWA]] : [["Operasional gudang", "box", STAF], ["Keuangan", "chart", UANG], ["Karyawan", "clock", KARYAWAN], ["Yang sering ditanyakan penyewa", "cart", SEWA]];
  const txt = (n: React.ReactNode): string => (typeof n === "string" ? n : Array.isArray(n) ? n.map(txt).join("") : (n as any)?.props ? txt((n as any).props.children) : ""), hit = ([a, b]: QA) => !q || `${a} ${txt(b)}`.toLowerCase().includes(q.toLowerCase());
  const shown = [...isi, ["Akun & aplikasi", "user", UMUM] as [string, string, QA[]]].map(([t, i, l]) => [t, i, l.filter(hit)] as const).filter(([, , l]) => l.length);
  return (
    <div className="mx-auto max-w-3xl space-y-6"><div><h1 className="text-2xl font-extrabold text-ink">Bantuan</h1><p className="text-sm text-slate-500">Jawaban singkat untuk hal yang paling sering ditanyakan.</p></div>
      <label className="relative block"><span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-slate-400"><Icon n="search" s={18} /></span><input className="inp !py-3 pl-10" placeholder="Cari, misalnya: refund" aria-label="Cari bantuan" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      {shown.map(([t, ic, l]) => <section key={t}><h2 className="mb-2 flex items-center gap-2 font-bold text-ink"><Icon n={ic} s={18} />{t}</h2><div className="card divide-y p-0">{l.map(([a, b]) => <details key={a} className="group" open={!!q || undefined}><summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 text-sm font-semibold transition hover:bg-paper">{a}<span className="text-slate-400 transition group-open:rotate-90"><Icon n="arrow" s={16} /></span></summary><div className="px-4 pb-4 text-sm leading-relaxed text-slate-600">{b}</div></details>)}</div></section>)}
      {!shown.length && <p className="card text-center text-sm text-slate-500">Tidak ada bantuan yang cocok. Coba kata lain, atau hubungi admin.</p>}</div>
  );
}
