import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { availability } from "@/lib/availability";
import { formatDate } from "@/lib/format";
import BookCover from "@/components/BookCover";

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const field =
  "rounded-md border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700";

export default async function BooksPage(props: PageProps<"/books">) {
  await requireUser();

  const sp = await props.searchParams;
  const q = (first(sp.q) ?? "").trim();
  const categoryParam = Number(first(sp.category));
  const categoryId = Number.isInteger(categoryParam) && categoryParam > 0 ? categoryParam : undefined;

  const [categories, books] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.book.findMany({
      where: {
        AND: [
          q
            ? {
                OR: [
                  { title: { contains: q, mode: "insensitive" } },
                  { author: { contains: q, mode: "insensitive" } },
                ],
              }
            : {},
          categoryId ? { categoryId } : {},
        ],
      },
      include: {
        category: true,
        copies: {
          where: { isActive: true },
          select: { loans: { where: { returnedAt: null, cancelledAt: null }, select: { dueDate: true } } },
        },
      },
      orderBy: { title: "asc" },
    }),
  ]);

  const filtered = q !== "" || categoryId !== undefined;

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

      <p className="mt-4 text-sm text-stone-500">{books.length} kitap bulundu</p>

      {books.length === 0 ? (
        <p className="mt-6 rounded-md border border-dashed border-stone-300 p-8 text-center text-stone-500">
          Aramanla eşleşen kitap yok.
        </p>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
          {books.map((book) => {
            const { total, available, nextAvailable } = availability(book.copies);
            return (
              <li key={book.id}>
                <Link href={`/books/${book.id}`} className="group block">
                  <BookCover
                    title={book.title}
                    coverUrl={book.coverUrl}
                    categoryId={book.categoryId}
                    categoryName={book.category.name}
                    className="transition group-hover:-translate-y-0.5 group-hover:shadow-md"
                  />
                  <h2 className="mt-3 line-clamp-2 font-medium leading-snug group-hover:text-emerald-800">
                    {book.title}
                  </h2>
                  <p className="mt-0.5 text-sm text-stone-600">{book.author}</p>
                  <p className="text-xs text-stone-500">{book.category.name}</p>
                </Link>
                <div className="mt-2 text-xs">
                  {total === 0 ? (
                    <span className="text-stone-500">Dolaşımda nüsha yok</span>
                  ) : available > 0 ? (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-800">
                      Müsait: {available} / {total}
                    </span>
                  ) : (
                    <>
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-800">Müsait: 0 / {total}</span>
                      {nextAvailable && (
                        <p className="mt-1 text-stone-500">Tahmini: {formatDate(nextAvailable)}</p>
                      )}
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
