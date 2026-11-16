import Link from "next/link";
import ErrorView, { primaryAction } from "@/components/ErrorView";

export const metadata = { title: "Erişim engellendi" };

export default function ForbiddenPage() {
  return (
    <ErrorView
      code="403"
      title="Bu sayfaya erişim yetkin yok"
      message="Bu bölüm yalnızca kütüphane yöneticilerine açık."
    >
      <Link href="/" className={primaryAction}>Ana sayfa</Link>
    </ErrorView>
  );
}
