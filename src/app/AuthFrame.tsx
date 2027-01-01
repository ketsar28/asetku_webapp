import Link from "next/link";
import { photoPath, thumb } from "@/lib/asset-photo";
import { Icon, Logo } from "./icons";
const FOTO = ["Ruang Seminar", "Kamera DSLR", "Minibus Hiace", "Lapangan Basket", "Sound System", "Laptop", "Tenda Event", "Proyektor", "Ruang Rapat"];
/** Bingkai halaman masuk, daftar, dan pemulihan password: formulir di satu sisi, foto aset di sisi lain. */
export default function AuthFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden bg-ink text-white lg:block">
        <div className="absolute -inset-10 grid rotate-[-6deg] scale-110 grid-cols-3 gap-4 opacity-60">{FOTO.map((t, i) => <div key={t} className={`overflow-hidden rounded-2xl ${i % 3 === 1 ? "translate-y-12" : ""}`}><img src={thumb(photoPath(t))} alt="" className="fade-in h-full w-full object-cover" style={{ animationDelay: `${i * 80}ms` }} /></div>)}</div>
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/80 to-ink/30" />
        <div className="stagger relative flex h-full flex-col justify-end p-12"><h1 className="text-4xl font-extrabold leading-tight xl:text-5xl">Semua aset kantor,<br />satu catatan yang rapi.</h1><p className="mt-4 max-w-md text-white/80">Ajukan sewa, setujui, serah terima, dan pantau kas tanpa berpindah aplikasi.</p>
          <ul className="mt-8 grid max-w-lg grid-cols-2 gap-3 text-sm">{["Jadwal anti bentrok", "Refund ke dompet otomatis", "Denda dihitung sendiri", "Laporan siap unduh"].map((t) => <li key={t} className="flex items-center gap-2"><span className="grid h-6 w-6 place-items-center rounded-full bg-leaf text-ink"><Icon n="check" s={14} /></span>{t}</li>)}</ul></div>
      </div>
      <div className="flex flex-col bg-white px-5 py-6"><Link href="/" className="inline-flex min-h-8 items-center gap-2 self-start text-sm font-medium text-slate-500 transition hover:text-moss"><Icon n="back" s={18} />Halaman depan</Link>
        <div className="m-auto w-full max-w-sm py-8"><Logo className="mb-8" />{children}</div></div>
    </div>
  );
}
