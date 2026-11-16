import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { formatDate, formatShortDate, formatTL } from "@/lib/format";
import { EXTENSION_DAYS, MAX_ACTIVE_LOANS, daysLate, daysLeft, fineFor } from "@/lib/rules";
import BookCover from "@/components/BookCover";
import ActionButton from "@/components/ActionButton";
import { requestExtension } from "@/app/actions/loans";

export default async function ProfilePage(props: PageProps<"/profile">) {
  const user = await requireUser();
  const sp = await props.searchParams;
  const borrowedParam = Array.isArray(sp.borrowed) ? sp.borrowed[0] : sp.borrowed;

  const [loans, unpaidFines] = await Promise.all([
    prisma.loan.findMany({
      where: { userId: user.id, cancelledAt: null },
      include: {
        copy: { include: { book: { include: { category: true } } } },
        fine: true,
        extensionRequests: { orderBy: { requestedAt: "desc" }, take: 1 },
      },
      orderBy: { borrowedAt: "desc" },
    }),
    prisma.fine.findMany({
      where: { userId: user.id, paidAt: null },
      include: { loan: { include: { copy: { include: { book: true } } } } },
    }),
  ]);

  const active = loans.filter((l) => !l.returnedAt);
  const history = loans.filter((l) => l.returnedAt);
  // Bildirim yalnızca bu üyenin gerçekten aktif bir ödüncüne aitse gösterilir
  const justBorrowed = active.find((l) => l.copy.code === borrowedParam);

  // Hâlâ elinde olup gecikmiş kitaplar için birikmekte olan ceza (henüz kayda geçmedi, iade alınınca kesinleşir)
  const accruing = active.reduce((sum, l) => sum + fineFor(daysLate(l.dueDate)), 0);
  const unpaidTotal = unpaidFines.reduce((sum, f) => sum + f.amount, 0);
  const blocked = unpaidTotal > 0;

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold">Profilim</h1>
        <p className="mt-1 text-stone-600">
          {user.name} · {user.email}
        </p>
        <Link href="/profile/password" className="mt-2 inline-block text-sm text-emerald-800 underline">
          Şifre değiştir
        </Link>
      </div>

      {justBorrowed && (
        <p role="status" className="rounded-md bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <span className="font-medium">{justBorrowed.copy.book.title}</span> için{" "}
          <span className="font-mono">{justBorrowed.copy.code}</span> kodlu nüshayı ödünç aldın. Kitabı raftan
          alabilirsin. Son iade tarihi: {formatDate(justBorrowed.dueDate)}.
        </p>
      )}

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-stone-200 bg-white p-4">
          <p className="text-sm text-stone-500">Elimdeki kitaplar</p>
          <p className="mt-1 text-2xl font-semibold">
            {active.length} <span className="text-base font-normal text-stone-500">/ {MAX_ACTIVE_LOANS}</span>
          </p>
        </div>
        <div className={`rounded-lg border p-4 ${blocked ? "border-red-200 bg-red-50" : "border-stone-200 bg-white"}`}>
          <p className="text-sm text-stone-500">Ödenmemiş ceza</p>
          <p className={`mt-1 text-2xl font-semibold ${blocked ? "text-red-700" : ""}`}>{formatTL(unpaidTotal)}</p>
          {blocked && <p className="mt-1 text-xs text-red-700">Ceza ödenene kadar yeni kitap alamazsın.</p>}
          {accruing > 0 && (
            <p className="mt-1 text-xs text-stone-600">+ {formatTL(accruing)} birikmekte (iade edilince kesinleşir)</p>
          )}
        </div>
        <div className="rounded-lg border border-stone-200 bg-white p-4">
          <p className="text-sm text-stone-500">Okuduğum kitaplar</p>
          <p className="mt-1 text-2xl font-semibold">{history.length}</p>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold">Elimdeki kitaplar</h2>
        {active.length === 0 ? (
          <p className="mt-3 rounded-md border border-dashed border-stone-300 p-6 text-center text-stone-500">
            Şu an ödünç aldığın kitap yok.{" "}
            <Link href="/books" className="text-emerald-800 underline">
              Kitaplara göz at
            </Link>
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {active.map((loan) => {
              const book = loan.copy.book;
              const left = daysLeft(loan.dueDate);
              const late = daysLate(loan.dueDate);
              const request = loan.extensionRequests[0];
              return (
                <li key={loan.id} className="flex gap-4 rounded-lg border border-stone-200 bg-white p-4">
                  <div className="w-16 shrink-0">
                    <BookCover
                      title={book.title}
                      coverUrl={book.coverUrl}
                      categoryId={book.categoryId}
                      categoryName={book.category.name}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <Link href={`/books/${book.id}`} className="font-medium hover:text-emerald-800">
                          {book.title}
                        </Link>
                        <p className="text-sm text-stone-600">{book.author}</p>
                      </div>
                      {late > 0 ? (
                        <span className="rounded-full bg-red-50 px-2.5 py-1 text-sm text-red-700">
                          {late} gün gecikti
                        </span>
                      ) : left === 0 ? (
                        <span className="rounded-full bg-amber-50 px-2.5 py-1 text-sm text-amber-800">Son gün bugün</span>
                      ) : (
                        <span
                          className={`rounded-full px-2.5 py-1 text-sm ${
                            left <= 7 ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-800"
                          }`}
                        >
                          {left} gün kaldı
                        </span>
                      )}
                    </div>

                    <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-3">
                      <div>
                        <dt className="text-stone-500">Nüsha</dt>
                        <dd className="font-mono">{loan.copy.code}</dd>
                      </div>
                      <div>
                        <dt className="text-stone-500">Alış tarihi</dt>
                        <dd>{formatDate(loan.borrowedAt)}</dd>
                      </div>
                      <div>
                        <dt className="text-stone-500">Son iade tarihi</dt>
                        <dd>{formatDate(loan.dueDate)}</dd>
                      </div>
                    </dl>

                    {late > 0 && (
                      <p className="mt-2 text-sm text-red-700">
                        Şu ana kadar biriken ceza: {formatTL(fineFor(late))}
                      </p>
                    )}

                    <div className="mt-3 text-sm">
                      {loan.extended ? (
                        <span className="text-stone-500">Süre bir kez uzatıldı.</span>
                      ) : request?.status === "PENDING" ? (
                        <span className="text-amber-800">Uzatma talebin onay bekliyor.</span>
                      ) : late > 0 ? (
                        <span className="text-stone-500">Gecikmiş kitap için uzatma istenemez.</span>
                      ) : (
                        <>
                          <ActionButton
                            action={requestExtension.bind(null, loan.id)}
                            label="Uzatma talep et"
                            confirmText={`Uzatma talebi gönderilsin mi? Kütüphaneci onaylarsa süre ${EXTENSION_DAYS} gün uzar. Her ödünç için yalnızca bir kez talep edilebilir.`}
                          />
                          {request?.status === "REJECTED" && (
                            <span className="ml-3 text-stone-500">Önceki talebin reddedildi.</span>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {unpaidFines.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold">Ödenmemiş cezalar</h2>
          <ul className="mt-3 divide-y divide-red-100 rounded-lg border border-red-200 bg-white">
            {unpaidFines.map((fine) => (
              <li key={fine.id} className="flex items-center justify-between px-4 py-3 text-sm">
                <div>
                  <p className="font-medium">{fine.loan.copy.book.title}</p>
                  <p className="text-stone-600">{fine.daysLate} gün gecikme</p>
                </div>
                <span className="font-semibold text-red-700">{formatTL(fine.amount)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-stone-600">Ödemeyi kütüphaneciye elden yapabilirsin.</p>
        </section>
      )}

      <section>
        <h2 className="text-lg font-semibold">Ödünç geçmişi</h2>
        {history.length === 0 ? (
          <p className="mt-3 text-sm text-stone-500">Henüz iade ettiğin bir kitap yok.</p>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-lg border border-stone-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200 bg-stone-50 text-stone-600">
                <tr>
                  <th className="px-4 py-2 font-medium">Kitap</th>
                  <th className="px-4 py-2 font-medium">Alış</th>
                  <th className="px-4 py-2 font-medium">İade</th>
                  <th className="px-4 py-2 font-medium">Ceza</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {history.map((loan) => (
                  <tr key={loan.id}>
                    <td className="px-4 py-2">
                      <p className="font-medium">{loan.copy.book.title}</p>
                      <p className="text-xs text-stone-500">{loan.copy.book.author}</p>
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap">{formatShortDate(loan.borrowedAt)}</td>
                    <td className="px-4 py-2 whitespace-nowrap">{loan.returnedAt && formatShortDate(loan.returnedAt)}</td>
                    <td className="px-4 py-2 whitespace-nowrap">
                      {loan.fine ? (
                        <span className={loan.fine.paidAt ? "text-stone-600" : "text-red-700"}>
                          {formatTL(loan.fine.amount)} · {loan.fine.paidAt ? "ödendi" : "ödenmedi"}
                        </span>
                      ) : (
                        <span className="text-stone-400">–</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
