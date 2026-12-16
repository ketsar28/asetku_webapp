// Jenis & folder upload. MURNI (tanpa import): aman di-import halaman client.
export const UPLOAD_KINDS = ["assets", "proofs", "employees", "receipts", "claims"] as const;
export type UploadKind = (typeof UPLOAD_KINDS)[number];
export const isUploadKind = (k: unknown): k is UploadKind => (UPLOAD_KINDS as readonly unknown[]).includes(k);
/** Folder penyimpanan file upload (server). */
export const UPLOAD_DIR = process.env.UPLOAD_DIR ?? "uploads";
