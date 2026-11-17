"use client";

import { useState, useTransition } from "react";

type Result = { error?: string } | undefined;

const styles = {
  outline: "rounded-full border border-sand-300 px-3 py-1.5 text-sm hover:bg-sand-100 disabled:opacity-50",
  primary: "rounded-full bg-coffee-800 px-3 py-1.5 text-sm text-coffee-50 hover:bg-coffee-900 disabled:opacity-50",
  subtle: "text-sm text-sand-500 underline-offset-2 hover:text-red-700 hover:underline disabled:opacity-50",
};

type Props = {
  action: () => Promise<Result>;
  label: string;
  confirmText?: string;
  variant?: keyof typeof styles;
};

export default function ActionButton({ action, label, confirmText, variant = "outline" }: Props) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  function onClick() {
    if (confirmText && !window.confirm(confirmText)) return;
    setError(undefined);
    startTransition(async () => {
      const result = await action();
      if (result?.error) setError(result.error);
    });
  }

  return (
    <span className="inline-flex flex-col items-start">
      <button type="button" onClick={onClick} disabled={pending} className={styles[variant]}>
        {pending ? "İşleniyor..." : label}
      </button>
      {error && (
        <span role="alert" className="mt-1 text-xs text-red-700">
          {error}
        </span>
      )}
    </span>
  );
}
