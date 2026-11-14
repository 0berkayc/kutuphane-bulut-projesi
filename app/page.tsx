import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";

const primary = "rounded-md bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900";
const secondary = "rounded-md border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-100";

export default async function Home() {
  const user = await getCurrentUser();

  return (
    <div className="py-12">
      <h1 className="text-3xl font-semibold">Kütüphane Ödünç Takip Sistemi</h1>
      <p className="mt-3 max-w-xl text-stone-600">
        Kitapları ara, müsait nüshayı ödünç al, iade tarihini takip et.
      </p>
      <div className="mt-6 flex gap-3">
        {user ? (
          <>
            <Link href="/books" className={primary}>Kitaplara göz at</Link>
            {user.role === "ADMIN" && <Link href="/admin" className={secondary}>Yönetim paneli</Link>}
          </>
        ) : (
          <>
            <Link href="/login" className={primary}>Giriş yap</Link>
            <Link href="/register" className={secondary}>Kayıt ol</Link>
          </>
        )}
      </div>
    </div>
  );
}
