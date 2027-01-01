// Foto bawaan per jenis aset (public/img/foto, lisensi CC0 / public domain — lihat public/img/foto/SUMBER.md).
// Jenis = nama aset tanpa nomor urut di belakang, mis. "Laptop 3" -> "Laptop".
const TYPES = ["Gedung Serbaguna", "Aula Utama", "Ruang Rapat", "Ruang Seminar", "Ruang Kelas", "Ruang Workshop", "Gedung Pertemuan",
  "Lapangan Futsal", "Lapangan Badminton", "Lapangan Basket", "Lapangan Tenis", "Lapangan Voli", "Lapangan Mini Soccer",
  "Laptop", "Proyektor", "Kamera DSLR", "Tablet", "Printer", "Drone", "Monitor", "Kamera Mirrorless",
  "Mobil Avanza", "Minibus Hiace", "Motor Operasional", "Pickup Box", "Bus Mini", "Mobil Innova",
  "Meja Lipat", "Kursi Lipat", "Tenda Event", "Panggung Portable", "Sofa Tamu", "Meja Rapat", "Kursi Seminar",
  "Sound System", "Mikrofon Wireless", "Layar Proyektor", "Lighting Panggung", "Kamera Siaran", "Mixer Audio", "Speaker Aktif",
  "Whiteboard", "Flipchart", "Podium", "Laser Pointer", "Papan Display", "Standing Banner"] as const;

export const PHOTO_TYPES: readonly string[] = TYPES;
export const photoPath = (type: string) => `/img/foto/${type.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.jpg`;
/** Versi ringan (WebP, sisi terpanjang 560 px) untuk kartu & daftar. Foto unggahan admin dipakai apa adanya. */
export const thumb = (url?: string | null) => url?.replace(/^\/img\/foto\/([a-z0-9-]+)\.jpg$/, "/img/foto/kecil/$1.webp") ?? "";
/** Foto bawaan untuk nama aset, atau null kalau jenisnya tidak dikenal. */
export function assetPhoto(name: string): string | null {
  const type = name.replace(/\s+\d+$/, "").trim();
  return TYPES.includes(type as (typeof TYPES)[number]) ? photoPath(type) : null;
}
