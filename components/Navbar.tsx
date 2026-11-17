import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import NavLink from "./NavLink";

// Rafta üç kitap: sitenin işareti
function Mark() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className="h-7 w-7 shrink-0">
      <rect x="5" y="8" width="6" height="18" rx="1" className="fill-coffee-800" />
      <rect x="12" y="5" width="6" height="21" rx="1" className="fill-coffee-400" />
      <rect x="19.5" y="9.5" width="6" height="16.5" rx="1" transform="rotate(-11 22.5 26)" className="fill-sage-700" />
      <rect x="3" y="26" width="26" height="2.5" rx="1" className="fill-coffee-900" />
    </svg>
  );
}

export default async function Navbar() {
  const user = await getCurrentUser();

  return (
    <header className="sticky top-0 z-30 border-b border-sand-200 bg-sand-50/90 backdrop-blur">
      <nav className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-7">
          <Link href="/" className="flex items-center gap-2">
            <Mark />
            <span className="font-serif text-lg font-semibold text-coffee-900">Kütüphane</span>
          </Link>
          {user && (
            <div className="flex items-center gap-5">
              <NavLink href="/books">Kitaplar</NavLink>
              <NavLink href="/profile">Profilim</NavLink>
              {user.role === "ADMIN" && <NavLink href="/admin">Yönetim</NavLink>}
            </div>
          )}
        </div>

        <div className="flex items-center gap-4">
          {user ? (
            <>
              <span className="hidden text-sm text-sand-500 sm:inline">{user.name}</span>
              <form action={logout}>
                <button
                  type="submit"
                  className="rounded-full border border-sand-300 px-3.5 py-1.5 text-sm text-sand-700 hover:bg-sand-100"
                >
                  Çıkış
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="text-sm text-sand-700 hover:text-coffee-800">
                Giriş
              </Link>
              <Link
                href="/register"
                className="rounded-full bg-coffee-800 px-4 py-1.5 text-sm font-medium text-coffee-50 hover:bg-coffee-900"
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
