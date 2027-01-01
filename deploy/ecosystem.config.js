// Konfigurasi PM2. Jalankan dari folder project: pm2 start deploy/ecosystem.config.js
// Port 3600 dan alamat 127.0.0.1 dipilih agar tidak bentrok dengan aplikasi lain di server yang sama,
// dan agar aplikasi hanya bisa dibuka lewat Nginx (HTTPS).
const path = require("path");

module.exports = {
  apps: [{
    name: "asetku",
    cwd: path.join(__dirname, ".."),
    script: "node_modules/next/dist/bin/next",
    args: `start -H 127.0.0.1 -p ${process.env.PORT || 3600}`,
    env: { NODE_ENV: "production", TZ: "Asia/Jakarta" },
    max_memory_restart: "700M",
    autorestart: true,
    time: true,
  }],
};
