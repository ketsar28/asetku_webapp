import assert from "node:assert/strict";
import test from "node:test";
import { docNo } from "../src/lib/docno";
import { lateDays } from "../src/lib/loan";
import { hoursBetween, isTime, overlap, overtimePay } from "../src/lib/overtime";
import { monthStart, parseDayEnd, periodOf } from "../src/lib/period";

test("periode mengikuti WIB, bukan jam server", () => {
  assert.equal(periodOf(new Date("2026-12-31T16:59:59Z")), "2026-12"); // 23.59 WIB
  assert.equal(periodOf(new Date("2026-12-31T17:00:00Z")), "2027-01"); // 00.00 WIB
});
test("awal bulan melewati pergantian tahun", () => {
  assert.equal(periodOf(monthStart("2027-01", -1)), "2026-12");
  assert.equal(periodOf(monthStart("2026-11", 14)), "2028-01");
});
test("akhir hari masih di tanggal yang sama", () => assert.equal(parseDayEnd("2027-01-31").toISOString(), "2027-01-31T16:59:59.999Z"));
test("nomor dokumen memuat tahun dan bulan romawi", () => {
  assert.equal(docNo("BAST", "LN", 12, new Date("2027-01-15T03:00:00Z")), "BAST/ASETKU/2027/I/LN-0012");
  assert.equal(docNo("KW", "PB", 12345, new Date("2026-12-31T17:00:00Z")), "KW/ASETKU/2027/I/PB-12345");
});
test("denda: tepat waktu sampai hari terakhir berakhir, lalu dihitung per hari", () => {
  const akhir = new Date("2027-01-10T00:00:00Z");
  assert.equal(lateDays(akhir, new Date("2027-01-10T10:00:00Z")), 0);
  assert.equal(lateDays(akhir, new Date("2027-01-10T17:00:01Z")), 1);
  assert.equal(lateDays(akhir, new Date("2027-01-12T17:00:00Z")), 2);
});
test("lembur: jam, lintas tengah malam, dan bentrok", () => {
  assert.equal(hoursBetween("18:00", "21:30"), 3.5); assert.equal(hoursBetween("22:00", "01:00"), 3);
  assert.equal(isTime("24:00"), false); assert.equal(isTime("08:05"), true);
  assert.equal(overlap(["18:00", "20:00"], ["19:00", "21:00"]), true); assert.equal(overlap(["18:00", "20:00"], ["20:00", "21:00"]), false);
});
test("upah lembur hari kerja: jam pertama 1,5x, berikutnya 2x upah per jam", () => {
  assert.equal(Math.round(overtimePay(1_730_000, 1, "workday")), 15_000); assert.equal(Math.round(overtimePay(1_730_000, 3, "workday")), 55_000);
});
