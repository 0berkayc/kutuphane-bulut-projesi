"use client";

import { useState, useTransition } from "react";

type FormState = { error?: string; success?: string } | undefined;

export default function CategoryForm({ action }: { action: (formData: FormData) => Promise<FormState> }) {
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
        <input
          name="name"
          type="text"
          required
          minLength={2}
          maxLength={40}
          placeholder="Yeni tür adı"
          className="w-48 rounded-lg border border-sand-300 bg-paper px-3 py-1.5 text-sm outline-none focus:border-coffee-700 focus:ring-1 focus:ring-coffee-700"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-full border border-sand-300 px-3 py-1.5 text-sm hover:bg-sand-100 disabled:opacity-60"
        >
          {pending ? "Ekleniyor..." : "Tür ekle"}
        </button>
      </div>
      {state?.error && <p role="alert" className="mt-2 text-sm text-red-700">{state.error}</p>}
      {state?.success && <p role="status" className="mt-2 text-sm text-sage-800">{state.success}</p>}
    </form>
  );
}
