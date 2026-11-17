import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import LoginForm from "@/components/LoginForm";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.role === "ADMIN" ? "/admin" : "/books");

  return (
    <div className="mx-auto mt-4 max-w-sm rounded-2xl border border-sand-200 bg-paper p-8 shadow-[0_18px_40px_-28px_rgba(54,34,26,0.45)]">
      <h1 className="mb-6 text-2xl font-semibold">Giriş yap</h1>
      <LoginForm />
      <p className="mt-4 text-sm text-sand-600">
        Hesabın yok mu?{" "}
        <Link href="/register" className="text-coffee-800 underline">Kayıt ol</Link>
      </p>
    </div>
  );
}
