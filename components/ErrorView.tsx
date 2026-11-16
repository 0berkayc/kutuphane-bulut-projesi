export const primaryAction =
  "rounded-md bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900";
export const secondaryAction =
  "rounded-md border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-100";

type Props = {
  code: string;
  title: string;
  message: string;
  detail?: string;
  children?: React.ReactNode; // eylem butonları / bağlantıları
};

export default function ErrorView({ code, title, message, detail, children }: Props) {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <p className="text-6xl font-semibold text-emerald-800">{code}</p>
      <h1 className="mt-4 text-2xl font-semibold">{title}</h1>
      <p className="mt-2 text-stone-600">{message}</p>
      {children && <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>}
      {detail && <p className="mt-6 text-xs text-stone-400">{detail}</p>}
    </div>
  );
}
