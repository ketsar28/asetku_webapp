"use client";
import { useRouter } from "next/navigation";
import { Icon } from "./icons";
export default function BackButton({ label = "Kembali" }: { label?: string }) { const r = useRouter(); return <button className="btn-ghost" onClick={() => (history.length > 1 ? r.back() : r.push("/"))}><Icon n="back" s={18} />{label}</button>; }
