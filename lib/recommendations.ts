import { prisma } from "./prisma";
import { availability } from "./availability";

const activeLoan = { returnedAt: null, cancelledAt: null } as const;

export type Recommendation = {
  book: {
    id: number;
    title: string;
    author: string;
    coverUrl: string | null;
    categoryId: number;
    category: { name: string };
  };
  total: number;
  available: number;
  nextAvailable: Date | null;
  reason: string;
};

/**
 * Üyeye iki liste üretir:
 *  - personalized: okuma geçmişindeki türlere göre (içerik tabanlı öneri)
 *  - popular: en çok ödünç alınanlar (geçmişi olmayan yeni üyeler için de dolu kalır)
 * İkisi de üyenin daha önce ödünç aldığı kitapları dışarıda bırakır.
 */
export async function getRecommendations(userId: number, limit = 6) {
  const [history, popularityRows, candidates] = await Promise.all([
    // 1) Üyenin ödünç geçmişi (iptal edilenler hariç): hangi kitap, hangi tür
    prisma.loan.findMany({
      where: { userId, cancelledAt: null },
      select: { copy: { select: { bookId: true, book: { select: { categoryId: true } } } } },
    }),
    // 2) Kitap başına toplam ödünç sayısı. Prisma groupBy ilişkili tablodaki alana göre
    //    gruplayamadığı için bu tek sorgu ham SQL ile yazıldı.
    prisma.$queryRaw<{ bookId: number; loans: bigint }[]>`
      SELECT c."bookId" AS "bookId", COUNT(*) AS "loans"
      FROM "loans" l
      JOIN "copies" c ON c."id" = l."copyId"
      WHERE l."cancelledAt" IS NULL
      GROUP BY c."bookId"
    `,
    // 3) Aday kitaplar: dolaşımda en az bir nüshası olanlar
    prisma.book.findMany({
      where: { copies: { some: { isActive: true } } },
      include: {
        category: true,
        copies: {
          where: { isActive: true },
          select: { loans: { where: activeLoan, select: { dueDate: true } } },
        },
      },
    }),
  ]);

  const readBookIds = new Set(history.map((h) => h.copy.bookId));

  // Tür tercihi: hangi türden kaç ödünç almış
  const categoryCount = new Map<number, number>();
  for (const h of history) {
    const id = h.copy.book.categoryId;
    categoryCount.set(id, (categoryCount.get(id) ?? 0) + 1);
  }

  const popularity = new Map(popularityRows.map((r) => [Number(r.bookId), Number(r.loans)]));
  const pop = (bookId: number) => popularity.get(bookId) ?? 0;
  const affinity = (categoryId: number) => categoryCount.get(categoryId) ?? 0;

  const unread = candidates.filter((b) => !readBookIds.has(b.id));
  const toRec = (b: (typeof candidates)[number], reason: string): Recommendation => ({
    book: b,
    reason,
    ...availability(b.copies),
  });

  // Senin için: tercih edilen türler, önce en çok okunan tür, eşitlikte popülerlik
  const personalized = unread
    .filter((b) => affinity(b.categoryId) > 0)
    .sort(
      (a, b) =>
        affinity(b.categoryId) - affinity(a.categoryId) ||
        pop(b.id) - pop(a.id) ||
        a.title.localeCompare(b.title, "tr"),
    )
    .slice(0, limit)
    .map((b) => toRec(b, `${b.category.name} türünden okuduklarına göre`));

  // Popüler: ödünç sayısına göre, eşitlikte yeni eklenen önce
  const shown = new Set(personalized.map((r) => r.book.id));
  const popular = unread
    .filter((b) => !shown.has(b.id))
    .sort((a, b) => pop(b.id) - pop(a.id) || b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, limit)
    .map((b) => toRec(b, pop(b.id) > 0 ? `${pop(b.id)} kez ödünç alındı` : "Yeni eklendi"));

  return { personalized, popular };
}
