"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { DAY_MS, EXTENSION_DAYS, daysLate, fineFor, now } from "@/lib/rules";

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

class RequestError extends Error {}

/** Talebi onaylar: iade tarihi EXTENSION_DAYS gün uzar, ödünç "uzatıldı" olur. Hepsi tek işlemde. */
export async function approveExtension(requestId: number): Promise<ActionResult> {
  await requireAdmin();
  if (invalid(requestId)) return { error: "Geçersiz kayıt." };

  try {
    await prisma.$transaction(async (tx) => {
      const request = await tx.extensionRequest.findUnique({ where: { id: requestId }, select: { loanId: true } });
      if (!request) throw new RequestError("Talep bulunamadı.");

      const decided = await tx.extensionRequest.updateMany({
        where: { id: requestId, status: "PENDING" },
        data: { status: "APPROVED", decidedAt: now() },
      });
      if (decided.count === 0) throw new RequestError("Bu talep zaten karara bağlanmış.");

      const loan = await tx.loan.findFirst({
        where: { id: request.loanId, returnedAt: null, cancelledAt: null, extended: false },
        select: { dueDate: true },
      });
      // Hata fırlatılırsa işlem geri alınır, talep "onaylandı" olarak kalmaz
      if (!loan) throw new RequestError("Ödünç artık aktif değil ya da süresi zaten uzatılmış. Talep onaylanamaz.");

      await tx.loan.update({
        where: { id: request.loanId },
        data: { extended: true, dueDate: new Date(loan.dueDate.getTime() + EXTENSION_DAYS * DAY_MS) },
      });
    });
  } catch (e) {
    if (e instanceof RequestError) return { error: e.message };
    throw e;
  }
  revalidatePath("/admin", "layout");
}

export async function rejectExtension(requestId: number): Promise<ActionResult> {
  await requireAdmin();
  if (invalid(requestId)) return { error: "Geçersiz kayıt." };

  const updated = await prisma.extensionRequest.updateMany({
    where: { id: requestId, status: "PENDING" },
    data: { status: "REJECTED", decidedAt: now() },
  });
  if (updated.count === 0) return { error: "Bu talep zaten karara bağlanmış ya da bulunamadı." };
  revalidatePath("/admin", "layout");
}

export type SuspendState = { error?: string; success?: string } | undefined;
const MAX_REASON = 200;

/** Üyeyi askıya alır: giriş yapamaz, açık oturumları kapanır. Kayıtları (ödünç, ceza) silinmez. */
export async function suspendUser(userId: number, formData: FormData): Promise<SuspendState> {
  await requireAdmin();
  if (invalid(userId)) return { error: "Geçersiz üye." };

  const reason = String(formData.get("reason") ?? "").trim();
  if (reason.length > MAX_REASON) return { error: `Gerekçe en fazla ${MAX_REASON} karakter olabilir.` };

  // Yalnızca üye rolü askıya alınabilir: admin kendini ya da başka bir admini kilitleyemez
  const updated = await prisma.user.updateMany({
    where: { id: userId, role: "USER", suspendedAt: null },
    data: {
      suspendedAt: now(),
      suspendReason: reason || null,
      tokenVersion: { increment: 1 }, // askı kaldırılsa bile eski oturum çerezleri canlanmaz
    },
  });
  if (updated.count === 0) return { error: "Üye bulunamadı ya da zaten askıda." };

  revalidatePath("/admin", "layout");
  return { success: "Hesap askıya alındı. Üyenin açık oturumları kapatıldı." };
}

export async function unsuspendUser(userId: number): Promise<ActionResult> {
  await requireAdmin();
  if (invalid(userId)) return { error: "Geçersiz üye." };

  const updated = await prisma.user.updateMany({
    where: { id: userId, role: "USER", suspendedAt: { not: null } },
    data: { suspendedAt: null, suspendReason: null },
  });
  if (updated.count === 0) return { error: "Üye bulunamadı ya da askıda değil." };
  revalidatePath("/admin", "layout");
}
