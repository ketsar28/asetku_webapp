import { randomUUID } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { route, ApiError } from "@/lib/api";
import { isUploadKind, UPLOAD_DIR } from "@/lib/uploads";
/** Upload gambar (JPG/PNG/WebP, maks 3 MB). Tipe file diperiksa dari isi file, bukan dari nama. */
export const POST = route(["admin", "staff", "finance", "user", "employee"], async (s, req: Request) => {
  if (Number(req.headers.get("content-length") ?? 0) > 3.5 * 1024 * 1024) throw new ApiError(413, "Ukuran file maksimal 3 MB");
  const kind = new URL(req.url).searchParams.get("kind");
  if (!isUploadKind(kind)) throw new ApiError(400, "Jenis upload tidak valid");
  if ((s!.role === "employee" && kind !== "claims") || (s!.role === "finance" && kind !== "receipts") || (kind === "claims" && ![ "admin", "employee" ].includes(s!.role)) || (kind === "assets" && s!.role === "user") || (kind === "employees" && s!.role !== "admin") || (kind === "receipts" && !["admin", "finance"].includes(s!.role))) throw new ApiError(403, "Akses ditolak");
  const f = (await req.formData()).get("file");
  if (!(f instanceof File)) throw new ApiError(400, "File tidak ditemukan");
  if (f.size > 3 * 1024 * 1024) throw new ApiError(400, "Ukuran file maksimal 3 MB");
  const b = Buffer.from(await f.arrayBuffer());
  const sig = (h: string, o = 0) => b.subarray(o, o + h.length / 2).equals(Buffer.from(h, "hex")); // cek magic bytes lengkap
  const ext = sig("ffd8ff") ? "jpg" : sig("89504e470d0a1a0a") ? "png" : sig("52494646") && sig("57454250", 8) ? "webp" : null;
  if (!ext) throw new ApiError(400, "Format harus JPG, PNG, atau WebP");
  const name = `${randomUUID()}.${ext}`, dir = path.join(UPLOAD_DIR, kind!);
  await mkdir(dir, { recursive: true }); await writeFile(path.join(dir, name), b);
  return { url: `/api/files/${kind}/${name}` };
});
