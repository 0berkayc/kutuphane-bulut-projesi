import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getRecommendations } from "@/lib/recommendations";
import BookCard from "@/components/BookCard";

const primary = "rounded-md bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900";
const secondary = "rounded-md border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-100";
const grid = "mt-4 grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-6";

export default async function Home() {
  const user = await getCurrentUser();
  // Öneriler yalnızca üyeler için; admin ödünç almaz
  const recs = user?.role === "USER" ? await getRecommendations(user.id) : null;

  return (
    <div className="space-y-12">
      <div className="pt-4">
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

      {recs && recs.personalized.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold">Senin için önerilenler</h2>
          <p className="mt-1 text-sm text-stone-500">Daha önce okuduğun türlere göre seçildi.</p>
          <ul className={grid}>
            {recs.personalized.map((r) => (
              <BookCard key={r.book.id} {...r} />
            ))}
          </ul>
        </section>
      )}

      {recs && recs.popular.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold">En çok ödünç alınanlar</h2>
          {recs.personalized.length === 0 && (
            <p className="mt-1 text-sm text-stone-500">
              Henüz okuma geçmişin yok. Kitap ödünç aldıkça sana özel öneriler de burada görünecek.
            </p>
          )}
          <ul className={grid}>
            {recs.popular.map((r) => (
              <BookCard key={r.book.id} {...r} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
