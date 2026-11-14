import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import RegisterForm from "@/components/RegisterForm";

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.role === "ADMIN" ? "/admin" : "/books");

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="mb-6 text-2xl font-semibold">Kayıt ol</h1>
      <RegisterForm />
      <p className="mt-4 text-sm text-stone-600">
        Zaten hesabın var mı?{" "}
        <Link href="/login" className="text-emerald-800 underline">Giriş yap</Link>
      </p>
    </div>
  );
}
