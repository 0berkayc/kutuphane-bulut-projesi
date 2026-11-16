"use client";

import { useState, useTransition } from "react";

type FormState = { error?: string; success?: string } | undefined;

type Props = {
  action: (formData: FormData) => Promise<FormState>;
  categories: { id: number; name: string }[];
  initial?: { title: string; author: string; categoryId: number; coverUrl: string | null; description: string | null };
  showCopies?: boolean;
  submitLabel: string;
};

const field =
  "w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700";
const label = "mb-1 block text-sm font-medium";

export default function BookForm({ action, categories, initial, showCopies = false, submitLabel }: Props) {
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<FormState>();

  // Normal form action yerine onSubmit: hata olursa girilen değerler silinmesin
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setState(undefined);
    startTransition(async () => {
      setState(await action(formData));
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {state?.error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      )}
      {state?.success && (
        <p role="status" className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{state.success}</p>
      )}

      <div>
        <label htmlFor="title" className={label}>Kitap adı</label>
        <input id="title" name="title" type="text" required maxLength={200} defaultValue={initial?.title} className={field} />
      </div>
      <div>
        <label htmlFor="author" className={label}>Yazar</label>
        <input id="author" name="author" type="text" required maxLength={200} defaultValue={initial?.author} className={field} />
      </div>
      <div>
        <label htmlFor="category" className={label}>Tür</label>
        <select id="category" name="category" required defaultValue={initial ? String(initial.categoryId) : ""} className={field}>
          <option value="" disabled>Tür seç</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <p className="mt-1 text-xs text-stone-500">Listede yoksa Kitaplar sayfasından yeni tür ekleyebilirsin.</p>
      </div>
      {showCopies && (
        <div>
          <label htmlFor="copies" className={label}>Nüsha sayısı</label>
          <input id="copies" name="copies" type="number" min={1} max={20} defaultValue={1} required className={`${field} w-32`} />
          <p className="mt-1 text-xs text-stone-500">Her nüshaya otomatik benzersiz bir kod verilir (ör. KTP-0030).</p>
        </div>
      )}
      <div>
        <label htmlFor="coverUrl" className={label}>Kapak resmi adresi (isteğe bağlı)</label>
        <input id="coverUrl" name="coverUrl" type="url" placeholder="https://..." defaultValue={initial?.coverUrl ?? ""} className={field} />
        <p className="mt-1 text-xs text-stone-500">Boş bırakılırsa türe göre renkli bir kapak çizilir.</p>
      </div>
      <div>
        <label htmlFor="description" className={label}>Açıklama (isteğe bağlı)</label>
        <textarea id="description" name="description" rows={4} maxLength={2000} defaultValue={initial?.description ?? ""} className={field} />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-emerald-800 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-60"
      >
        {pending ? "Kaydediliyor..." : submitLabel}
      </button>
    </form>
  );
}
