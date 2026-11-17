import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { availability } from "@/lib/availability";
import BookCard from "@/components/BookCard";
import Pagination from "@/components/Pagination";

const PAGE_SIZE = 20;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const field =
  "rounded-md border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700";

export default async function BooksPage(props: PageProps<"/books">) {
  await requireUser();

  const sp = await props.searchParams;
  const q = (first(sp.q) ?? "").trim().slice(0, 100);
  const categoryParam = Number(first(sp.category));
  const categoryId = Number.isInteger(categoryParam) && categoryParam > 0 ? categoryParam : undefined;
  const pageParam = Number(first(sp.page));
  const requestedPage = Number.isInteger(pageParam) && pageParam >= 1 ? pageParam : 1;

  const where = {
    AND: [
      q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" as const } },
              { author: { contains: q, mode: "insensitive" as const } },
            ],
          }
        : {},
      categoryId ? { categoryId } : {},
    ],
  };

  // Önce toplam sayıyı al: sayfa sayısı ve geçerli sayfa buna göre belirlenir
  const [categories, total] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.book.count({ where }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages); // /books?page=999 gibi adreslerde son sayfaya düşer

  // Veritabanından yalnızca bu sayfanın kitapları çekilir (skip/take).
  // Sıralamaya id eklendi: aynı başlıklı kitaplarda sayfalar arası sıra kaymasın.
  const books = await prisma.book.findMany({
    where,
    include: {
      category: true,
      copies: {
        where: { isActive: true },
        select: { loans: { where: { returnedAt: null, cancelledAt: null }, select: { dueDate: true } } },
      },
    },
    orderBy: [{ title: "asc" }, { id: "asc" }],
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });

  const hrefFor = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (categoryId) params.set("category", String(categoryId));
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return qs ? `/books?${qs}` : "/books";
  };

  const filtered = q !== "" || categoryId !== undefined;
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);

  return (
    <div>
      <h1 className="text-2xl font-semibold">Kitaplar</h1>

      <form method="get" className="mt-4 flex flex-wrap items-center gap-2">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Kitap veya yazar ara"
          className={`${field} w-full sm:w-72`}
        />
        <select name="category" defaultValue={categoryId ? String(categoryId) : ""} className={field}>
          <option value="">Tüm türler</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <button type="submit" className="rounded-md bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900">
          Ara
        </button>
        {filtered && (
          <Link href="/books" className="text-sm text-stone-600 underline">
            Filtreyi temizle
          </Link>
        )}
      </form>

      <p className="mt-4 text-sm text-stone-500">
        {total === 0
          ? "0 kitap bulundu"
          : `${total} kitaptan ${from}–${to} arası gösteriliyor · Sayfa ${page} / ${totalPages}`}
      </p>

      {books.length === 0 ? (
        <p className="mt-6 rounded-md border border-dashed border-stone-300 p-8 text-center text-stone-500">
          Aramanla eşleşen kitap yok.
        </p>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
          {books.map((book) => (
            <BookCard key={book.id} book={book} {...availability(book.copies)} />
          ))}
        </ul>
      )}

      <Pagination page={page} totalPages={totalPages} hrefFor={hrefFor} />
    </div>
  );
}
