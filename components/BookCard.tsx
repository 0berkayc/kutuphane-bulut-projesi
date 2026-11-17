import Link from "next/link";
import { formatDate } from "@/lib/format";
import BookCover from "./BookCover";

type Props = {
  book: {
    id: number;
    title: string;
    author: string;
    coverUrl: string | null;
    categoryId: number;
    category: { name: string };
  };
  total: number;
  available: number;
  nextAvailable: Date | null;
  reason?: string; // öneri kartlarında "neden önerildi" metni
};

// <ul> içinde kullanılmak üzere <li> döndürür
export default function BookCard({ book, total, available, nextAvailable, reason }: Props) {
  return (
    <li>
      <Link href={`/books/${book.id}`} className="group block">
        <BookCover
          title={book.title}
          author={book.author}
          coverUrl={book.coverUrl}
          categoryId={book.categoryId}
          categoryName={book.category.name}
          className="transition group-hover:-translate-y-0.5 group-hover:shadow-md"
        />
        <h2 className="mt-3 line-clamp-2 font-medium leading-snug group-hover:text-coffee-800">{book.title}</h2>
        <p className="mt-0.5 text-sm text-sand-600">{book.author}</p>
        <p className="text-xs text-sand-500">{book.category.name}</p>
      </Link>
      {reason && <p className="mt-1 text-xs italic text-sand-500">{reason}</p>}
      <div className="mt-2 text-xs">
        {total === 0 ? (
          <span className="text-sand-500">Dolaşımda nüsha yok</span>
        ) : available > 0 ? (
          <span className="rounded-full bg-sage-50 px-2 py-0.5 text-sage-800">
            Müsait: {available} / {total}
          </span>
        ) : (
          <>
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-800">Müsait: 0 / {total}</span>
            {nextAvailable && <p className="mt-1 text-sand-500">Tahmini: {formatDate(nextAvailable)}</p>}
          </>
        )}
      </div>
    </li>
  );
}
