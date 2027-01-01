import Link from "next/link";
import { Icon } from "./icons";
/** Halaman status (404, akses ditolak, kesalahan) dengan gaya yang sama. */
export default function StatusPage({ code, title, text, icon = "search", children }: { code: string; title: string; text: React.ReactNode; icon?: string; children?: React.ReactNode }) {
  return (
    <div className="grid min-h-[72vh] place-items-center px-4 text-center">
      <div className="stagger max-w-md">
        <div className="relative mx-auto mb-6 w-fit"><p className="select-none text-[7rem] font-extrabold leading-none tracking-tighter text-ink/10 sm:text-[9rem]">{code}</p><span className="float absolute inset-0 m-auto grid h-20 w-20 place-items-center rounded-3xl bg-ink text-white shadow-xl"><Icon n={icon} s={36} /></span></div>
        <h1 className="text-2xl font-extrabold text-ink">{title}</h1>
        <div className="mt-2 text-sm leading-relaxed text-slate-600">{text}</div>
        <div className="mt-6 flex flex-wrap justify-center gap-2">{children}<Link href="/" className="btn"><Icon n="home" s={18} />Ke beranda</Link></div>
      </div>
    </div>
  );
}
