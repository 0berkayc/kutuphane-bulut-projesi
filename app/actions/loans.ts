"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { borrowBlocker } from "@/lib/borrowing";
import { DAY_MS, LOAN_DAYS, now } from "@/lib/rules";

export type BorrowState = { error?: string } | undefined;

class BorrowError extends Error {}

function isUniqueViolation(e: unknown) {
  return typeof e === "object" && e !== null && (e as { code?: unknown }).code === "P2002";
}

export async function borrowBook(bookId: number, _prev: BorrowState, _formData: FormData): Promise<BorrowState> {
  // Her işlemde yetki yeniden kontrol edilir (sayfadaki kontrole güvenilmez)
  const user = await requireUser();
  if (user.role !== "USER") return { error: "Yönetici hesabıyla kitap ödünç alınamaz." };
  if (!Number.isInteger(bookId) || bookId <= 0) return { error: "Geçersiz kitap." };

  let code: string;
  try {
    // Kontrol, nüsha seçimi ve kayıt tek veritabanı işleminde yapılır
    code = await prisma.$transaction(async (tx) => {
      const blocker = await borrowBlocker(tx, user.id, bookId);
      if (blocker) throw new BorrowError(blocker);

      // Aktif ödüncü olmayan ilk nüshayı sistem seçer
      const copy = await tx.copy.findFirst({
        where: {
          bookId,
          isActive: true,
          loans: { none: { returnedAt: null, cancelledAt: null } },
        },
        orderBy: { code: "asc" },
        select: { id: true, code: true },
      });
      if (!copy) throw new BorrowError("Bu kitabın şu an müsait nüshası yok.");

      const borrowedAt = now();
      await tx.loan.create({
        data: {
          userId: user.id,
          copyId: copy.id,
          borrowedAt,
          dueDate: new Date(borrowedAt.getTime() + LOAN_DAYS * DAY_MS),
        },
      });
      return copy.code;
    });
  } catch (e) {
    if (e instanceof BorrowError) return { error: e.message };
    // İki üye son nüshaya aynı anda bastıysa veritabanındaki "kopya başına tek aktif ödünç" kuralı ikincisini reddeder
    if (isUniqueViolation(e)) {
      return { error: "Bu kitabın son nüshası az önce başka bir üye tarafından alındı." };
    }
    throw e;
  }

  redirect(`/profile?borrowed=${encodeURIComponent(code)}`);
}
