const DAY = 86400;
const cache = (days) => [{ key: "Cache-Control", value: `public, max-age=${days * DAY}, stale-while-revalidate=${30 * DAY}` }];

module.exports = {
  // Folder hasil build bisa dipindah (NEXT_DIST_DIR) supaya build baru tidak mengganggu versi yang sedang berjalan.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  // `npm run typecheck` memeriksa tipe lebih cepat; SKIP_TYPECHECK=1 melewatkan pemeriksaan kedua di dalam build.
  typescript: { ignoreBuildErrors: process.env.SKIP_TYPECHECK === "1" },
  experimental: { serverComponentsExternalPackages: ["exceljs"] },
  // Alamat yang sering diketik manual diarahkan ke halaman yang benar, bukan ke 404.
  async redirects() {
    const to = (source, destination) => ({ source, destination, permanent: false });
    return [
      to("/home", "/"), to("/beranda", "/"), to("/index", "/"),
      to("/masuk", "/login"), to("/signin", "/login"), to("/daftar", "/login?daftar=1"), to("/register", "/login?daftar=1"), to("/signup", "/login?daftar=1"),
      to("/lupa-password", "/forgot"), to("/forgot-password", "/forgot"), to("/reset-password", "/reset"),
      to("/admin", "/dashboard"), to("/katalog", "/catalog"), to("/aset", "/assets"), to("/sewa", "/loans"), to("/pembelian", "/purchases"), to("/dompet", "/wallet"),
      to("/keuangan", "/finance"), to("/karyawan", "/employees"), to("/penggajian", "/payroll"), to("/lembur", "/overtime"), to("/profil", "/profile"),
      to("/bantuan", "/help"), to("/faq", "/help"), to("/notifikasi", "/notifications"), to("/syarat-ketentuan", "/terms"),
    ];
  },
  async headers() {
    return [
      { source: "/(.*)", headers: [
        { key: "X-Content-Type-Options", value: "nosniff" }, { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
      ] },
      { source: "/img/:path*", headers: cache(30) }, { source: "/brand/:path*", headers: cache(30) }, { source: "/icons/:path*", headers: cache(30) }, { source: "/logo.png", headers: cache(7) },
    ];
  },
};
