import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { addCopies, toggleCopy, updateBook } from "@/app/actions/books";
import ActionButton from "@/components/ActionButton";
import AddCopiesForm from "@/components/AddCopiesForm";
import BookForm from "@/components/BookForm";

export default async function EditBookPage(props: PageProps<"/admin/books/[id]/edit">) {
  await requireAdmin();

  const { id } = await props.params;
  const sp = await props.searchParams;
  const bookId = Number(id);
  if (!Number.isInteger(bookId) || bookId <= 0) notFound();

  const [book, categories] = await Promise.all([
    prisma.book.findUnique({
      where: { id: bookId },
      include: {
        copies: {
          orderBy: { code: "asc" },
          include: {
            loans: {
              where: { returnedAt: null, cancelledAt: null },
              include: { user: { select: { name: true } } },
            },
          },
        },
      },
    }),
    prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!book) notFound();

  return (
    <div className="max-w-2xl space-y-10">
      <div>
        <Link href="/admin/books" className="text-sm text-stone-600 hover:text-emerald-800">
          ← Kitaplar
        </Link>
        <h2 className="mt-3 text-lg font-semibold">Kitabı düzenle</h2>
        {sp.created && (
          <p role="status" className="mt-3 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            Kitap eklendi. Nüshalar aşağıda listelendi.
          </p>
        )}
        <div className="mt-4">
          <BookForm
            action={updateBook.bind(null, book.id)}
            categories={categories}
            initial={{
              title: book.title,
              author: book.author,
              categoryId: book.categoryId,
              coverUrl: book.coverUrl,
              description: book.description,
            }}
            submitLabel="Değişiklikleri kaydet"
          />
        </div>
      </div>

      <section>
        <h2 className="text-lg font-semibold">Nüshalar</h2>
        {book.copies.length === 0 ? (
          <p className="mt-3 text-sm text-stone-500">Henüz nüsha yok.</p>
        ) : (
          <ul className="mt-3 divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white text-sm">
            {book.copies.map((copy) => {
              const loan = copy.loans[0];
              return (
                <li key={copy.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div>
                    <span className="font-mono">{copy.code}</span>
                    <span className="ml-3">
                      {!copy.isActive ? (
                        <span className="text-stone-500">Dolaşım dışı</span>
                      ) : loan ? (
                        <span className="text-amber-800">
                          Ödünçte · {loan.user.name} · iade {formatDate(loan.dueDate)}
                        </span>
                      ) : (
                        <span className="text-emerald-800">Müsait</span>
                      )}
                    </span>
                  </div>
                  {copy.isActive ? (
                    <ActionButton
                      action={toggleCopy.bind(null, copy.id, false)}
                      label="Dolaşımdan çıkar"
                      variant="subtle"
                      confirmText={`${copy.code} dolaşımdan çıkarılsın mı? (kayıp ya da hasarlı nüsha için)`}
                    />
                  ) : (
                    <ActionButton action={toggleCopy.bind(null, copy.id, true)} label="Dolaşıma geri al" />
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <div className="mt-4">
          <AddCopiesForm action={addCopies.bind(null, book.id)} />
        </div>
      </section>
    </div>
  );
}
