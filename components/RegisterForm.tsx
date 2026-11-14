"use client";

import { useActionState } from "react";
import { register } from "@/app/actions/auth";

const input =
  "w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700";

export default function RegisterForm() {
  const [state, action, pending] = useActionState(register, undefined);

  return (
    <form action={action} className="space-y-4">
      {state?.error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      <div>
        <label htmlFor="name" className="mb-1 block text-sm font-medium">Ad soyad</label>
        <input id="name" name="name" type="text" required autoComplete="name" defaultValue={state?.name} className={input} />
      </div>
      <div>
        <label htmlFor="email" className="mb-1 block text-sm font-medium">E-posta</label>
        <input id="email" name="email" type="email" required autoComplete="email" defaultValue={state?.email} className={input} />
      </div>
      <div>
        <label htmlFor="password" className="mb-1 block text-sm font-medium">Şifre</label>
        <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className={input} />
        <p className="mt-1 text-xs text-stone-500">En az 8 karakter.</p>
      </div>
      <div>
        <label htmlFor="confirm" className="mb-1 block text-sm font-medium">Şifre (tekrar)</label>
        <input id="confirm" name="confirm" type="password" required autoComplete="new-password" className={input} />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-60"
      >
        {pending ? "Kaydediliyor..." : "Kayıt ol"}
      </button>
    </form>
  );
}
