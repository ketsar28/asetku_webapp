import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
export type Session = { id: number; role: "admin" | "staff" | "finance" | "user" | "employee"; name: string };
const key = () => new TextEncoder().encode(process.env.JWT_SECRET!);
const PLACEHOLDER = "ganti-dengan-string-acak-minimal-32-karakter";
let warned = false;
/** Tolak JWT_SECRET kosong/pendek/placeholder: di production gagal keras, di development cukup peringatan. */
function checkSecret() {
  const k = process.env.JWT_SECRET ?? "";
  if (k.length >= 32 && k !== PLACEHOLDER) return;
  const msg = "JWT_SECRET tidak aman: wajib diisi, minimal 32 karakter, dan bukan nilai contoh dari .env.example.";
  if (process.env.NODE_ENV === "production") throw new Error(msg);
  if (!warned) { warned = true; console.warn(`
!!! PERINGATAN KEAMANAN: ${msg} (diizinkan hanya di development) !!!
`); }
}
if (process.env.NODE_ENV !== "production") checkSecret(); // peringatan saat start; di production dicek saat tanda tangan token (agar `next build` tidak gagal)
export const signToken = (s: Session) => {
  checkSecret();
  return new SignJWT({ ...s }).setProtectedHeader({ alg: "HS256" }).setExpirationTime("8h").sign(key());
};
export async function getSession(): Promise<Session | null> {
  const t = cookies().get("token")?.value;
  if (!t) return null;
  try { return (await jwtVerify(t, key())).payload as unknown as Session; } catch { return null; }
}
