"use client";

import { useActionState } from "react";
import { changePassword } from "@/app/actions/auth";
import RetryCountdown from "./RetryCountdown";

const input =
  "w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700";

export default function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, undefined);

  return (
    <form action={action} className="space-y-4">
      {state?.error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.retryAfter ? <RetryCountdown key={state.at} seconds={state.retryAfter} /> : state.error}
        </p>
      )}
      {state?.success && (
        <p role="status" className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {state.success}
        </p>
      )}
      <div>
        <label htmlFor="current" className="mb-1 block text-sm font-medium">Mevcut şifre</label>
        <input id="current" name="current" type="password" required autoComplete="current-password" className={input} />
      </div>
      <div>
        <label htmlFor="next" className="mb-1 block text-sm font-medium">Yeni şifre</label>
        <input id="next" name="next" type="password" required minLength={8} autoComplete="new-password" className={input} />
        <p className="mt-1 text-xs text-stone-500">En az 8, en fazla 72 karakter.</p>
      </div>
      <div>
        <label htmlFor="confirm" className="mb-1 block text-sm font-medium">Yeni şifre (tekrar)</label>
        <input id="confirm" name="confirm" type="password" required autoComplete="new-password" className={input} />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-emerald-800 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-60"
      >
        {pending ? "Kaydediliyor..." : "Şifreyi değiştir"}
      </button>
    </form>
  );
}
