// Backup database MySQL: npm run db:backup   (butuh mysqldump terpasang; jalankan terjadwal dengan cron/Task Scheduler)
import { spawnSync } from "child_process";
import fs from "fs";
import path from "path";
const raw = process.env.DATABASE_URL;
if (!raw) { console.error("DATABASE_URL belum diatur di .env"); process.exit(1); }
const u = new URL(raw), db = u.pathname.replace(/^\//, ""), dir = path.join(process.cwd(), "backups"), keep = Number(process.env.BACKUP_KEEP ?? 14);
fs.mkdirSync(dir, { recursive: true });
/** mysqldump sering tidak ada di PATH Windows, jadi lokasi pemasangan yang umum (Laragon, MySQL Server) ikut dicari. */
function findDump() {
  if (process.env.MYSQLDUMP_PATH) return process.env.MYSQLDUMP_PATH;
  if (process.platform !== "win32") return "mysqldump";
  for (const base of ["C:/laragon/bin/mysql", "C:/Program Files/MySQL"]) {
    if (!fs.existsSync(base)) continue;
    for (const v of fs.readdirSync(base).sort().reverse()) { const f = path.join(base, v, "bin", "mysqldump.exe"); if (fs.existsSync(f)) return f; }
  }
  return "mysqldump";
}
const stamp = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 12), file = path.join(dir, `asetku-${stamp}.sql`), out = fs.openSync(file, "w");
const r = spawnSync(findDump(), ["--single-transaction", "--no-tablespaces", "--routines", "-h", u.hostname, "-P", u.port || "3306", "-u", decodeURIComponent(u.username), db],
  { env: { ...process.env, MYSQL_PWD: decodeURIComponent(u.password) }, stdio: ["ignore", out, "inherit"] });
fs.closeSync(out);
if (r.error || r.status !== 0) { fs.rmSync(file, { force: true }); console.error("Backup gagal. Pastikan mysqldump terpasang (atau isi MYSQLDUMP_PATH di .env) dan DATABASE_URL benar."); process.exit(1); }
console.log(`Backup tersimpan: ${path.relative(process.cwd(), file)}`);
const old = fs.readdirSync(dir).filter((f) => /^asetku-.*\.sql$/.test(f)).sort().reverse().slice(keep);
for (const f of old) { fs.rmSync(path.join(dir, f)); console.log(`Hapus backup lama: ${f}`); }
