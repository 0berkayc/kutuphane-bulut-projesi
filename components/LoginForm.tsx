"use client";

import { useActionState } from "react";
import { login } from "@/app/actions/auth";
import RetryCountdown from "./RetryCountdown";

const input =
  "w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700";

export default function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);

  return (
    <form action={action} className="space-y-4">
      {state?.error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.retryAfter ? <RetryCountdown key={state.at} seconds={state.retryAfter} /> : state.error}
        </p>
      )}
      <div>
        <label htmlFor="email" className="mb-1 block text-sm font-medium">E-posta</label>
        <input id="email" name="email" type="email" required autoComplete="email" defaultValue={state?.email} className={input} />
      </div>
      <div>
        <label htmlFor="password" className="mb-1 block text-sm font-medium">Şifre</label>
        <input id="password" name="password" type="password" required autoComplete="current-password" className={input} />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-60"
      >
        {pending ? "Giriş yapılıyor..." : "Giriş yap"}
      </button>
    </form>
  );
}
