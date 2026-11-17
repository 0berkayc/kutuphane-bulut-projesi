import type { Metadata } from "next";
import { Geist, Geist_Mono, Literata } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";

// Türkçe karakterler (ş, ğ, İ, ı) için latin-ext gerekli
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "latin-ext"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin", "latin-ext"],
});

// Başlıklar ve kitap adları için: uzun metin okumak üzere tasarlanmış serif
const literata = Literata({
  variable: "--font-literata",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "Kütüphane",
  description: "Bulut tabanlı kütüphane ödünç takip ve kitap öneri sistemi",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      className={`${geistSans.variable} ${geistMono.variable} ${literata.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-sand-50 text-sand-900">
        <Navbar />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">{children}</main>
        <footer className="border-t border-sand-200">
          <div className="mx-auto max-w-6xl px-4 py-6 text-xs text-sand-500 sm:px-6">
            Kütüphane Ödünç Takip ve Kitap Öneri Sistemi. TBL345 Bulut Bilişimde Sanallaştırma dersi projesi.
          </div>
        </footer>
      </body>
    </html>
  );
}
