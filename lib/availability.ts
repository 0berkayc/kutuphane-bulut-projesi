type CopyWithLoans = { loans: { dueDate: Date }[] };

/**
 * Müsaitlik kayıtlı bir alandan değil, ödünç kayıtlarından hesaplanır.
 * `loans` yalnızca aktif (iade edilmemiş, iptal edilmemiş) ödünçleri içermelidir.
 */
export function availability(copies: CopyWithLoans[]) {
  const total = copies.length;
  const borrowed = copies.filter((c) => c.loans.length > 0);
  const available = total - borrowed.length;
  const dueDates = borrowed.flatMap((c) => c.loans.map((l) => l.dueDate.getTime()));
  // Hepsi ödünçteyse: en erken iade tarihi, kitabın tekrar müsait olabileceği en erken tarih
  const nextAvailable = available === 0 && dueDates.length > 0 ? new Date(Math.min(...dueDates)) : null;
  return { total, available, nextAvailable };
}
