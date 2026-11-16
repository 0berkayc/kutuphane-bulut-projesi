"use client";

import { useEffect } from "react";
import Link from "next/link";
import ErrorView, { primaryAction, secondaryAction } from "@/components/ErrorView";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorView
      code="500"
      title="Bir şeyler ters gitti"
      message="İşlem sırasında beklenmedik bir hata oluştu. Lütfen tekrar dene. Sorun sürerse kütüphaneciye haber ver."
      detail={error.digest ? `Hata kodu: ${error.digest}` : undefined}
    >
      <button type="button" onClick={reset} className={primaryAction}>Tekrar dene</button>
      <Link href="/" className={secondaryAction}>Ana sayfa</Link>
    </ErrorView>
  );
}
