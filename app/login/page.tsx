import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import LoginForm from "@/components/LoginForm";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.role === "ADMIN" ? "/admin" : "/books");

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="mb-6 text-2xl font-semibold">Giriş yap</h1>
      <LoginForm />
      <p className="mt-4 text-sm text-stone-600">
        Hesabın yok mu?{" "}
        <Link href="/register" className="text-emerald-800 underline">Kayıt ol</Link>
      </p>
    </div>
  );
}
