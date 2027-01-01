/** Alamat lengkap untuk pengalihan. Di belakang Nginx, req.url berisi alamat internal (localhost:3600), jadi host diambil dari header. */
export function alamat(req: Request, ke: string) {
  const asal = new URL(req.url), host = req.headers.get("host") ?? asal.host;
  return new URL(ke, `${req.headers.get("x-forwarded-proto") ?? asal.protocol.replace(":", "")}://${host}`);
}
