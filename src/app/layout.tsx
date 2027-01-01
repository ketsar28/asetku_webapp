import "./globals.css";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { activeSession } from "@/lib/api";
import { periodOf } from "@/lib/period";
import Shell from "./Shell";
import PwaRegister from "./PwaRegister";
import { DialogHost } from "./dialog";
import { SessionProvider } from "./session";
import TableCards from "./TableCards";

const font = localFont({ src: "./fonts/plus-jakarta-sans.woff2", weight: "200 800", variable: "--font", display: "swap" });
const TIM = ["Rizaldi", "M. Zidan Khalil Gibran", "M. Ketsar Ali Abi Wahid", "Ibrahim Saleh Siregar", "Handika Nur Ichsan"];
const DESC = "Sewa, jual beli, perawatan, dan keuangan aset perusahaan dalam satu aplikasi.";
export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || "http://localhost:3000"),
  title: { default: "AsetKu – Inventaris & Penyewaan Aset", template: "%s – AsetKu" }, description: DESC,
  authors: TIM.map((name) => ({ name })), creator: TIM.join(", "), publisher: TIM.join(", "),
  manifest: "/manifest.webmanifest", icons: { icon: "/brand/asetku-mark.svg", apple: "/icons/icon-192.png" }, appleWebApp: { capable: true, title: "AsetKu" },
  openGraph: { title: "AsetKu", description: DESC, locale: "id_ID", type: "website", images: ["/brand/asetku-logo.png"] },
};
export const viewport: Viewport = { themeColor: "#14342F", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await activeSession(), me = s && { id: s.id, name: s.name, role: s.role };
  const year = Number(periodOf(new Date()).slice(0, 4)); // tahun berjalan (WIB), tidak perlu diubah tiap ganti tahun
  return (
    <html lang="id" className={font.variable}><body className="font-sans"><PwaRegister /><DialogHost /><TableCards />
      <SessionProvider me={me}>{me ? <Shell year={year}>{children}</Shell> : children}</SessionProvider>
    </body></html>
  );
}
