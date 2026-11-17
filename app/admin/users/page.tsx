import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { formatTL } from "@/lib/format";
import { daysLate } from "@/lib/rules";
import AdminFineRow from "@/components/AdminFineRow";
import AdminLoanRow from "@/components/AdminLoanRow";

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const field =
  "rounded-lg border border-sand-300 bg-paper px-3 py-2 text-sm outline-none focus:border-coffee-700 focus:ring-1 focus:ring-coffee-700";

export default async function AdminUsersPage(props: PageProps<"/admin/users">) {
  await requireAdmin();

  const sp = await props.searchParams;
  const q = (first(sp.q) ?? "").trim().slice(0, 100);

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
        <button type="submit" className="rounded-full bg-coffee-800 px-4 py-2 text-sm font-medium text-coffee-50 hover:bg-coffee-900">
          Ara
        </button>
        {q && (
          <Link href="/admin/users" className="text-sm text-sand-600 underline">
            Temizle
          </Link>
        )}
      </form>

      <p className="mt-4 text-sm text-sand-500">{users.length} üye</p>

      {users.length === 0 ? (
        <p className="mt-6 rounded-lg border border-dashed border-sand-300 p-8 text-center text-sand-500">
          Eşleşen üye yok.
        </p>
      ) : (
        <ul className="mt-4 space-y-4">
          {users.map((user) => {
            const unpaid = user.fines.reduce((sum, f) => sum + f.amount, 0);
            const hasOverdue = user.loans.some((l) => daysLate(l.dueDate) > 0);
            return (
              <li key={user.id} className="rounded-xl border border-sand-200 bg-paper">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sand-100 px-4 py-3">
                  <div>
                    <p className="font-medium">{user.name}</p>
                    <p className="text-sm text-sand-500">{user.email}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full bg-sand-100 px-2.5 py-1 text-sand-700">
                      {user.loans.length} kitap elinde
                    </span>
                    {user.suspendedAt && (
                      <span className="rounded-full bg-red-50 px-2.5 py-1 font-medium text-red-700">Askıda</span>
                    )}
                    {hasOverdue && (
                      <span className="rounded-full bg-red-50 px-2.5 py-1 text-red-700">Gecikmiş kitabı var</span>
                    )}
                    {unpaid > 0 && (
                      <span className="rounded-full bg-red-50 px-2.5 py-1 text-red-700">
                        Ödenmemiş ceza: {formatTL(unpaid)}
                      </span>
                    )}
                    <Link
                      href={`/admin/users/${user.id}`}
                      className="rounded-full border border-sand-300 px-3 py-1 text-sm hover:bg-sand-100"
                    >
                      Geçmişi gör
                    </Link>
                  </div>
                </div>

                {user.loans.length === 0 ? (
                  <p className="px-4 py-3 text-sm text-sand-500">Elinde kitap yok.</p>
                ) : (
                  <ul className="divide-y divide-sand-100">
                    {user.loans.map((loan) => (
                      <AdminLoanRow key={loan.id} loan={loan} />
                    ))}
                  </ul>
                )}

                {user.fines.length > 0 && (
                  <div className="border-t border-red-100 bg-red-50/50 px-4 py-3">
                    <p className="text-sm font-medium text-red-800">Ödenmemiş cezalar</p>
                    <ul className="mt-2 space-y-2">
                      {user.fines.map((fine) => (
                        <AdminFineRow key={fine.id} fine={fine} />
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
