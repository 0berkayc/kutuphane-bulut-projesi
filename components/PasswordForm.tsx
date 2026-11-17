"use client";

import { useActionState } from "react";
import { changePassword } from "@/app/actions/auth";
import RetryCountdown from "./RetryCountdown";

const input =
  "w-full rounded-lg border border-sand-300 bg-paper px-3 py-2 text-sm outline-none focus:border-coffee-700 focus:ring-1 focus:ring-coffee-700";

export default function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, undefined);

  return (
    <form action={action} className="space-y-4">
      {state?.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.retryAfter ? <RetryCountdown key={state.at} seconds={state.retryAfter} /> : state.error}
        </p>
      )}
      {state?.success && (
        <p role="status" className="rounded-lg bg-sage-50 px-3 py-2 text-sm text-sage-800">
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
        <p className="mt-1 text-xs text-sand-500">En az 8, en fazla 72 karakter.</p>
      </div>
      <div>
        <label htmlFor="confirm" className="mb-1 block text-sm font-medium">Yeni şifre (tekrar)</label>
        <input id="confirm" name="confirm" type="password" required autoComplete="new-password" className={input} />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-coffee-800 px-5 py-2 text-sm font-medium text-coffee-50 hover:bg-coffee-900 disabled:opacity-60"
      >
        {pending ? "Kaydediliyor..." : "Şifreyi değiştir"}
      </button>
    </form>
  );
}
