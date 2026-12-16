"use client";
import { TopNav } from "./nav";
const ITEMS: [string, string, string, string?][] = [["/portal", "Beranda", "home"], ["/catalog", "Sewa Aset", "grid", "Sewa"], ["/loans", "Sewa Saya", "swap", "Sewaku"], ["/purchases", "Beli Saya", "cart", "Belanja"], ["/wallet", "Dompet", "wallet"], ["/profile", "Profil", "user"]];
export default function TenantNav({ name }: { name: string }) {
  return <TopNav name={name} role="user" items={ITEMS} />;
}
