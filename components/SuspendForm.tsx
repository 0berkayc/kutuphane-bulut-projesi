"use client";

import { useState, useTransition } from "react";

type State = { error?: string; success?: string } | undefined;

export default function SuspendForm({ action, name }: { action: (formData: FormData) => Promise<State>; name: string }) {
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<State>();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!window.confirm(`${name} adlı üyenin hesabı askıya alınsın mı?\nGiriş yapamaz ve açık oturumları kapanır.`)) return;
    const formData = new FormData(e.currentTarget);
    setState(undefined);
    startTransition(async () => setState(await action(formData)));
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      {state?.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      )}
      <div>
        <label htmlFor="reason" className="mb-1 block text-sm font-medium">Gerekçe (isteğe bağlı)</label>
        <input
          id="reason"
          name="reason"
          type="text"
          maxLength={200}
          placeholder="Örn. iade edilmeyen kitaplar"
          className="w-full rounded-lg border border-sand-300 bg-paper px-3 py-2 text-sm outline-none focus:border-coffee-700 focus:ring-1 focus:ring-coffee-700"
        />
        <p className="mt-1 text-xs text-sand-500">Üye giriş yapmaya çalışınca bu gerekçeyi görür.</p>
      </div>
      <button
        type="submit"
        disabled={pending}
        className="rounded-full border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-60"
      >
        {pending ? "İşleniyor..." : "Hesabı askıya al"}
      </button>
    </form>
  );
}
