// Membuat PDF dari docs/panduan/src/*.html dan docs/laporan/uas/src/*.html memakai Chrome / Edge headless.
// Jalankan dari root project:  node docs/panduan/build-pdf.mjs
import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import { pathToFileURL } from "url";

const dir = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
const browsers = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].filter(Boolean);
const bin = browsers.find((b) => fs.existsSync(b));
if (!bin) { console.error("Chrome/Edge tidak ditemukan. Set CHROME_PATH ke lokasi chrome.exe."); process.exit(1); }

for (const tujuan of [dir, path.join(dir, "../laporan/uas")]) {
  const src = path.join(tujuan, "src");
  for (const f of fs.readdirSync(src).filter((x) => x.endsWith(".html"))) {
    const out = path.join(tujuan, f.replace(/\.html$/, ".pdf"));
    execFileSync(bin, ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--virtual-time-budget=5000",
      `--print-to-pdf=${out}`, pathToFileURL(path.join(src, f)).href], { stdio: "ignore" });
    console.log("✓", path.relative(process.cwd(), out));
  }
}
