import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { createBook } from "@/app/actions/books";
import BookForm from "@/components/BookForm";

export default async function NewBookPage() {
  await requireAdmin();
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });

  return (
    <div className="max-w-xl">
      <Link href="/admin/books" className="text-sm text-stone-600 hover:text-emerald-800">
        ← Kitaplar
      </Link>
      <h2 className="mt-3 text-lg font-semibold">Yeni kitap ekle</h2>
      <div className="mt-4">
        <BookForm action={createBook} categories={categories} showCopies submitLabel="Kitabı ekle" />
      </div>
    </div>
  );
}
