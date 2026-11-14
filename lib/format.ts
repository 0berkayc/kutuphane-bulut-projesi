const TZ = "Europe/Istanbul";

export function formatDate(d: Date) {
  return d.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: TZ });
}

export function formatShortDate(d: Date) {
  return d.toLocaleDateString("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: TZ });
}

export const formatTL = (amount: number) => `${amount} TL`;
