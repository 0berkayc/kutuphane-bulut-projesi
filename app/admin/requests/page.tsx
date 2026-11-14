import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { formatDate, formatShortDate } from "@/lib/format";
import { DAY_MS, EXTENSION_DAYS } from "@/lib/rules";
import { pendingRequestWhere } from "@/lib/requests";
import { approveExtension, rejectExtension } from "@/app/actions/admin";
import ActionButton from "@/components/ActionButton";

const include = {
  loan: { include: { user: true, copy: { include: { book: true } } } },
} as const;

const statusLabel = { PENDING: "Bekliyor", APPROVED: "Onaylandı", REJECTED: "Reddedildi" } as const;
const statusColor = {
  PENDING: "text-amber-800",
  APPROVED: "text-emerald-800",
  REJECTED: "text-stone-500",
} as const;

export default async function AdminRequestsPage() {
  await requireAdmin();

  const [pending, decided] = await Promise.all([
    prisma.extensionRequest.findMany({ where: pendingRequestWhere, include, orderBy: { requestedAt: "asc" } }),
    prisma.extensionRequest.findMany({
      where: { status: { not: "PENDING" } },
      include,
      orderBy: { decidedAt: "desc" },
      take: 10,
    }),
  ]);

  return (
    <div className="space-y-10">
      <section>
        <h2 className="text-lg font-semibold">Bekleyen talepler</h2>
        {pending.length === 0 ? (
          <p className="mt-3 rounded-md border border-dashed border-stone-300 p-8 text-center text-stone-500">
            Bekleyen uzatma talebi yok.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
            {pending.map((req) => {
              const newDue = new Date(req.loan.dueDate.getTime() + EXTENSION_DAYS * DAY_MS);
              return (
                <li key={req.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                  <div>
                    <p className="font-medium">{req.loan.copy.book.title}</p>
                    <p className="text-stone-600">
                      {req.loan.user.name} · <span className="font-mono">{req.loan.copy.code}</span>
                    </p>
                    <p className="mt-1 text-stone-500">
                      Talep: {formatShortDate(req.requestedAt)} · Son iade {formatDate(req.loan.dueDate)} →{" "}
                      <span className="text-stone-800">{formatDate(newDue)}</span> ({EXTENSION_DAYS} gün)
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <ActionButton
                      action={approveExtension.bind(null, req.id)}
                      label="Onayla"
                      variant="primary"
                      confirmText={`"${req.loan.copy.book.title}" için süre ${formatDate(newDue)} tarihine uzatılsın mı?`}
                    />
                    <ActionButton
                      action={rejectExtension.bind(null, req.id)}
                      label="Reddet"
                      confirmText="Talep reddedilsin mi?"
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <h2 className="text-lg font-semibold">Son kararlar</h2>
        {decided.length === 0 ? (
          <p className="mt-3 text-sm text-stone-500">Henüz karara bağlanmış talep yok.</p>
        ) : (
          <ul className="mt-3 divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white text-sm">
            {decided.map((req) => (
              <li key={req.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                <span>
                  {req.loan.copy.book.title} · {req.loan.user.name}
                </span>
                <span className={statusColor[req.status]}>
                  {statusLabel[req.status]}
                  {req.decidedAt && ` · ${formatShortDate(req.decidedAt)}`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
