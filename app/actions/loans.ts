"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { borrowBlocker } from "@/lib/borrowing";
import { DAY_MS, LOAN_DAYS, now } from "@/lib/rules";

export type BorrowState = { error?: string } | undefined;

class BorrowError extends Error {}

function isUniqueViolation(e: unknown) {
  return typeof e === "object" && e !== null && (e as { code?: unknown }).code === "P2002";
}

// useActionState imzası gereği ilk iki parametre verilir ama kullanılmaz
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function borrowBook(bookId: number, _prev: BorrowState, _formData: FormData): Promise<BorrowState> {
  // Her işlemde yetki yeniden kontrol edilir (sayfadaki kontrole güvenilmez)
  const user = await requireUser();
  if (user.role !== "USER") return { error: "Yönetici hesabıyla kitap ödünç alınamaz." };
  if (!Number.isInteger(bookId) || bookId <= 0) return { error: "Geçersiz kitap." };

  let code: string;
  try {
    // Kontrol, nüsha seçimi ve kayıt tek veritabanı işleminde yapılır
    code = await prisma.$transaction(async (tx) => {
      // Aynı üyenin eş zamanlı iki isteği "en fazla 3 kitap" sınırını aşmasın diye üye başına kilit alınır.
      // İkinci istek, birincinin işlemi bitene kadar burada bekler ve sonra güncel durumu görür.
      // Kilit işlem bitince kendiliğinden kalkar.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${user.id}::bigint)`;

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

type ActionResult = { error?: string } | undefined;

/** Üye, kendi aktif ödüncü için uzatma talebi açar. Karar admine aittir. */
export async function requestExtension(loanId: number): Promise<ActionResult> {
  const user = await requireUser();
  if (user.role !== "USER") return { error: "Yönetici hesabıyla uzatma talep edilemez." };
  if (!Number.isInteger(loanId) || loanId <= 0) return { error: "Geçersiz kayıt." };

  // Yalnızca kendi ödüncü için talep açabilir (userId koşulu)
  const loan = await prisma.loan.findFirst({
    where: { id: loanId, userId: user.id, returnedAt: null, cancelledAt: null },
    select: {
      extended: true,
      dueDate: true,
      extensionRequests: { where: { status: "PENDING" }, select: { id: true } },
    },
  });
  if (!loan) return { error: "Ödünç kaydı bulunamadı." };
  if (loan.extended) return { error: "Bu ödüncün süresi zaten bir kez uzatıldı." };
  if (loan.dueDate < now()) return { error: "Süresi geçmiş kitap için uzatma talep edilemez." };
  if (loan.extensionRequests.length > 0) return { error: "Bu ödünç için bekleyen bir talebin zaten var." };

  try {
    await prisma.extensionRequest.create({ data: { loanId } });
  } catch (e) {
    // iki istek aynı anda gelirse veritabanındaki "ödünç başına tek bekleyen talep" kuralı devreye girer
    if (isUniqueViolation(e)) return { error: "Bu ödünç için bekleyen bir talebin zaten var." };
    throw e;
  }
  revalidatePath("/profile");
}
