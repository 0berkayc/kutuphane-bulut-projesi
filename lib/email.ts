// E-posta biçim denetimi. Adresin gerçekten var olup olmadığına bakılmaz (DNS/MX kontrolü yok);
// uygulama e-posta göndermediği için adres burada kullanıcı adı işlevi görür.

const MAX_TOTAL = 254; // adresin tamamı
const MAX_LOCAL = 64; // @ işaretinden önceki kısım
const MAX_LABEL = 63; // alan adındaki her bölüm

// Yalnızca belirli uzantılara izin vermek istersen doldur, örn: ["com", "edu.tr", "com.tr"].
// null: biçimi geçerli olan her uzantı kabul edilir.
const ALLOWED_SUFFIXES: string[] | null = null;

// Harf, rakam ve yaygın özel karakterler; nokta yalnızca aralarda ve tek tek olabilir
const LOCAL_RE = /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/;
// Alan adı bölümü: harf/rakamla başlar ve biter, ortada tire olabilir
const LABEL_RE = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;
// Son bölüm (uzantı): yalnızca harf, en az 2
const TLD_RE = /^[a-z]{2,}$/;

/** Adres geçerliyse null, değilse kullanıcıya gösterilecek Türkçe hata mesajını döndürür. Girdi küçük harfe çevrilmiş olmalı. */
export function validateEmail(email: string): string | null {
  const generic = "Geçerli bir e-posta adresi girin.";

  if (email.length > MAX_TOTAL) return `E-posta adresi en fazla ${MAX_TOTAL} karakter olabilir.`;

  // Türkçe ve diğer ASCII dışı harfler: e-posta sağlayıcıları (Gmail vb.) bunlara izin vermez
  if (/[^\x00-\x7F]/.test(email)) {
    return "E-posta adresinde Türkçe karakter (ç, ğ, ı, ö, ş, ü) kullanılamaz.";
  }

  const parts = email.split("@");
  if (parts.length !== 2) return generic;
  const [local, domain] = parts;

  if (local.length === 0) return generic;
  if (local.length > MAX_LOCAL) return `E-posta adresinde @ işaretinden önceki kısım en fazla ${MAX_LOCAL} karakter olabilir.`;
  if (!LOCAL_RE.test(local)) return generic;

  const labels = domain.split(".");
  if (labels.length < 2) return generic; // en az bir nokta
  if (!labels.every((l) => l.length <= MAX_LABEL && LABEL_RE.test(l))) return generic;
  if (!TLD_RE.test(labels[labels.length - 1])) return generic;

  if (ALLOWED_SUFFIXES && !ALLOWED_SUFFIXES.some((s) => domain.endsWith(`.${s}`))) {
    return `Yalnızca şu uzantılara izin veriliyor: ${ALLOWED_SUFFIXES.map((s) => `.${s}`).join(", ")}`;
  }
  return null;
}
