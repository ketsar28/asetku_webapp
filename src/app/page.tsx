import Link from "next/link";
import { redirect } from "next/navigation";
import { activeSession } from "@/lib/api";
import { photoPath, PHOTO_TYPES, thumb } from "@/lib/asset-photo";
import { homeOf } from "@/lib/home";
import { periodOf } from "@/lib/period";
import { prisma } from "@/lib/prisma";
import { Icon, Logo } from "./icons";
import { CountUp, Reveal } from "./motion";

const live = { status: { notIn: ["disposed" as const, "sold" as const] } };
/** Angka di halaman depan diambil dari database dan disimpan 5 menit agar halaman tetap cepat. */
let memo: { at: number; v: { assets: number; cats: { name: string; n: number }[]; returned: number } } | null = null;
async function stats() {
  if (memo && Date.now() - memo.at < 300_000) return memo.v;
  const [assets, cats, returned] = await Promise.all([prisma.asset.count({ where: live }), prisma.category.findMany({ select: { name: true, _count: { select: { assets: { where: live } } } } }), prisma.loanRequest.count({ where: { status: "returned" } })]);
  memo = { at: Date.now(), v: { assets, returned, cats: cats.map((c) => ({ name: c.name, n: c._count.assets })).filter((c) => c.n).sort((a, b) => b.n - a.n) } };
  return memo.v;
}
const FITUR = [
  ["calendar", "Jadwal tidak pernah bentrok", "Kalender ketersediaan mengunci tanggal yang sudah dipesan. Dua orang yang menekan tombol bersamaan pun hanya satu yang lolos."],
  ["wallet", "Uang kembali tanpa menunggu", "Pesanan yang ditolak langsung dikembalikan ke dompet penyewa, lalu bisa ditarik ke rekening dengan PIN."],
  ["chart", "Laporan tertulis sendiri", "Setiap sewa, denda, servis, dan gaji masuk ke buku kas saat itu juga, lengkap dengan PPN dan neraca."],
  ["clipboard", "Serah terima ada buktinya", "Berita acara dan kwitansi bernomor resmi siap dicetak dari setiap transaksi."],
  ["wrench", "Aset rusak tidak terlupakan", "Kondisi dicatat saat barang kembali. Yang perlu diservis otomatis muncul di daftar perbaikan."],
  ["shield", "Setiap peran punya batas", "Lima peran dengan hak akses berbeda, dan semua perubahan keuangan tersimpan di jejak audit."],
];
const ALUR = [["Pilih aset", "Cari di katalog, lihat spesifikasi dan tanggal kosongnya."], ["Ajukan & bayar", "Biaya sewa, asuransi, dan PPN dihitung otomatis."], ["Ambil barang", "Petugas menyerahkan aset disertai berita acara."], ["Kembalikan", "Kondisi diperiksa, denda dihitung, laporan langsung terisi."]];
const PERAN = [["Penyewa", "Memesan, membayar, dan memantau status dari ponsel.", "user"], ["Staf gudang", "Menyetujui, menyerahkan, dan menerima kembali aset.", "box"], ["Keuangan", "Memantau kas, pajak, anggaran, dan tutup buku.", "chart"], ["Karyawan", "Mengajukan lembur dan penggantian biaya.", "clock"], ["Administrator", "Mengatur akun, penggajian, dan persetujuan.", "key"]];

export default async function Home() {
  const s = await activeSession(); if (s) redirect(homeOf(s.role));
  const d = await stats(), year = periodOf(new Date()).slice(0, 4), strip = PHOTO_TYPES.filter((_, i) => i % 3 === 0);
  return (
    <div className="overflow-x-clip bg-white">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-ink/95 text-white backdrop-blur"><div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
        <Link href="/" className="mr-auto"><Logo dark /></Link>
        <nav className="hidden gap-6 text-sm font-medium text-white/75 md:flex"><a href="#fitur" className="py-1.5 hover:text-white">Fitur</a><a href="#alur" className="py-1.5 hover:text-white">Cara kerja</a><a href="#peran" className="py-1.5 hover:text-white">Untuk siapa</a></nav>
        <Link href="/login" className="rounded-lg bg-leaf px-4 py-2 text-sm font-bold text-ink transition hover:bg-white">Masuk</Link></div></header>

      <section className="relative bg-ink text-white">
        <div className="absolute inset-0 opacity-[.14] [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:26px_26px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-14 lg:grid-cols-[1.05fr_1fr] lg:pb-28 lg:pt-20">
          <div className="stagger">
            <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">Aset tercatat.<br />Sewa teratur.<br /><span className="text-leaf">Kas langsung terisi.</span></h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-white/75">AsetKu menyatukan katalog, penyewaan, jual beli, perawatan, dan laporan keuangan. Dari gedung sampai laser pointer, semuanya di satu tempat.</p>
            <div className="mt-8 flex flex-wrap gap-3"><Link href="/login?daftar=1" className="inline-flex items-center gap-2 rounded-xl bg-leaf px-6 py-3 font-bold text-ink transition hover:-translate-y-0.5 hover:bg-white">Mulai menyewa <Icon n="arrow" s={18} /></Link><Link href="/login" className="rounded-xl border border-white/30 px-6 py-3 font-semibold transition hover:bg-white/10">Masuk sebagai pengelola</Link></div>
          </div>
          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="overflow-hidden rounded-3xl border border-white/15 shadow-2xl"><img src="/img/foto/gedung-serbaguna.jpg" alt="Gedung serbaguna yang bisa disewa lewat AsetKu" width={800} height={600} className="aspect-[4/3] w-full object-cover" /></div>
            <div className="float absolute -left-2 top-3 rounded-2xl bg-white p-3 pr-5 text-ink shadow-2xl sm:-left-8 sm:top-8"><p className="flex items-center gap-2 text-sm font-bold"><span className="grid h-8 w-8 place-items-center rounded-full bg-emerald-100 text-moss"><Icon n="check" s={16} /></span>Pesanan disetujui</p><p className="ml-10 text-xs text-slate-500">Berita acara siap dicetak</p></div>
            <div className="float absolute -bottom-10 right-0 w-44 rounded-2xl bg-white p-3 text-ink shadow-2xl [animation-delay:-3s] sm:-bottom-8 sm:-right-4 sm:w-56 sm:p-4"><p className="text-xs text-slate-500">Arus kas 7 bulan</p><div className="mt-2 flex h-12 items-end sm:mt-3 sm:h-16 gap-1.5" aria-hidden>{[38, 52, 45, 66, 58, 80, 96].map((h, i) => <span key={i} className={`grow-bar flex-1 origin-bottom rounded-t ${i === 6 ? "bg-leaf" : "bg-ink/20"}`} style={{ height: `${h}%`, animationDelay: `${400 + i * 90}ms` }} />)}</div><p className="mt-2 text-[10px] text-slate-400">Ilustrasi</p></div>
          </div>
        </div>
      </section>

      <section className="border-b bg-white"><div className="mx-auto grid max-w-6xl grid-cols-2 gap-y-6 px-4 py-10 text-center sm:grid-cols-4">
        {[[d.assets, "aset terdaftar"], [d.cats.length, "kategori"], [d.returned, "sewa selesai"], [5, "peran pengguna"]].map(([n, l]) => <div key={l}><p className="text-3xl font-extrabold text-ink sm:text-4xl"><CountUp value={Number(n)} ms={1400} /></p><p className="mt-1 text-sm text-slate-500">{l}</p></div>)}</div></section>

      <section className="overflow-hidden bg-paper py-10" aria-label="Contoh aset"><div className="marquee gap-4 pr-4">{[...strip, ...strip].map((t, i) => <figure key={i} aria-hidden={i >= strip.length} className="relative w-56 shrink-0 overflow-hidden rounded-2xl"><img src={thumb(photoPath(t))} alt={t} loading="lazy" width={224} height={150} className="h-36 w-full object-cover" /><figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-3 pt-8 text-sm font-semibold text-white">{t}</figcaption></figure>)}</div></section>

      <section id="fitur" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20"><Reveal><h2 className="max-w-xl text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Pekerjaan yang biasanya dicatat tiga kali, cukup sekali.</h2></Reveal>
        <div className="mt-10 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{FITUR.map(([ic, t, b], i) => <Reveal key={t} delay={(i % 3) * 90}><span className="grid h-12 w-12 place-items-center rounded-2xl bg-ink text-leaf"><Icon n={ic} s={24} /></span><h3 className="mt-4 text-lg font-bold text-ink">{t}</h3><p className="mt-1.5 text-sm leading-relaxed text-slate-600">{b}</p></Reveal>)}</div></section>

      <section id="alur" className="scroll-mt-16 bg-ink py-20 text-white"><div className="mx-auto max-w-6xl px-4"><Reveal><h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Dari memilih sampai mengembalikan</h2></Reveal>
        <ol className="relative mt-12 grid gap-8 md:grid-cols-4"><span className="absolute left-0 right-0 top-6 hidden h-px bg-white/20 md:block" aria-hidden />{ALUR.map(([t, b], i) => <li key={t}><Reveal delay={i * 130}><span className="relative grid h-12 w-12 place-items-center rounded-full bg-leaf text-lg font-extrabold text-ink">{i + 1}</span><h3 className="mt-4 text-lg font-bold">{t}</h3><p className="mt-1 text-sm leading-relaxed text-white/70">{b}</p></Reveal></li>)}</ol></div></section>

      <section id="peran" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20"><div className="grid gap-12 lg:grid-cols-[1fr_1.3fr]"><Reveal><h2 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Satu aplikasi, lima cara memakainya</h2><p className="mt-4 text-slate-600">Setelah masuk, menu menyesuaikan dengan tugas masing-masing. Tidak ada tombol yang bukan urusanmu.</p>
        <ul className="mt-8 space-y-2 text-sm">{d.cats.map((c) => <li key={c.name} className="flex items-center justify-between border-b border-slate-200 pb-2"><span>{c.name}</span><b>{c.n} aset</b></li>)}</ul></Reveal>
        <div className="divide-y rounded-2xl border border-slate-200">{PERAN.map(([t, b, ic], i) => <Reveal key={t} delay={i * 70}><div className="flex items-center gap-4 p-5"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-paper text-moss"><Icon n={ic} /></span><div><h3 className="font-bold text-ink">{t}</h3><p className="text-sm text-slate-600">{b}</p></div></div></Reveal>)}</div></div></section>

      <section className="px-4 pb-20"><Reveal className="mx-auto max-w-6xl"><div className="flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-moss p-8 text-white sm:p-12"><div><h2 className="text-2xl font-extrabold sm:text-3xl">Butuh ruangan, kendaraan, atau alat minggu ini?</h2><p className="mt-2 text-white/85">Daftar gratis, lalu cek tanggal kosongnya.</p></div><Link href="/login?daftar=1" className="rounded-xl bg-white px-6 py-3 font-bold text-ink transition hover:-translate-y-0.5 hover:shadow-xl">Buat akun penyewa</Link></div></Reveal></section>

      <footer className="bg-ink text-white/70"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-4 py-10 text-sm"><Logo dark /><nav className="flex flex-wrap gap-5"><Link href="/login" className="py-1.5 hover:text-white">Masuk</Link><Link href="/login?daftar=1" className="py-1.5 hover:text-white">Daftar</Link><Link href="/terms" className="py-1.5 hover:text-white">Syarat & Ketentuan</Link></nav>
        <p className="w-full border-t border-white/10 pt-6 text-xs leading-relaxed">© {year} AsetKu Corporate. Dikembangkan oleh Rizaldi, M. Zidan Khalil Gibran, M. Ketsar Ali Abi Wahid, Ibrahim Saleh Siregar, dan Handika Nur Ichsan.</p></div></footer>
    </div>
  );
}
