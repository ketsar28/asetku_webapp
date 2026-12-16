"use client";
// Tabel ber-class "cards-sm" tampil sebagai kartu di layar HP (CSS di globals.css).
// Komponen ini menyalin judul kolom (<th>) ke atribut data-label tiap <td> supaya label muncul di kartu.
import { useEffect } from "react";

function label() {
  document.querySelectorAll<HTMLTableElement>("table.cards-sm").forEach((t) => {
    const heads = [...t.querySelectorAll("thead th")].map((th) => th.textContent?.trim() ?? "");
    t.querySelectorAll<HTMLTableRowElement>(":scope > tbody > tr").forEach((tr) => {
      let i = 0;
      for (const td of [...tr.children] as HTMLTableCellElement[]) {
        const l = heads[i] ?? "";
        if (td.getAttribute("data-label") !== l) td.setAttribute("data-label", l);
        i += td.colSpan || 1;
      }
    });
  });
}

export default function TableCards() {
  useEffect(() => {
    label();
    let q = 0;
    const mo = new MutationObserver(() => { cancelAnimationFrame(q); q = requestAnimationFrame(label); });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { mo.disconnect(); cancelAnimationFrame(q); };
  }, []);
  return null;
}
