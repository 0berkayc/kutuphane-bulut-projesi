const PALETTE = [
  "bg-emerald-800 text-emerald-50",
  "bg-amber-700 text-amber-50",
  "bg-sky-800 text-sky-50",
  "bg-rose-800 text-rose-50",
  "bg-violet-800 text-violet-50",
  "bg-teal-700 text-teal-50",
  "bg-stone-700 text-stone-50",
];

type Props = {
  title: string;
  coverUrl?: string | null;
  categoryId: number;
  categoryName: string;
  className?: string;
};

export default function BookCover({ title, coverUrl, categoryId, categoryName, className = "" }: Props) {
  if (coverUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={coverUrl}
        alt={`${title} kapağı`}
        className={`aspect-[2/3] w-full rounded-md object-cover shadow-sm ${className}`}
      />
    );
  }

  // Kapak resmi yoksa: kategoriye göre renklenen, kitap sırtı çizgili yer tutucu
  const color = PALETTE[categoryId % PALETTE.length];
  return (
    <div
      role="img"
      aria-label={`${title} kapağı`}
      className={`relative aspect-[2/3] w-full overflow-hidden rounded-md shadow-sm ${color} ${className}`}
    >
      <div className="absolute inset-y-0 left-0 w-2 bg-black/20" />
      <div className="flex h-full flex-col justify-between p-4 pl-6">
        <span className="text-[10px] uppercase tracking-widest opacity-80">{categoryName}</span>
        <span className="font-serif text-6xl leading-none opacity-90">{title.charAt(0)}</span>
        <div className="h-px w-10 bg-current opacity-50" />
      </div>
    </div>
  );
}
