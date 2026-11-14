// Kütüphane kuralları tek yerde. Arayüz ve (sonradan yazılacak) işlemler bunları kullanır.
export const LOAN_DAYS = 30; // standart ödünç süresi
export const EXTENSION_DAYS = 14; // onaylanan uzatma süresi (ödünç başına tek hak)
export const MAX_ACTIVE_LOANS = 3; // aynı anda en fazla kitap
export const FINE_PER_DAY = 2; // gecikme cezası, gün başına TL
export const DAY_MS = 24 * 60 * 60 * 1000;

/** Kaç gün gecikmiş (gecikme yoksa 0). Başlanan her gün tam gün sayılır. */
export function daysLate(dueDate: Date, now: Date = new Date()) {
  const diff = now.getTime() - dueDate.getTime();
  return diff > 0 ? Math.ceil(diff / DAY_MS) : 0;
}

/** İade tarihine kaç gün kaldı (gecikmişse negatif). */
export function daysLeft(dueDate: Date, now: Date = new Date()) {
  return Math.ceil((dueDate.getTime() - now.getTime()) / DAY_MS);
}

export const fineFor = (days: number) => days * FINE_PER_DAY;

export function now() {
  return new Date();
}
