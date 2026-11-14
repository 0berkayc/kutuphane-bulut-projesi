import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { formatDate, formatTL } from "@/lib/format";
import { daysLate, fineFor, now } from "@/lib/rules";
import { pendingRequestWhere } from "@/lib/requests";

function Stat({ label, value, tone = "default", href }: { label: string; value: string | number; tone?: "default" | "warn" | "bad"; href?: string }) {
  const tones = {
    default: "border-stone-200 bg-white",
    warn: "border-amber-200 bg-amber-50",
    bad: "border-red-200 bg-red-50",
  };
  const body = (
    <div className={`rounded-lg border p-4 ${tones[tone]}`}>
      <p className="text-sm text-stone-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export default async function AdminHome() {
  await requireAdmin();
  const active = { returnedAt: null, cancelledAt: null };

  const [members, books, copies, activeLoans, overdue, pending, unpaid, overdueList] = await Promise.all([
    prisma.user.count({ where: { role: "USER" } }),
    prisma.book.count(),
    prisma.copy.count({ where: { isActive: true } }),
    prisma.loan.count({ where: active }),
    prisma.loan.count({ where: { ...active, dueDate: { lt: now() } } }),
    prisma.extensionRequest.count({ where: pendingRequestWhere }),
    prisma.fine.aggregate({ where: { paidAt: null }, _sum: { amount: true }, _count: true }),
    prisma.loan.findMany({
      where: { ...active, dueDate: { lt: now() } },
      include: { user: true, copy: { include: { book: true } } },
      orderBy: { dueDate: "asc" },
      take: 5,
    }),
  ]);

  return (
    <div className="space-y-8">
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Üye" value={members} href="/admin/users" />
        <Stat label="Kitap / nüsha" value={`${books} / ${copies}`} href="/admin/books" />
        <Stat label="Ödünçte olan kitap" value={activeLoans} />
        <Stat label="Geciken ödünç" value={overdue} tone={overdue > 0 ? "bad" : "default"} />
        <Stat label="Bekleyen uzatma talebi" value={pending} tone={pending > 0 ? "warn" : "default"} href="/admin/requests" />
        <Stat
          label="Ödenmemiş ceza"
          value={formatTL(unpaid._sum.amount ?? 0)}
          tone={(unpaid._count ?? 0) > 0 ? "bad" : "default"}
          href="/admin/users"
        />
      </section>

      <section>
        <h2 className="text-lg font-semibold">En çok geciken ödünçler</h2>
        {overdueList.length === 0 ? (
          <p className="mt-3 rounded-md border border-dashed border-stone-300 p-6 text-center text-stone-500">
            Geciken ödünç yok.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
            {overdueList.map((loan) => {
              const late = daysLate(loan.dueDate);
              return (
                <li key={loan.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                  <div>
                    <p className="font-medium">{loan.copy.book.title}</p>
                    <p className="text-stone-600">
                      {loan.user.name} · <span className="font-mono">{loan.copy.code}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-red-700">{late} gün gecikti · {formatTL(fineFor(late))}</p>
                    <p className="text-xs text-stone-500">Son iade: {formatDate(loan.dueDate)}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
