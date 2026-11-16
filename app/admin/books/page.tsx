import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { availability } from "@/lib/availability";
import { createCategory } from "@/app/actions/books";
import CategoryForm from "@/components/CategoryForm";
import Pagination from "@/components/Pagination";

const PAGE_SIZE = 20;

export default async function AdminBooksPage(props: PageProps<"/admin/books">) {
  await requireAdmin();

  const sp = await props.searchParams;
  const pageParam = Number(Array.isArray(sp.page) ? sp.page[0] : sp.page);
  const requestedPage = Number.isInteger(pageParam) && pageParam >= 1 ? pageParam : 1;

  const [total, categories] = await Promise.all([
    prisma.book.count(),
    prisma.category.findMany({ include: { _count: { select: { books: true } } }, orderBy: { name: "asc" } }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);

  const books = await prisma.book.findMany({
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

  return (
    <div className="space-y-8">
      <section className="rounded-lg border border-stone-200 bg-white p-4">
        <h2 className="font-medium">Türler</h2>
        <ul className="mt-3 flex flex-wrap gap-2 text-sm">
          {categories.map((c) => (
            <li key={c.id} className="rounded-full bg-stone-100 px-3 py-1 text-stone-700">
              {c.name} <span className="text-stone-500">({c._count.books})</span>
            </li>
          ))}
        </ul>
        <div className="mt-4">
          <CategoryForm action={createCategory} />
        </div>
      </section>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-stone-500">{total} kitap · Sayfa {page} / {totalPages}</p>
          <Link href="/admin/books/new" className="rounded-md bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900">
            Kitap ekle
          </Link>
        </div>

        <div className="mt-4 overflow-x-auto rounded-lg border border-stone-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-stone-600">
              <tr>
                <th className="px-4 py-2 font-medium">Kitap</th>
                <th className="px-4 py-2 font-medium">Tür</th>
                <th className="px-4 py-2 font-medium">Nüsha</th>
                <th className="px-4 py-2 font-medium">Müsait</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {books.map((book) => {
                const { total, available } = availability(book.copies);
                return (
                  <tr key={book.id}>
                    <td className="px-4 py-2">
                      <p className="font-medium">{book.title}</p>
                      <p className="text-xs text-stone-500">{book.author}</p>
                    </td>
                    <td className="px-4 py-2">{book.category.name}</td>
                    <td className="px-4 py-2">{total}</td>
                    <td className={`px-4 py-2 ${available === 0 ? "text-amber-800" : ""}`}>{available}</td>
                    <td className="px-4 py-2 text-right">
                      <Link
                        href={`/admin/books/${book.id}/edit`}
                        className="rounded-md border border-stone-300 px-3 py-1 text-xs hover:bg-stone-100"
                      >
                        Düzenle
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pagination page={page} totalPages={totalPages} hrefFor={(p) => (p > 1 ? `/admin/books?page=${p}` : "/admin/books")} />
      </section>
    </div>
  );
}
