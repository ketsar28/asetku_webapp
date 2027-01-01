"use client";
// Data pengguna yang sedang login, diisi layout dari server. Halaman tidak perlu memanggil /api/me lagi.
import { createContext, useContext } from "react";
export type Me = { id: number; name: string; role: "admin" | "staff" | "finance" | "user" | "employee" };
const Ctx = createContext<Me | null>(null);
export const SessionProvider = ({ me, children }: { me: Me | null; children: React.ReactNode }) => <Ctx.Provider value={me}>{children}</Ctx.Provider>;
export const useMe = () => useContext(Ctx);
