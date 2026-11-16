import Link from "next/link";
import ErrorView, { primaryAction } from "@/components/ErrorView";

export default function BookNotFound() {
  return (
    <ErrorView code="404" title="Kitap bulunamadı" message="Bu adreste bir kitap yok. Kitap kaldırılmış olabilir.">
      <Link href="/books" className={primaryAction}>Tüm kitaplar</Link>
    </ErrorView>
  );
}
