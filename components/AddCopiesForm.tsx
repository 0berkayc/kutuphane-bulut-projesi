"use client";

import { useState, useTransition } from "react";

type FormState = { error?: string; success?: string } | undefined;

export default function AddCopiesForm({ action }: { action: (formData: FormData) => Promise<FormState> }) {
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<FormState>();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    setState(undefined);
    startTransition(async () => {
      const result = await action(formData);
      setState(result);
      if (result?.success) form.reset();
    });
  }

  return (
    <form onSubmit={onSubmit}>
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="add-copies" className="text-sm">Nüsha ekle:</label>
        <input
          id="add-copies"
          name="copies"
          type="number"
          min={1}
          max={20}
          defaultValue={1}
          required
          className="w-20 rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-emerald-800 px-3 py-1.5 text-sm text-white hover:bg-emerald-900 disabled:opacity-60"
        >
          {pending ? "Ekleniyor..." : "Ekle"}
        </button>
      </div>
      {state?.error && <p role="alert" className="mt-2 text-sm text-red-700">{state.error}</p>}
      {state?.success && <p role="status" className="mt-2 text-sm text-emerald-800">{state.success}</p>}
    </form>
  );
}
