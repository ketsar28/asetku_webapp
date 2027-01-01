import assert from "node:assert/strict";
import test from "node:test";
import { depr } from "../src/lib/depreciation";
import { calcPay, terbilang } from "../src/lib/payroll";
import { charges, due, saleCharges } from "../src/lib/pricing";

test("sewa: PPN efektif 11% dari biaya sewa", () => {
  assert.deepEqual(charges(1_000_000, false), { rent: 1_000_000, insurance: 0, vat: 110_000, total: 1_110_000 });
});
test("sewa: asuransi 10% dan tidak dikenai PPN", () => {
  assert.deepEqual(charges(1_000_000, true), { rent: 1_000_000, insurance: 100_000, vat: 110_000, total: 1_210_000 });
});
test("sewa: asuransi minimal Rp 5.000", () => assert.equal(charges(20_000, true).insurance, 5_000));
test("sewa gratis tidak menimbulkan tagihan", () => assert.equal(charges(0, true).total, 0));
test("pembelian: asuransi 2% dengan batas minimum", () => {
  assert.equal(saleCharges(10_000_000, true).insurance, 200_000);
  assert.equal(saleCharges(50_000, true).insurance, 5_000);
  assert.equal(saleCharges(10_000_000, false).total, 11_100_000);
});
test("tagihan memakai total, data lama memakai biaya sewa", () => {
  assert.equal(due({ totalAmount: "111000", rentalFee: "100000" }), 111_000);
  assert.equal(due({ totalAmount: null, rentalFee: "100000" }), 100_000);
});
test("gaji: bonus KPI, lembur, dan potongan BPJS", () => {
  assert.deepEqual(calcPay({ base: 5_000_000, allowance: 500_000, kpiScore: 92, overtime: 200_000, otherDeduction: 50_000 }), { kpiBonus: 500_000, bpjs: 150_000, net: 6_000_000 });
  assert.equal(calcPay({ base: 5_000_000, allowance: 0, kpiScore: 59 }).kpiBonus, 0);
});
test("penyusutan garis lurus berhenti di umur pakai", () => {
  const d = depr(48_000_000, new Date("2020-01-01T00:00:00+07:00"), 48, new Date("2027-01-01T00:00:00+07:00"));
  assert.equal(Math.round(d.acc), 48_000_000); assert.equal(Math.round(d.book), 0);
});
test("terbilang", () => {
  assert.equal(terbilang(0), "nol"); assert.equal(terbilang(1_500_000), "satu juta lima ratus ribu"); assert.equal(terbilang(1_115), "seribu seratus lima belas");
});
