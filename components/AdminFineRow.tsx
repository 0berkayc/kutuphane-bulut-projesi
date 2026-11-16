import { markFinePaid } from "@/app/actions/admin";
import { formatTL } from "@/lib/format";
import ActionButton from "./ActionButton";

type Props = {
  fine: { id: number; daysLate: number; amount: number; loan: { copy: { book: { title: string } } } };
};

export default function AdminFineRow({ fine }: Props) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <span>
        {fine.loan.copy.book.title} · {fine.daysLate} gün · {formatTL(fine.amount)}
      </span>
      <ActionButton
        action={markFinePaid.bind(null, fine.id)}
        label="Ödendi olarak işaretle"
        confirmText={`${formatTL(fine.amount)} ceza elden ödendi olarak işaretlensin mi?`}
      />
    </li>
  );
}
