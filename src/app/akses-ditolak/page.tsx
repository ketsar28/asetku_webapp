import BackButton from "../BackButton";
import StatusPage from "../StatusPage";
export const metadata = { title: "Akses ditolak" };
export default function Denied({ searchParams }: { searchParams: { dari?: string } }) {
  const dari = /^\/[a-z0-9/-]{1,60}$/i.test(searchParams.dari ?? "") ? searchParams.dari : null;
  return <StatusPage code="403" icon="lock" title="Halaman ini bukan untuk peranmu" text={<>{dari && <><code className="rounded bg-white px-1.5 py-0.5">{dari}</code> hanya bisa dibuka oleh peran tertentu. </>}Kalau kamu memang membutuhkannya, minta admin mengubah peran akunmu.</>}><BackButton /></StatusPage>;
}
