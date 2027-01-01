// Nomor dokumen resmi, mis. BAST/ASETKU/2027/I/LN-0012. MURNI: tanpa import selain helper periode.
import { periodOf } from "./period";
const ROMAWI = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
/** `jenis`: BAST (berita acara) atau KW (kwitansi). `kode`: LN (sewa) atau PB (pembelian). Tahun & bulan mengikuti tanggal dokumen (WIB). */
export function docNo(jenis: "BAST" | "KW", kode: "LN" | "PB", id: number, tanggal: Date) {
  const [y, m] = periodOf(tanggal).split("-");
  return `${jenis}/ASETKU/${y}/${ROMAWI[Number(m) - 1]}/${kode}-${String(id).padStart(4, "0")}`;
}
