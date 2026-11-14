import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { logout } from "@/app/actions/auth";

const link = "text-sm text-stone-700 hover:text-emerald-800";

export default async function Navbar() {
  const user = await getCurrentUser();

  return (
    <header className="border-b border-stone-200 bg-white">
      <nav className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-6">
          <Link href="/" className="font-semibold text-emerald-900">Kütüphane</Link>
          {user && <Link href="/books" className={link}>Kitaplar</Link>}
          {user && <Link href="/profile" className={link}>Profilim</Link>}
          {user?.role === "ADMIN" && <Link href="/admin" className={link}>Yönetim</Link>}
        </div>
        <div className="flex items-center gap-4">
          {user ? (
            <>
              <span className="hidden text-sm text-stone-500 sm:inline">{user.name}</span>
              <form action={logout}>
                <button type="submit" className={link}>Çıkış</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className={link}>Giriş</Link>
              <Link
                href="/register"
                className="rounded-md bg-emerald-800 px-3 py-1.5 text-sm text-white hover:bg-emerald-900"
              >
                Kayıt ol
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
