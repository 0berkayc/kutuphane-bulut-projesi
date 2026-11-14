import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

const field =
  "w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700";
const label = "mb-1 block text-sm font-medium";

export default async function NewBookPage() {
  await requireAdmin();
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="max-w-xl">
      <Link href="/admin/books" className="text-sm text-stone-600 hover:text-emerald-800">
        ← Kitaplar
      </Link>
      <h2 className="mt-3 text-lg font-semibold">Yeni kitap ekle</h2>

      <form className="mt-4 space-y-4">
        <div>
          <label htmlFor="title" className={label}>Kitap adı</label>
          <input id="title" name="title" type="text" required className={field} />
        </div>
        <div>
          <label htmlFor="author" className={label}>Yazar</label>
          <input id="author" name="author" type="text" required className={field} />
        </div>
        <div>
          <label htmlFor="category" className={label}>Tür</label>
          <select id="category" name="category" required defaultValue="" className={field}>
            <option value="" disabled>Tür seç</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="copies" className={label}>Nüsha sayısı</label>
          <input id="copies" name="copies" type="number" min={1} defaultValue={1} required className={`${field} w-32`} />
          <p className="mt-1 text-xs text-stone-500">Her nüshaya otomatik benzersiz bir kod verilir (ör. KTP-0030).</p>
        </div>
        <div>
          <label htmlFor="coverUrl" className={label}>Kapak resmi adresi (isteğe bağlı)</label>
          <input id="coverUrl" name="coverUrl" type="url" placeholder="https://..." className={field} />
          <p className="mt-1 text-xs text-stone-500">Boş bırakılırsa türe göre renkli bir kapak çizilir.</p>
        </div>
        <div>
          <label htmlFor="description" className={label}>Açıklama (isteğe bağlı)</label>
          <textarea id="description" name="description" rows={4} className={field} />
        </div>
        <button
          type="button"
          disabled
          className="rounded-md bg-emerald-800 px-5 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          Kaydet
        </button>
      </form>
    </div>
  );
}
