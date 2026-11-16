import Link from "next/link";
import { requireUser } from "@/lib/auth";
import PasswordForm from "@/components/PasswordForm";

export const metadata = { title: "Şifre değiştir" };

export default async function PasswordPage() {
  await requireUser();

  return (
    <div className="max-w-sm">
      <Link href="/profile" className="text-sm text-stone-600 hover:text-emerald-800">
        ← Profilim
      </Link>
      <h1 className="mt-3 text-2xl font-semibold">Şifre değiştir</h1>
      <p className="mt-1 text-sm text-stone-600">
        Şifreni değiştirdiğinde diğer cihazlardaki oturumların kapanır.
      </p>
      <div className="mt-6">
        <PasswordForm />
      </div>
    </div>
  );
}
