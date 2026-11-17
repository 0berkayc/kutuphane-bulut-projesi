import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { formatDate, formatShortDate, formatTL } from "@/lib/format";
import { daysLate } from "@/lib/rules";
import AdminFineRow from "@/components/AdminFineRow";
import AdminLoanRow from "@/components/AdminLoanRow";
import Pagination from "@/components/Pagination";
import ActionButton from "@/components/ActionButton";
import SuspendForm from "@/components/SuspendForm";
import { suspendUser, unsuspendUser } from "@/app/actions/admin";

const PAGE_SIZE = 20;

type HistoryLoan = {
  dueDate: Date;
  returnedAt: Date | null;
  cancelledAt: Date | null;
};

// Bitmiş (iade edilmiş ya da iptal edilmiş) bir ödüncün durum etiketi
function statusOf(loan: HistoryLoan): { label: string; className: string } {
  if (loan.cancelledAt) return { label: "İptal edildi", className: "text-sand-500" };
  if (loan.returnedAt) {
    const late = daysLate(loan.dueDate, loan.returnedAt);
    return late > 0
      ? { label: `${late} gün geç iade`, className: "text-amber-800" }
      : { label: "Zamanında iade", className: "text-sage-800" };
  }
  return { label: "Elinde", className: "" };
}

function Stat({ label, value, tone = "default" }: { label: string; value: string | number; tone?: "default" | "bad" }) {
  return (
    <div className={`rounded-xl border p-4 ${tone === "bad" ? "border-red-200 bg-red-50" : "border-sand-200 bg-paper"}`}>
      <p className="text-sm text-sand-500">{label}</p>
      <p className={`mt-1 text-2xl font-semibold ${tone === "bad" ? "text-red-700" : ""}`}>{value}</p>
    </div>
  );
}

export default async function AdminUserDetailPage(props: PageProps<"/admin/users/[id]">) {
  await requireAdmin();

  const { id } = await props.params;
  const sp = await props.searchParams;
  const userId = Number(id);
  if (!Number.isInteger(userId) || userId <= 0) notFound();

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, role: true, createdAt: true, suspendedAt: true, suspendReason: true },
  });
  if (!user || user.role !== "USER") notFound();

  const pageParam = Number(Array.isArray(sp.page) ? sp.page[0] : sp.page);
  const requestedPage = Number.isInteger(pageParam) && pageParam >= 1 ? pageParam : 1;

  // Geçmiş: iade edilmiş ya da iptal edilmiş ödünçler (aktif olanlar ayrı bölümde)
  const finished = {
    userId,
    OR: [{ returnedAt: { not: null } }, { cancelledAt: { not: null } }],
  };

  const [activeLoans, unpaidFines, historyTotal, borrowedTotal, lateReturns, paidSum, unpaidSum] = await Promise.all([
    prisma.loan.findMany({
      where: { userId, returnedAt: null, cancelledAt: null },
      include: { copy: { include: { book: true } } },
      orderBy: { dueDate: "asc" },
    }),
    prisma.fine.findMany({
      where: { userId, paidAt: null },
      include: { loan: { include: { copy: { include: { book: true } } } } },
    }),
    prisma.loan.count({ where: finished }),
    prisma.loan.count({ where: { userId, cancelledAt: null } }), // iptaller gerçek ödünç sayılmaz
    prisma.fine.count({ where: { userId } }),
    prisma.fine.aggregate({ where: { userId, paidAt: { not: null } }, _sum: { amount: true } }),
    prisma.fine.aggregate({ where: { userId, paidAt: null }, _sum: { amount: true } }),
  ]);

  const totalPages = Math.max(1, Math.ceil(historyTotal / PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);

  const history = await prisma.loan.findMany({
    where: finished,
    include: { copy: { include: { book: true } }, fine: true },
    orderBy: [{ borrowedAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });

  const unpaidTotal = unpaidSum._sum.amount ?? 0;
  const paidTotal = paidSum._sum.amount ?? 0;

  return (
    <div className="space-y-10">
      <div>
        <Link href="/admin/users" className="text-sm text-sand-600 hover:text-coffee-800">
          ← Kullanıcılar
        </Link>
        <h2 className="mt-3 text-xl font-semibold">{user.name}</h2>
        <p className="text-sm text-sand-600">
          {user.email} · Üyelik: {formatDate(user.createdAt)}
        </p>
        {user.suspendedAt && (
          <span className="mt-2 inline-block rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700">Askıda</span>
        )}
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Stat label="Elindeki kitap" value={activeLoans.length} />
        <Stat label="Toplam ödünç" value={borrowedTotal} />
        <Stat label="Geç iade sayısı" value={lateReturns} />
        <Stat label="Ödenmemiş ceza" value={formatTL(unpaidTotal)} tone={unpaidTotal > 0 ? "bad" : "default"} />
        <Stat label="Ödenen ceza" value={formatTL(paidTotal)} />
      </section>

      <section>
        <h2 className="text-lg font-semibold">Elindeki kitaplar</h2>
        {activeLoans.length === 0 ? (
          <p className="mt-3 text-sm text-sand-500">Şu an elinde kitap yok.</p>
        ) : (
          <ul className="mt-3 divide-y divide-sand-100 rounded-xl border border-sand-200 bg-paper">
            {activeLoans.map((loan) => (
              <AdminLoanRow key={loan.id} loan={loan} />
            ))}
          </ul>
        )}
      </section>

      {unpaidFines.length > 0 && (
        <section className="rounded-xl border border-red-200 bg-red-50/50 px-4 py-3">
          <h2 className="text-sm font-medium text-red-800">Ödenmemiş cezalar</h2>
          <ul className="mt-2 space-y-2">
            {unpaidFines.map((fine) => (
              <AdminFineRow key={fine.id} fine={fine} />
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="text-lg font-semibold">Ödünç geçmişi</h2>
        {historyTotal === 0 ? (
          <p className="mt-3 text-sm text-sand-500">Henüz iade edilmiş ya da iptal edilmiş bir ödünç yok.</p>
        ) : (
          <>
            <p className="mt-1 text-sm text-sand-500">
              {historyTotal} kayıt · Sayfa {page} / {totalPages}
            </p>
            <div className="mt-3 overflow-x-auto rounded-xl border border-sand-200 bg-paper">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-sand-200 bg-sand-50 text-sand-600">
                  <tr>
                    <th className="px-4 py-2 font-medium">Kitap</th>
                    <th className="px-4 py-2 font-medium">Nüsha</th>
                    <th className="px-4 py-2 font-medium">Alış</th>
                    <th className="px-4 py-2 font-medium">Son iade</th>
                    <th className="px-4 py-2 font-medium">İade</th>
                    <th className="px-4 py-2 font-medium">Durum</th>
                    <th className="px-4 py-2 font-medium">Ceza</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand-100">
                  {history.map((loan) => {
                    const status = statusOf(loan);
                    return (
                      <tr key={loan.id}>
                        <td className="px-4 py-2">
                          <p className="font-medium">{loan.copy.book.title}</p>
                          <p className="text-xs text-sand-500">{loan.copy.book.author}</p>
                        </td>
                        <td className="px-4 py-2 font-mono text-xs">{loan.copy.code}</td>
                        <td className="whitespace-nowrap px-4 py-2">{formatShortDate(loan.borrowedAt)}</td>
                        <td className="whitespace-nowrap px-4 py-2">
                          {formatShortDate(loan.dueDate)}
                          {loan.extended && <span className="ml-1 text-xs text-sand-500">(uzatıldı)</span>}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2">
                          {loan.returnedAt ? formatShortDate(loan.returnedAt) : <span className="text-sand-400">–</span>}
                        </td>
                        <td className={`whitespace-nowrap px-4 py-2 ${status.className}`}>{status.label}</td>
                        <td className="whitespace-nowrap px-4 py-2">
                          {loan.fine ? (
                            <span className={loan.fine.paidAt ? "text-sand-600" : "text-red-700"}>
                              {formatTL(loan.fine.amount)} · {loan.fine.paidAt ? "ödendi" : "ödenmedi"}
                            </span>
                          ) : (
                            <span className="text-sand-400">–</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination
              page={page}
              totalPages={totalPages}
              hrefFor={(p) => (p > 1 ? `/admin/users/${user.id}?page=${p}` : `/admin/users/${user.id}`)}
            />
          </>
        )}
      </section>

      <section className="rounded-xl border border-sand-200 bg-paper p-5">
        <h2 className="text-lg font-semibold">Hesap durumu</h2>
        {user.suspendedAt ? (
          <div className="mt-3 space-y-3">
            <p className="text-sm text-red-700">
              {formatDate(user.suspendedAt)} tarihinden beri askıda.
              {user.suspendReason && <> Gerekçe: {user.suspendReason}</>}
            </p>
            <p className="text-sm text-sand-600">
              Askıdaki üye giriş yapamaz. Elindeki kitapları iade almaya ve cezalarını işaretlemeye devam edebilirsin.
            </p>
            <ActionButton
              action={unsuspendUser.bind(null, user.id)}
              label="Askıyı kaldır"
              confirmText={`${user.name} adlı üyenin askısı kaldırılsın mı? Üye yeniden giriş yapabilecek.`}
            />
          </div>
        ) : (
          <div className="mt-3 max-w-md">
            <p className="mb-4 text-sm text-sand-600">
              Hesap aktif. Askıya alınan üye giriş yapamaz, açık oturumları kapanır. Ödünç ve ceza kayıtları silinmez.
            </p>
            <SuspendForm action={suspendUser.bind(null, user.id)} name={user.name} />
          </div>
        )}
      </section>
    </div>
  );
}
