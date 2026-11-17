export const primaryAction =
  "rounded-full bg-coffee-800 px-4 py-2 text-sm font-medium text-coffee-50 hover:bg-coffee-900";
export const secondaryAction =
  "rounded-full border border-sand-300 px-4 py-2 text-sm font-medium hover:bg-sand-100";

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
      <p className="font-serif text-7xl font-semibold text-coffee-300">{code}</p>
      <h1 className="mt-4 text-2xl font-semibold">{title}</h1>
      <p className="mt-2 text-sand-600">{message}</p>
      {children && <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>}
      {detail && <p className="mt-6 text-xs text-sand-400">{detail}</p>}
    </div>
  );
}
