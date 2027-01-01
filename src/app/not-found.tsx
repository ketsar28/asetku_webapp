import BackButton from "./BackButton";
import StatusPage from "./StatusPage";
export const metadata = { title: "Halaman tidak ditemukan" };
export default function NotFound() {
  return <StatusPage code="404" title="Halaman ini tidak ada" text="Alamatnya mungkin salah ketik atau halamannya sudah dipindah. Gunakan menu, atau tekan Ctrl + K untuk mencari."><BackButton /></StatusPage>;
}
