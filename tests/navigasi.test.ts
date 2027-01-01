import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { photoPath, PHOTO_TYPES, thumb } from "../src/lib/asset-photo";
import { homeOf, safeNext } from "../src/lib/home";
import { groups } from "../src/app/nav";

test("halaman awal tiap peran", () => assert.deepEqual(["admin", "staff", "finance", "user", "employee"].map(homeOf), ["/dashboard", "/dashboard", "/finance", "/portal", "/overtime"]));
test("tujuan setelah masuk hanya alamat di dalam aplikasi", () => {
  assert.equal(safeNext("/loans?status=pending"), "/loans?status=pending");
  for (const v of ["https://contoh.com", "//contoh.com", "/\\contoh.com", "/login", "/api/me", "", null]) assert.equal(safeNext(v), null);
});
test("setiap menu punya halamannya", () => {
  for (const role of ["admin", "staff", "finance", "user", "employee"]) for (const [, items] of groups(role)) for (const [href] of items) assert.ok(fs.existsSync(`src/app${href}/page.tsx`), `${role}: ${href}`);
});
test("setiap jenis foto punya berkas asli dan versi kecil", () => {
  for (const t of PHOTO_TYPES) for (const p of [photoPath(t), thumb(photoPath(t))]) assert.ok(fs.existsSync(`public${p}`), p);
});
