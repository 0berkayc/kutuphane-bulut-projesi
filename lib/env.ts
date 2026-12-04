// Uygulama açılırken ortam değişkenlerini denetler. Eksik ya da hatalı ayarla
// sunucu hiç başlamaz; böylece hata ilk istekte değil, açılışta ve açık bir mesajla görülür.

const PLACEHOLDERS = ["degistir_beni", "en_az_32_karakterlik_rastgele_bir_deger_yaz"];

export function validateEnv() {
  const env = process.env;
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!env.DATABASE_URL) {
    errors.push("DATABASE_URL tanımlı değil.");
  } else if (!/^postgres(ql)?:\/\//.test(env.DATABASE_URL)) {
    errors.push("DATABASE_URL postgresql:// ile başlamalı.");
  } else if (PLACEHOLDERS.some((p) => env.DATABASE_URL!.includes(p))) {
    warnings.push("DATABASE_URL içindeki veritabanı şifresi örnek değerde. Bulutta mutlaka değiştir.");
  }

  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) {
    errors.push("SESSION_SECRET en az 32 karakter olmalı. Üretmek için: openssl rand -base64 32");
  } else if (PLACEHOLDERS.includes(env.SESSION_SECRET)) {
    errors.push("SESSION_SECRET hâlâ .env.example'daki örnek değerde. openssl rand -base64 32 ile yenisini üret.");
  }

  if (env.COOKIE_SECURE !== undefined && !["true", "false"].includes(env.COOKIE_SECURE)) {
    errors.push('COOKIE_SECURE yalnızca "true" ya da "false" olabilir.');
  }

  for (const w of warnings) console.warn(`[env] Uyarı: ${w}`);

  if (errors.length > 0) {
    console.error(`[env] Ortam değişkenleri hatalı, sunucu başlatılmadı:\n  - ${errors.join("\n  - ")}`);
    process.exit(1);
  }
}
