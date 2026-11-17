import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getRecommendations } from "@/lib/recommendations";
import BookCard from "@/components/BookCard";
import BookCover from "@/components/BookCover";

const primary = "rounded-full bg-coffee-800 px-5 py-2.5 text-sm font-medium text-coffee-50 hover:bg-coffee-900";
const secondary = "rounded-full border border-sand-300 px-5 py-2.5 text-sm font-medium text-sand-800 hover:bg-sand-100";
const grid = "mt-5 grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-6";

// Raftaki kitapların genişlikleri farklı: gerçek bir raf gibi görünsün
const SHELF = [
  { width: "w-[17%]", tilt: "" },
  { width: "w-[20%]", tilt: "" },
  { width: "w-[16%]", tilt: "-rotate-6 origin-bottom-right" },
  { width: "w-[19%]", tilt: "" },
  { width: "w-[17%]", tilt: "" },
];

export default async function Home() {
  const user = await getCurrentUser();
  // Öneriler yalnızca üyeler için; admin ödünç almaz
  const [recs, shelf] = await Promise.all([
    user?.role === "USER" ? getRecommendations(user.id) : null,
    prisma.book.findMany({
      take: SHELF.length,
      orderBy: { id: "asc" },
      select: { id: true, title: true, author: true, coverUrl: true, categoryId: true, category: { select: { name: true } } },
    }),
  ]);

  return (
    <div className="space-y-16">
      <section className="grid items-center gap-12 md:grid-cols-[1.1fr_1fr]">
        <div>
          <h1 className="max-w-md text-4xl font-semibold leading-[1.1] sm:text-5xl">Bugün ne okumak istersin?</h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-sand-700">
            Kataloğu tara, rafta kalan nüshayı ödünç al. İade tarihin ve okuduğun kitaplar profilinde seni bekler.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {user ? (
              <>
                <Link href="/books" className={primary}>Kitaplara göz at</Link>
                {user.role === "ADMIN" ? (
                  <Link href="/admin" className={secondary}>Yönetim paneli</Link>
                ) : (
                  <Link href="/profile" className={secondary}>Profilim</Link>
                )}
              </>
            ) : (
              <>
                <Link href="/login" className={primary}>Giriş yap</Link>
                <Link href="/register" className={secondary}>Kayıt ol</Link>
              </>
            )}
          </div>
        </div>

        {shelf.length > 0 && (
          <div aria-hidden className="mx-auto w-full max-w-md">
            <div className="flex items-end justify-center gap-[2%] px-[4%]">
              {shelf.map((book, i) => (
                <div key={book.id} className={`${SHELF[i].width} ${SHELF[i].tilt}`}>
                  <BookCover
                    title={book.title}
                    author={book.author}
                    coverUrl={book.coverUrl}
                    categoryId={book.categoryId}
                    categoryName={book.category.name}
                  />
                </div>
              ))}
            </div>
            <div className="h-3 rounded-sm bg-coffee-800 shadow-[0_10px_18px_-10px_rgba(54,34,26,0.7)]" />
            <div className="mx-[3%] h-2 rounded-b-sm bg-coffee-900/80" />
          </div>
        )}
      </section>

      {recs && recs.personalized.length > 0 && (
        <section>
          <h2 className="text-2xl font-semibold">Senin için önerilenler</h2>
          <p className="mt-1 text-sm text-sand-500">Daha önce okuduğun türlere göre seçildi.</p>
          <ul className={grid}>
            {recs.personalized.map((r) => (
              <BookCard key={r.book.id} {...r} />
            ))}
          </ul>
        </section>
      )}

      {recs && recs.popular.length > 0 && (
        <section>
          <h2 className="text-2xl font-semibold">En çok ödünç alınanlar</h2>
          {recs.personalized.length === 0 && (
            <p className="mt-1 text-sm text-sand-500">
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
