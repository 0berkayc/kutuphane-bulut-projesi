"use client";

import "./globals.css";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="tr">
      <body className="flex min-h-screen items-center justify-center bg-stone-50 px-4 text-stone-900">
        <div className="max-w-md text-center">
          <p className="text-6xl font-semibold text-emerald-800">500</p>
          <h1 className="mt-4 text-2xl font-semibold">Sistem şu an kullanılamıyor</h1>
          <p className="mt-2 text-stone-600">
            Beklenmedik bir sorun oluştu. Birkaç dakika sonra tekrar dene.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={reset}
              className="rounded-md bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900"
            >
              Tekrar dene
            </button>
            <a href="/" className="rounded-md border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-100">
              Ana sayfa
            </a>
          </div>
          {error.digest && <p className="mt-6 text-xs text-stone-400">Hata kodu: {error.digest}</p>}
        </div>
      </body>
    </html>
  );
}
