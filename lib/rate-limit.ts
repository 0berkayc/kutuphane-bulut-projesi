import { prisma } from "./prisma";
import { now } from "./rules";

export const MAX_FAILED_ATTEMPTS = 5; // bu kadar hatalı denemeden sonra kilitlenir
export const LOCK_SECONDS = 30; // kilit süresi
const WINDOW_MS = 15 * 60 * 1000; // bu süreden eski hatalı denemeler sayılmaz
const CLEANUP_MS = 24 * 60 * 60 * 1000; // bir günden eski kayıtlar silinir

/** Anahtar kilitliyse kalan saniyeyi döndürür, değilse 0. Doğru şifre girilse bile kilit sürerken reddedilmelidir. */
export async function checkLock(key: string): Promise<number> {
  const row = await prisma.authAttempt.findUnique({ where: { key } });
  if (!row) return 0;

  const current = now();
  if (row.lockedUntil && row.lockedUntil > current) {
    return Math.ceil((row.lockedUntil.getTime() - current.getTime()) / 1000);
  }
  // Eski hatalar unutulur: dört yanlış deneme geçen hafta kalmışsa bugünkü ilk yanlış "beşinci" sayılmaz
  if (row.lastFailedAt.getTime() < current.getTime() - WINDOW_MS) {
    await prisma.authAttempt.deleteMany({ where: { key } });
  }
  return 0;
}

/** Hatalı denemeyi kaydeder. Sınır aşıldıysa kilitler ve kilit süresini (saniye) döndürür, yoksa 0. */
export async function recordFailure(key: string): Promise<number> {
  const current = now();
  const row = await prisma.authAttempt.upsert({
    where: { key },
    create: { key, failedCount: 1, lastFailedAt: current },
    update: { failedCount: { increment: 1 }, lastFailedAt: current },
  });

  // Bakım: tabloda yabancı e-postalardan gelen eski kayıtlar birikmesin
  await prisma.authAttempt.deleteMany({
    where: { lastFailedAt: { lt: new Date(current.getTime() - CLEANUP_MS) } },
  });

  if (row.failedCount >= MAX_FAILED_ATTEMPTS) {
    await prisma.authAttempt.update({
      where: { key },
      data: { failedCount: 0, lockedUntil: new Date(current.getTime() + LOCK_SECONDS * 1000) },
    });
    return LOCK_SECONDS;
  }
  return 0;
}

/** Başarılı girişte sayaç sıfırlanır. */
export async function clearFailures(key: string) {
  await prisma.authAttempt.deleteMany({ where: { key } });
}
