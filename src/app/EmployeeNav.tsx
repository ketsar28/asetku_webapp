"use client";
import { TopNav } from "./nav";
const ITEMS: [string, string, string, string?][] = [["/overtime", "Input Lembur", "clock", "Lembur"], ["/reimburse", "Reimburse", "receipt"], ["/maintenance", "Perawatan Aset", "wrench", "Perawatan"], ["/profile", "Profil", "user"]];
export default function EmployeeNav({ name }: { name: string }) {
  return <TopNav name={name} role="employee" items={ITEMS} />;
}
