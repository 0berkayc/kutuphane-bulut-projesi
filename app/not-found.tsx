import Link from "next/link";
import ErrorView, { primaryAction, secondaryAction } from "@/components/ErrorView";

export default function NotFound() {
  return (
    <ErrorView
      code="404"
      title="Sayfa bulunamadı"
      message="Aradığın sayfa taşınmış, silinmiş ya da adresi yanlış yazılmış olabilir."
    >
      <Link href="/" className={primaryAction}>Ana sayfa</Link>
      <Link href="/books" className={secondaryAction}>Kitaplar</Link>
    </ErrorView>
  );
}
