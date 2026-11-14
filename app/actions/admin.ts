"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { daysLate, fineFor, now } from "@/lib/rules";

export type ActionResult = { error?: string } | undefined;

const invalid = (id: number) => !Number.isInteger(id) || id <= 0;

/** İade alır. Geç kalınmışsa gecikme günü × günlük ücret kadar ceza kaydı oluşturur. */
export async function returnLoan(loanId: number): Promise<ActionResult> {
  await requireAdmin(); // her işlemde yetki yeniden kontrol edilir
  if (invalid(loanId)) return { error: "Geçersiz kayıt." };

  const returnedAt = now();
  const outcome = await prisma.$transaction(async (tx) => {
    const loan = await tx.loan.findUnique({
      where: { id: loanId },
      select: { userId: true, dueDate: true },
    });
    if (!loan) return "notfound" as const;

    // Koşullu güncelleme: iki admin aynı anda basarsa yalnızca biri başarılı olur, çift ceza oluşmaz
    const updated = await tx.loan.updateMany({
      where: { id: loanId, returnedAt: null, cancelledAt: null },
      data: { returnedAt },
    });
    if (updated.count === 0) return "done" as const;

    const late = daysLate(loan.dueDate, returnedAt);
    if (late > 0) {
      await tx.fine.create({
        data: { loanId, userId: loan.userId, daysLate: late, amount: fineFor(late) },
      });
    }
    return "ok" as const;
  });

  if (outcome === "notfound") return { error: "Ödünç kaydı bulunamadı." };
  if (outcome === "done") return { error: "Bu ödünç zaten iade edilmiş ya da iptal edilmiş." };
  revalidatePath("/admin", "layout");
}

/** Cezayı ödendi olarak işaretler (ödeme elden alınır, sistemde ödeme entegrasyonu yok). */
export async function markFinePaid(fineId: number): Promise<ActionResult> {
  await requireAdmin();
  if (invalid(fineId)) return { error: "Geçersiz kayıt." };

  const updated = await prisma.fine.updateMany({
    where: { id: fineId, paidAt: null },
    data: { paidAt: now() },
  });
  if (updated.count === 0) return { error: "Bu ceza zaten ödenmiş ya da bulunamadı." };
  revalidatePath("/admin", "layout");
}

/** Üye kitabı raftan almadıysa ödünç kaydını iptal eder; nüsha tekrar müsait olur. Ceza oluşmaz. */
export async function cancelLoan(loanId: number): Promise<ActionResult> {
  await requireAdmin();
  if (invalid(loanId)) return { error: "Geçersiz kayıt." };

  const updated = await prisma.loan.updateMany({
    where: { id: loanId, returnedAt: null, cancelledAt: null },
    data: { cancelledAt: now() },
  });
  if (updated.count === 0) return { error: "Bu ödünç zaten iade edilmiş ya da iptal edilmiş." };
  revalidatePath("/admin", "layout");
}
