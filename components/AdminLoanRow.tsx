import { cancelLoan, returnLoan } from "@/app/actions/admin";
import { formatDate, formatTL } from "@/lib/format";
import { daysLate, daysLeft, fineFor } from "@/lib/rules";
import ActionButton from "./ActionButton";

type Props = {
  loan: { id: number; dueDate: Date; copy: { code: string; book: { title: string } } };
};

// Üyenin elindeki bir kitap: durum + iade/iptal işlemleri. <ul> içinde kullanılır.
export default function AdminLoanRow({ loan }: Props) {
  const late = daysLate(loan.dueDate);
  const left = daysLeft(loan.dueDate);
  const title = loan.copy.book.title;

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
      <div>
        <p className="font-medium">{title}</p>
        <p className="text-stone-600">
          <span className="font-mono">{loan.copy.code}</span> · son iade {formatDate(loan.dueDate)}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {late > 0 ? (
          <span className="text-red-700">
            {late} gün gecikti · {formatTL(fineFor(late))}
          </span>
        ) : (
          <span className={left <= 7 ? "text-amber-800" : "text-emerald-800"}>
            {left === 0 ? "Son gün bugün" : `${left} gün kaldı`}
          </span>
        )}
        <ActionButton
          action={returnLoan.bind(null, loan.id)}
          label="İade al"
          variant="primary"
          confirmText={
            late > 0
              ? `"${title}" iade alınsın mı?\n${late} gün gecikme nedeniyle ${formatTL(fineFor(late))} ceza oluşturulacak.`
              : `"${title}" iade alınsın mı?`
          }
        />
        <ActionButton
          action={cancelLoan.bind(null, loan.id)}
          label="Kaydı iptal et"
          variant="subtle"
          confirmText={`"${title}" ödünç kaydı iptal edilsin mi?\nÜye kitabı almadıysa kullan. Ceza oluşmaz, nüsha tekrar müsait olur.`}
        />
      </div>
    </li>
  );
}
