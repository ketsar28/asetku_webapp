import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { activeSession } from "@/lib/api";
import { FINE_PER_DAY } from "@/lib/pricing";
import { docNo } from "@/lib/docno";
import { esc, htmlPage, tglWIB as dt } from "@/lib/html";
import { alamat } from "@/lib/alamat";
const KONDISI: Record<string, string> = { good: "Baik", damaged: "Rusak", maintenance: "Perlu perawatan" };
const page = (b: string, st = 200) => htmlPage("Berita Acara", b, st);
/** Berita acara serah terima / pengembalian aset, siap cetak untuk ditandatangani. */
export async function GET(req: Request, { params }: { params: { id: string } }) {
  const s = await activeSession(); if (!s) return NextResponse.redirect(alamat(req, "/login"));
  const l = await prisma.loanRequest.findUnique({ where: { id: Number(params.id) }, include: { asset: { include: { category: true } }, user: { select: { name: true, phone: true, email: true } } } });
  if (!l || (!["admin", "staff"].includes(s.role) && l.userId !== s.id)) return page("<p>Berita acara tidak ditemukan.</p>", 404);
  const specs = (l.asset.specs ?? "").split("\n").filter(Boolean).map((x) => `<li>${esc(x)}</li>`).join("") || "<li>-</li>";
  const all = !!new URL(req.url).searchParams.get("all") && !!l.groupNo;
  const list = all ? await prisma.loanRequest.findMany({ where: { groupNo: l.groupNo, userId: l.userId, status: { in: ["approved", "on_loan", "overdue", "returned"] } }, include: { asset: { include: { category: true } } }, orderBy: { id: "asc" } }) : [l];
  const returned = list.every((x) => x.status === "returned"), fine = FINE_PER_DAY;
  const blocks = list.map((x) => `<p style="margin:14px 0 6px;font-weight:700">Data aset${list.length > 1 ? ` ${list.indexOf(x) + 1}/${list.length}` : ""}</p><table><tr><td class="l">Kode / nama</td><td>${esc(x.asset.assetCode)} — ${esc(x.asset.name)}</td></tr><tr><td class="l">Kategori</td><td>${esc(x.asset.category.name)}</td></tr><tr><td class="l">Merek / model / no. seri</td><td>${esc([x.asset.brand, x.asset.model, x.asset.serialNumber].filter((v) => v && v !== "-").join(" / ") || "-")}</td></tr><tr><td class="l">Lokasi</td><td>${esc(x.asset.location ?? "-")}</td></tr><tr><td class="l">Kondisi saat ini</td><td>${esc(KONDISI[x.asset.condition] ?? x.asset.condition)}</td></tr></table><p style="margin:8px 0 4px;font-weight:700">Spesifikasi & kelengkapan</p><ul style="margin:0;padding-left:18px">${(x.asset.specs ?? "").split("\n").filter(Boolean).map((t) => `<li>${esc(t)}</li>`).join("") || "<li>-</li>"}</ul><p style="margin:8px 0 0">Pemeriksaan: ☐ Baik, lengkap &nbsp; ☐ Ada catatan: ______________________</p>`).join("");
  return page(`<style>.k{max-width:680px;margin:auto;background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:24px;font-size:14px}table{width:100%;border-collapse:collapse}td{padding:4px 0;vertical-align:top}.l{width:34%;color:#64748b}.btn{background:#078A4B;color:#fff;border:0;border-radius:8px;padding:10px 18px;font-weight:700;cursor:pointer;margin:0 auto 12px;display:block}.sg{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:36px;text-align:center;font-size:12px}.sg div{border-top:1px solid #1f2937;padding-top:4px;margin-top:56px}@media print{body{background:#fff!important;padding:0!important}.btn{display:none}.k{border:0}}</style>
<button class="btn" onclick="print()">Cetak / simpan PDF</button><div class="k">
<div style="display:flex;align-items:center;gap:12px;border-bottom:2px solid #14342F;padding-bottom:10px"><img src="/logo.png" alt="" style="height:52px"><div><b style="font-size:16px">AsetKu Corporate</b><br><span style="font-size:12px;color:#64748b">Berita Acara ${returned ? "Pengembalian" : "Serah Terima"} Aset • No. ${docNo("BAST", "LN", list[0].id, l.actualReturnDate ?? l.startDate)}</span><br><span style="font-size:11px;color:#94a3b8">Ref. pesanan ${esc(all ? l.groupNo : l.requestNumber)}</span></div></div>
<p style="margin:14px 0 6px;font-weight:700">Data penyewa</p><table><tr><td class="l">Nama</td><td>${esc(l.user.name)}</td></tr><tr><td class="l">Telepon / email</td><td>${esc(l.user.phone ?? "-")} / ${esc(l.user.email)}</td></tr></table>
${blocks}
<p style="margin:14px 0 6px;font-weight:700">Masa sewa</p><table><tr><td class="l">Mulai</td><td>${dt(l.startDate)}</td></tr><tr><td class="l">Batas kembali</td><td>${dt(l.expectedReturnDate)}</td></tr>${l.actualReturnDate ? `<tr><td class="l">Dikembalikan</td><td>${dt(l.actualReturnDate)}</td></tr>` : ""}</table>
<p style="font-size:12px;color:#475569;margin-top:12px">Penyewa bertanggung jawab atas aset selama masa sewa. Keterlambatan dikenai denda Rp ${fine.toLocaleString("id-ID")} per hari, dan kerusakan atau kehilangan dikenai penggantian sesuai syarat dan ketentuan yang disetujui saat pemesanan${l.insurance ? " (pesanan ini memakai asuransi barang)" : ""}.</p>
<div class="sg"><div>Penyewa<br>${esc(l.user.name)}</div><div>Petugas AsetKu</div></div></div>`);
}
