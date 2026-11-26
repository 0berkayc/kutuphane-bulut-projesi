"use client";

import "./globals.css";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="tr">
      <body className="flex min-h-screen items-center justify-center bg-sand-50 px-4 text-sand-900">
        <div className="max-w-md text-center">
          <p className="text-6xl font-semibold text-coffee-800">500</p>
          <h1 className="mt-4 text-2xl font-semibold">Sistem şu an kullanılamıyor</h1>
          <p className="mt-2 text-sand-600">
            Beklenmedik bir sorun oluştu. Birkaç dakika sonra tekrar dene.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={reset}
              className="rounded-full bg-coffee-800 px-4 py-2 text-sm font-medium text-coffee-50 hover:bg-coffee-900"
            >
              Tekrar dene
            </button>
            {/* Kök düzen çöktüğünde çalışır; tam sayfa yenilemesi için bilerek <a> kullanılır */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="rounded-full border border-sand-300 px-4 py-2 text-sm font-medium hover:bg-sand-100">
              Ana sayfa
            </a>
          </div>
          {error.digest && <p className="mt-6 text-xs text-sand-400">Hata kodu: {error.digest}</p>}
        </div>
      </body>
    </html>
  );
}
