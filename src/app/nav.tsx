"use client";
// Navigasi bersama: menu per peran, label peran, dan tombol keluar.
import { confirmDialog } from "./dialog";

export const ROLE_LABEL: Record<string, string> = { admin: "Administrator", staff: "Staf Gudang", finance: "Keuangan", user: "Penyewa", employee: "Karyawan" };

export async function logout() {
  if (!(await confirmDialog({ title: "Keluar dari AsetKu?", message: "Kamu perlu login lagi untuk membuka aplikasi.", tone: "warning", confirmText: "Keluar", cancelText: "Tetap di sini" }))) return;
  await fetch("/api/auth/logout", { method: "POST" });
  location.href = "/login";
}

export type Item = [href: string, label: string, icon: string];
export type Group = [title: string, items: Item[]];
const AKUN: Item[] = [["/profile", "Profil & Keamanan", "user"], ["/help", "Bantuan", "help"]];
/** Menu tiap peran. Menu baru cukup ditambah di sini; sidebar dan pencarian cepat ikut memakainya. */
export function groups(role: string): Group[] {
  if (role === "finance") return [["Keuangan", [["/finance", "Laporan Keuangan", "chart"]]], ["Akun", AKUN]];
  if (role === "employee") return [["Pengajuan", [["/overtime", "Input Lembur", "clock"], ["/reimburse", "Reimburse", "receipt"]]], ["Pekerjaan", [["/maintenance", "Perawatan Aset", "wrench"]]], ["Akun", AKUN]];
  if (role === "user") return [["Menu", [["/portal", "Beranda", "home"], ["/catalog", "Katalog Aset", "grid"]]], ["Transaksi", [["/loans", "Sewa Saya", "swap"], ["/purchases", "Beli Saya", "cart"], ["/wallet", "Dompet", "wallet"]]], ["Akun", AKUN]];
  const g: Group[] = [
    ["Gudang", [["/dashboard", "Dashboard", "home"], ["/assets", "Kelola Aset", "box"], ["/maintenance", "Perawatan Aset", "wrench"], ["/stock-opname", "Stock Opname", "clipboard"]]],
    ["Transaksi", [["/catalog", "Katalog Aset", "grid"], ["/loans", "Sewa & Serah Terima", "swap"], ["/purchases", "Pesanan Pembelian", "cart"], ["/withdrawals", "Penarikan Saldo", "wallet"]]],
  ];
  if (role === "admin") {
    g.push(["SDM", [["/employees", "Karyawan", "users"], ["/payroll", "Penggajian", "cash"], ["/overtime", "Lembur Karyawan", "clock"], ["/reimburse", "Reimburse Karyawan", "receipt"]]]);
    g.push(["Keuangan", [["/finance", "Laporan Keuangan", "chart"], ["/users", "Akun Pengguna", "key"]]]);
  }
  return [...g, ["Akun", AKUN]];
}
