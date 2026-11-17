// Kapak resmi yoksa çizilen bez ciltli kapak. Renk türe göre seçilir: aynı türdeki kitaplar aynı cilt rengini taşır.
// @container: kapak küçükken (profil, raf) yalnızca baş harf, büyükken başlık ve yazar yazılır.
const CLOTH = [
  { cloth: "#4b3124", ink: "#eadcc2" }, // espresso
  { cloth: "#7b4f2e", ink: "#f5e6cc" }, // tarçın
  { cloth: "#59613f", ink: "#eee8d2" }, // zeytin
  { cloth: "#6c2e28", ink: "#f2ddc9" }, // bordo
  { cloth: "#2e3d45", ink: "#e6e1d2" }, // mürekkep
  { cloth: "#9c6b3a", ink: "#fcf0db" }, // karamel
  { cloth: "#3d4937", ink: "#e8e3ce" }, // orman
];

type Props = {
  title: string;
  author?: string;
  coverUrl?: string | null;
  categoryId: number;
  categoryName: string;
  className?: string;
};

const frame = "rounded-[3px_8px_8px_3px] shadow-[0_12px_22px_-14px_rgba(54,34,26,0.7)]";

export default function BookCover({ title, author, coverUrl, categoryId, categoryName, className = "" }: Props) {
  if (coverUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={coverUrl}
        alt={`${title} kapağı`}
        className={`aspect-[2/3] w-full object-cover ${frame} ${className}`}
      />
    );
  }

  const c = CLOTH[categoryId % CLOTH.length];

  return (
    <div
      role="img"
      aria-label={`${title} kapağı`}
      className={`@container relative aspect-[2/3] w-full overflow-hidden ${frame} ${className}`}
      style={{ backgroundColor: c.cloth, color: c.ink }}
    >
      {/* bez dokusu */}
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.08]"
        style={{ backgroundImage: "repeating-linear-gradient(45deg, currentColor 0 1px, transparent 1px 4px)" }}
      />
      {/* cilt sırtı ve menteşe çizgisi */}
      <div aria-hidden className="absolute inset-y-0 left-0 w-[7%] bg-black/25" />
      <div aria-hidden className="absolute inset-y-0 left-[7%] w-px bg-white/15" />

      {/* yaldız çerçeve ve yazılar */}
      <div
        className="absolute inset-y-[6%] left-[15%] right-[7%] flex flex-col items-center justify-between border px-[7%] py-[9%] text-center"
        style={{ borderColor: `${c.ink}55` }}
      >
        <span className="hidden text-[length:6.5cqw] leading-tight opacity-75 @[7rem]:line-clamp-1">{categoryName}</span>

        <span className="font-serif text-[length:40cqw] leading-none @[7rem]:hidden">{title.charAt(0)}</span>
        <span className="hidden font-serif text-[length:10cqw] font-semibold leading-[1.15] @[7rem]:line-clamp-4">
          {title}
        </span>

        <span aria-hidden className="hidden h-px w-1/4 bg-current opacity-40 @[7rem]:block" />
        {author && (
          <span className="hidden text-[length:6.5cqw] italic leading-tight opacity-85 @[7rem]:line-clamp-2">{author}</span>
        )}
      </div>
    </div>
  );
}
