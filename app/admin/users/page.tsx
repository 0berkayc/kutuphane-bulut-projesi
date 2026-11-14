import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { formatDate, formatTL } from "@/lib/format";
import { daysLate, daysLeft, fineFor } from "@/lib/rules";
import { cancelLoan, markFinePaid, returnLoan } from "@/app/actions/admin";
import ActionButton from "@/components/ActionButton";

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const field =
  "rounded-md border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700";

export default async function AdminUsersPage(props: PageProps<"/admin/users">) {
  await requireAdmin();

  const sp = await props.searchParams;
  const q = (first(sp.q) ?? "").trim();

  const users = await prisma.user.findMany({
    where: {
      role: "USER",
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      loans: {
        where: { returnedAt: null, cancelledAt: null },
        include: { copy: { include: { book: true } } },
        orderBy: { dueDate: "asc" },
      },
      fines: {
        where: { paidAt: null },
        include: { loan: { include: { copy: { include: { book: true } } } } },
      },
    },
    orderBy: { name: "asc" },
  });

  return (
    <div>
      <form method="get" className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Üye adı veya e-posta ara"
          className={`${field} w-full sm:w-72`}
        />
        <button type="submit" className="rounded-md bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900">
          Ara
        </button>
        {q && (
          <Link href="/admin/users" className="text-sm text-stone-600 underline">
            Temizle
          </Link>
        )}
      </form>

      <p className="mt-4 text-sm text-stone-500">{users.length} üye</p>

      {users.length === 0 ? (
        <p className="mt-6 rounded-md border border-dashed border-stone-300 p-8 text-center text-stone-500">
          Eşleşen üye yok.
        </p>
      ) : (
        <ul className="mt-4 space-y-4">
          {users.map((user) => {
            const unpaid = user.fines.reduce((sum, f) => sum + f.amount, 0);
            const hasOverdue = user.loans.some((l) => daysLate(l.dueDate) > 0);
            return (
              <li key={user.id} className="rounded-lg border border-stone-200 bg-white">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 px-4 py-3">
                  <div>
                    <p className="font-medium">{user.name}</p>
                    <p className="text-sm text-stone-500">{user.email}</p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-stone-100 px-2.5 py-1 text-stone-700">
                      {user.loans.length} kitap elinde
                    </span>
                    {hasOverdue && (
                      <span className="rounded-full bg-red-50 px-2.5 py-1 text-red-700">Gecikmiş kitabı var</span>
                    )}
                    {unpaid > 0 && (
                      <span className="rounded-full bg-red-50 px-2.5 py-1 text-red-700">
                        Ödenmemiş ceza: {formatTL(unpaid)}
                      </span>
                    )}
                  </div>
                </div>

                {user.loans.length === 0 ? (
                  <p className="px-4 py-3 text-sm text-stone-500">Elinde kitap yok.</p>
                ) : (
                  <ul className="divide-y divide-stone-100">
                    {user.loans.map((loan) => {
                      const late = daysLate(loan.dueDate);
                      const left = daysLeft(loan.dueDate);
                      return (
                        <li key={loan.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                          <div>
                            <p className="font-medium">{loan.copy.book.title}</p>
                            <p className="text-stone-600">
                              <span className="font-mono">{loan.copy.code}</span> · son iade {formatDate(loan.dueDate)}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            {late > 0 ? (
                              <span className="text-red-700">
                                {late} gün gecikti · {formatTL(fineFor(late))}
                              </span>
                            ) : (
                              <span className={left <= 7 ? "text-amber-800" : "text-emerald-800"}>
                                {left === 0 ? "Son gün bugün" : `${left} gün kaldı`}
                              </span>
                            )}
                            <ActionButton
                              action={returnLoan.bind(null, loan.id)}
                              label="İade al"
                              variant="primary"
                              confirmText={
                                late > 0
                                  ? `"${loan.copy.book.title}" iade alınsın mı?\n${late} gün gecikme nedeniyle ${formatTL(fineFor(late))} ceza oluşturulacak.`
                                  : `"${loan.copy.book.title}" iade alınsın mı?`
                              }
                            />
                            <ActionButton
                              action={cancelLoan.bind(null, loan.id)}
                              label="Kaydı iptal et"
                              variant="subtle"
                              confirmText={`"${loan.copy.book.title}" ödünç kaydı iptal edilsin mi?\nÜye kitabı almadıysa kullan. Ceza oluşmaz, nüsha tekrar müsait olur.`}
                            />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {user.fines.length > 0 && (
                  <div className="border-t border-red-100 bg-red-50/50 px-4 py-3">
                    <p className="text-sm font-medium text-red-800">Ödenmemiş cezalar</p>
                    <ul className="mt-2 space-y-2">
                      {user.fines.map((fine) => (
                        <li key={fine.id} className="flex flex-wrap items-center justify-between gap-3 text-sm">
                          <span>
                            {fine.loan.copy.book.title} · {fine.daysLate} gün · {formatTL(fine.amount)}
                          </span>
                          <ActionButton
                            action={markFinePaid.bind(null, fine.id)}
                            label="Ödendi olarak işaretle"
                            confirmText={`${formatTL(fine.amount)} ceza elden ödendi olarak işaretlensin mi?`}
                          />
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
