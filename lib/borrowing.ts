import { prisma } from "./prisma";
import { MAX_ACTIVE_LOANS, now } from "./rules";

// Hem prisma hem de işlem (tx) istemcisi kabul edilir
type Db = Pick<typeof prisma, "loan" | "fine">;

/**
 * Üyenin bu kitabı ödünç almasını engelleyen bir sebep varsa Türkçe mesajını döndürür, yoksa null.
 * Müsait nüsha kontrolü burada değil, ödünç işleminde yapılır.
 */
export async function borrowBlocker(db: Db, userId: number, bookId: number): Promise<string | null> {
  const unpaidFines = await db.fine.count({ where: { userId, paidAt: null } });
  if (unpaidFines > 0) {
    return "Ödenmemiş cezan olduğu için yeni kitap alamazsın. Cezanı kütüphaneciye elden öde.";
  }

  const active = await db.loan.findMany({
    where: { userId, returnedAt: null, cancelledAt: null },
    select: { dueDate: true, copy: { select: { bookId: true } } },
  });
  const today = now();

  if (active.some((l) => l.dueDate < today)) {
    return "Süresi geçmiş bir kitabın var. Yeni kitap almadan önce onu iade etmelisin.";
  }
  if (active.length >= MAX_ACTIVE_LOANS) {
    return `Aynı anda en fazla ${MAX_ACTIVE_LOANS} kitap ödünç alabilirsin.`;
  }
  if (active.some((l) => l.copy.bookId === bookId)) {
    return "Bu kitabın bir nüshası zaten sende.";
  }
  return null;
}
