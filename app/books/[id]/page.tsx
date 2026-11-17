import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { availability } from "@/lib/availability";
import { formatDate } from "@/lib/format";
import { EXTENSION_DAYS, FINE_PER_DAY, LOAN_DAYS, MAX_ACTIVE_LOANS } from "@/lib/rules";
import { borrowBlocker } from "@/lib/borrowing";
import BookCover from "@/components/BookCover";
import BorrowButton from "@/components/BorrowButton";

export default async function BookDetailPage(props: PageProps<"/books/[id]">) {
  const user = await requireUser();

  const { id } = await props.params;
  const bookId = Number(id);
  if (!Number.isInteger(bookId) || bookId <= 0) notFound();

  const book = await prisma.book.findUnique({
    where: { id: bookId },
    include: {
      category: true,
      copies: {
        where: { isActive: true },
        orderBy: { code: "asc" },
        select: {
          id: true,
          code: true,
          loans: { where: { returnedAt: null, cancelledAt: null }, select: { dueDate: true } },
        },
      },
    },
  });
  if (!book) notFound();

  const { total, available, nextAvailable } = availability(book.copies);
  const blocker =
    user.role === "USER"
      ? await borrowBlocker(prisma, user.id, book.id)
      : "Yönetici hesabıyla kitap ödünç alınamaz.";

  return (
    <div>
      <Link href="/books" className="text-sm text-sand-600 hover:text-coffee-800">
        ← Tüm kitaplar
      </Link>

      <div className="mt-4 grid gap-8 md:grid-cols-[240px_1fr]">
        <div className="mx-auto w-48 md:w-full">
          <BookCover
            title={book.title}
            author={book.author}
            coverUrl={book.coverUrl}
            categoryId={book.categoryId}
            categoryName={book.category.name}
          />
        </div>

        <div>
          <p className="text-sm text-sand-500">{book.category.name}</p>
          <h1 className="mt-1 text-3xl font-semibold leading-tight">{book.title}</h1>
          <p className="mt-1 text-lg text-sand-600">{book.author}</p>

          {book.description && <p className="mt-4 max-w-prose text-sand-700">{book.description}</p>}

          <div className="mt-6 rounded-xl border border-sand-200 bg-paper p-4">
            <p className="text-sm text-sand-500">Durum</p>
            {total === 0 ? (
              <p className="mt-1 font-medium">Dolaşımda nüsha yok</p>
            ) : available > 0 ? (
              <p className="mt-1 font-medium text-sage-800">
                {total} nüshadan {available} tanesi müsait
              </p>
            ) : (
              <>
                <p className="mt-1 font-medium text-amber-800">Tüm nüshalar ödünçte</p>
                {nextAvailable && (
                  <p className="text-sm text-sand-600">
                    Tahmini müsait olma tarihi: {formatDate(nextAvailable)}
                  </p>
                )}
              </>
            )}

            <div className="mt-4">
              {blocker ? (
                <p className="text-sm text-amber-800">{blocker}</p>
              ) : available > 0 ? (
                <BorrowButton bookId={book.id} />
              ) : null}
            </div>
          </div>

          <div className="mt-4 rounded-lg bg-sand-100 p-4 text-sm text-sand-700">
            <p className="font-medium">Ödünç alma kuralları</p>
            <ul className="mt-2 list-inside list-disc space-y-1">
              <li>Süre {LOAN_DAYS} gündür.</li>
              <li>Aynı anda en fazla {MAX_ACTIVE_LOANS} kitap alınabilir.</li>
              <li>Süre, yönetici onayıyla bir kez {EXTENSION_DAYS} gün uzatılabilir.</li>
              <li>Geç iade günlük {FINE_PER_DAY} TL cezadır. Ödenmemiş cezası olan üye yeni kitap alamaz.</li>
            </ul>
          </div>

          <h2 className="mt-8 font-medium">Nüshalar</h2>
          {book.copies.length === 0 ? (
            <p className="mt-2 text-sm text-sand-500">Henüz nüsha eklenmemiş.</p>
          ) : (
            <ul className="mt-2 divide-y divide-sand-200 rounded-xl border border-sand-200 bg-paper text-sm">
              {book.copies.map((copy) => {
                const due = copy.loans[0]?.dueDate;
                return (
                  <li key={copy.id} className="flex items-center justify-between px-4 py-2.5">
                    <span className="font-mono">{copy.code}</span>
                    {due ? (
                      <span className="text-amber-800">Ödünçte · iade: {formatDate(due)}</span>
                    ) : (
                      <span className="text-sage-800">Müsait</span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
