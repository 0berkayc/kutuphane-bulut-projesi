import { notFound } from "next/navigation";

// Hata sayfasını denemek için. Varsayılan olarak kapalıdır (404 döner).
// Açmak için .env dosyasına ENABLE_ERROR_TEST=true yaz. Proje bitince bu klasör silinebilir.
export default function ErrorTestPage() {
  if (process.env.ENABLE_ERROR_TEST !== "true") notFound();
  throw new Error("Deneme hatası: 500 sayfasını test etmek için kasıtlı olarak fırlatıldı.");
}
