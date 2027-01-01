import { redirect } from "next/navigation";
import { activeSession } from "@/lib/api";
import { homeOf, safeNext } from "@/lib/home";
import AuthFrame from "../AuthFrame";
import LoginForm from "./LoginForm";
export const metadata = { title: "Masuk" };
export default async function Login({ searchParams }: { searchParams: { next?: string; daftar?: string } }) {
  const s = await activeSession(), next = safeNext(searchParams.next);
  if (s) redirect(next ?? homeOf(s.role));
  // Tombol akun contoh hanya muncul bila DEMO_LOGIN="true" (untuk peragaan). Password-nya ikut terkirim ke browser, jadi jangan dinyalakan di server yang berisi data sungguhan.
  return <AuthFrame><LoginForm next={next} register={!!searchParams.daftar} demo={process.env.DEMO_LOGIN === "true" ? process.env.SEED_DEMO_PASSWORD || "Password123!" : null} /></AuthFrame>;
}
