// Deney betiklerinin ortak yardımcıları. Bağımlılık yok, Node 20+ yeterli.
// Formlar tarayıcının JavaScript'siz gönderdiği biçimde (gizli $ACTION_ alanlarıyla) gönderilir;
// böylece uygulamada test için hiçbir değişiklik gerekmez.

export const BASE_URL = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");

const decode = (s) =>
  s.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

// HTML içinde, verilen metni içeren <form> bloğunun tüm input alanlarını döndürür
export function formFields(html, marker) {
  const forms = html.match(/<form[\s\S]*?<\/form>/g) || [];
  const form = forms.find((f) => f.includes(marker));
  if (!form) return null;
  const fields = {};
  for (const tag of form.match(/<input[^>]*>/g) || []) {
    const name = tag.match(/\sname="([^"]*)"/)?.[1];
    if (!name) continue;
    const value = tag.match(/\svalue="([^"]*)"/)?.[1] ?? "";
    fields[decode(name)] = decode(value);
  }
  return fields;
}

export async function submitForm(path, fields, cookie) {
  const body = new FormData();
  for (const [k, v] of Object.entries(fields)) body.append(k, v);
  return fetch(BASE_URL + path, {
    method: "POST",
    body,
    redirect: "manual",
    headers: cookie ? { cookie } : {},
  });
}

const sessionFrom = (res) =>
  (res.headers.getSetCookie?.() || []).map((c) => c.split(";")[0]).find((c) => c.startsWith("session="));

// Yeni bir üye kaydeder ve oturum çerezini döndürür
export async function registerUser(name, email, password = "YukTesti1234") {
  const page = await fetch(BASE_URL + "/register");
  const fields = formFields(await page.text(), "Kayıt ol");
  if (!fields) throw new Error("Kayıt formu bulunamadı. BASE_URL doğru mu, uygulama açık mı?");
  Object.assign(fields, { name, email, password, confirm: password });
  const res = await submitForm("/register", fields);
  const cookie = sessionFrom(res);
  if (!cookie) {
    const text = await res.text();
    const err = text.match(/role="alert"[^>]*>([^<]*)</)?.[1];
    throw new Error(`Kayıt başarısız (${email}): HTTP ${res.status} ${err ?? ""}`);
  }
  return cookie;
}

export function stats(latencies) {
  const s = [...latencies].sort((a, b) => a - b);
  const pct = (p) => (s.length ? s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)] : 0);
  const avg = s.length ? s.reduce((a, b) => a + b, 0) / s.length : 0;
  return { avg, p50: pct(50), p95: pct(95), p99: pct(99), max: s.at(-1) ?? 0 };
}

export const stamp = () => new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
