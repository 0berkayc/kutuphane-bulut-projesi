"use client";

import { useActionState } from "react";
import { borrowBook } from "@/app/actions/loans";

export default function BorrowButton({ bookId }: { bookId: number }) {
  const [state, action, pending] = useActionState(borrowBook.bind(null, bookId), undefined);

  return (
    <form action={action}>
      {state?.error && (
        <p role="alert" className="mb-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-emerald-800 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-60"
      >
        {pending ? "İşleniyor..." : "Ödünç al"}
      </button>
    </form>
  );
}
