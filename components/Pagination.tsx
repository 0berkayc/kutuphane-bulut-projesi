import Link from "next/link";

type Props = {
  page: number;
  totalPages: number;
  hrefFor: (page: number) => string; // sayfa numarasından bağlantı üretir (filtreler korunur)
};

// 50 sayfa olsa bile tüm numaraları basmayız: 1 … 4 5 6 … 50
function pageItems(current: number, total: number): (number | "gap")[] {
  const wanted = new Set<number>([1, total]);
  for (let p = current - 2; p <= current + 2; p++) if (p >= 1 && p <= total) wanted.add(p);
  const sorted = [...wanted].sort((a, b) => a - b);

  const items: (number | "gap")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) items.push("gap");
    items.push(p);
  });
  return items;
}

const base = "min-w-9 rounded-md border px-3 py-1.5 text-center text-sm";
const idle = `${base} border-stone-300 bg-white hover:bg-stone-100`;
const current = `${base} border-emerald-800 bg-emerald-800 font-medium text-white`;
const disabled = `${base} cursor-not-allowed border-stone-200 text-stone-400`;

export default function Pagination({ page, totalPages, hrefFor }: Props) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Sayfalama" className="mt-8 flex flex-wrap items-center justify-center gap-1.5">
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} className={idle}>
          ‹ Önceki
        </Link>
      ) : (
        <span className={disabled}>‹ Önceki</span>
      )}

      {pageItems(page, totalPages).map((item, i) =>
        item === "gap" ? (
          <span key={`gap-${i}`} className="px-1 text-stone-400">
            …
          </span>
        ) : item === page ? (
          <span key={item} aria-current="page" className={current}>
            {item}
          </span>
        ) : (
          <Link key={item} href={hrefFor(item)} className={idle}>
            {item}
          </Link>
        ),
      )}

      {page < totalPages ? (
        <Link href={hrefFor(page + 1)} className={idle}>
          Sonraki ›
        </Link>
      ) : (
        <span className={disabled}>Sonraki ›</span>
      )}
    </nav>
  );
}
