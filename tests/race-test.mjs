// Eşzamanlılık deneyi: N farklı üye, tek müsait nüshası kalan bir kitabı AYNI ANDA ödünç almaya çalışır.
// Beklenen: tam olarak 1 başarı, diğerleri kontrollü hata ("müsait nüsha yok" / "başka bir üye aldı").
// Kullanım:  BOOK_ID=<tek nüshası müsait kitap> N=30 node tests/race-test.mjs
// Bulutta:   BASE_URL=http://<VM-IP> BOOK_ID=... node tests/race-test.mjs
// Test sonrası: admin panelinden o ödüncü "Kaydı iptal et" ile geri al.
import { writeFileSync } from "node:fs";
import { BASE_URL, formFields, registerUser, submitForm, stamp } from "./lib.mjs";

const BOOK_ID = Number(process.env.BOOK_ID);
const N = Number(process.env.N || 30);
if (!BOOK_ID) {
  console.error("BOOK_ID gerekli. Örnek: BOOK_ID=12 node tests/race-test.mjs (müsait tek nüshası olan bir kitap seç)");
  process.exit(1);
}

const KNOWN = ["müsait nüshası yok", "başka bir üye tarafından alındı"];
const runId = Date.now();
console.log(`Hedef: ${BASE_URL}/books/${BOOK_ID} | ${N} üye hazırlanıyor...`);
const users = [];
let bookTitle = "";
for (let i = 1; i <= N; i++) {
  const cookie = await registerUser(`Yarış ${i}`, `yaris-${runId}-${i}@test.com`);
  const html = await fetch(`${BASE_URL}/books/${BOOK_ID}`, { headers: { cookie } }).then((r) => r.text());
  const fields = formFields(html, "Ödünç al");
  if (!fields) {
    console.error("Kitap sayfasında 'Ödünç al' formu yok: kitap şu an müsait değil ya da BOOK_ID yanlış.");
    process.exit(1);
  }
  bookTitle ||= html.match(/<h1[^>]*>([^<]*)</)?.[1]?.trim() ?? "";
  users.push({ i, cookie, fields });
}

console.log(`${N} üye hazır. Tüm istekler aynı anda gönderiliyor...`);
const t0 = performance.now();
const outcomes = await Promise.all(
  users.map(async (u) => {
    const s = performance.now();
    const res = await submitForm(`/books/${BOOK_ID}`, u.fields, u.cookie);
    const text = res.status === 200 ? await res.text() : "";
    const ms = Math.round(performance.now() - s);
    const location = res.headers.get("location") || "";
    if (res.status >= 300 && res.status < 400 && location.includes("/profile")) return { user: u.i, result: "başarılı", ms };
    // Reddedilen istekte sayfa yeniden çizilir; kitap artık müsait olmadığı için form (ve içindeki hata kutusu)
    // görünmeyebilir. Bilinen mesaj varsa onu, yoksa "yönlendirmesiz 200" yanıtını red olarak sayarız.
    // Asıl doğrulama aşağıda üyelerin profillerinden yapılır.
    const msg = KNOWN.find((k) => text.includes(k)) ?? (res.status === 200 ? "sayfa yeniden çizildi, ödünç verilmedi" : undefined);
    return { user: u.i, result: msg ? "reddedildi" : "beklenmeyen", status: res.status, message: msg, ms };
  }),
);
const totalMs = Math.round(performance.now() - t0);

const ok = outcomes.filter((o) => o.result === "başarılı");
const rejected = outcomes.filter((o) => o.result === "reddedildi");
const odd = outcomes.filter((o) => o.result === "beklenmeyen");
const messages = {};
for (const o of rejected) messages[o.message] = (messages[o.message] || 0) + 1;

console.log(`\nToplam süre: ${totalMs} ms`);
console.log(`Başarılı: ${ok.length}  (beklenen: 1)`);
console.log(`Kontrollü red: ${rejected.length}`);
for (const [m, c] of Object.entries(messages)) console.log(`  ${c} x "${m}"`);
if (odd.length) console.log(`Beklenmeyen yanıt: ${odd.length} ${JSON.stringify(odd.slice(0, 3))}`);
// Gerçek durumu doğrula: kitap kaç üyenin profilinde "elimdeki kitaplar" arasında?
let holders = 0;
for (const u of users) {
  const profile = await fetch(`${BASE_URL}/profile`, { headers: { cookie: u.cookie } }).then((r) => r.text());
  if (bookTitle && profile.includes(bookTitle)) holders++;
}
console.log(`Profil doğrulaması: "${bookTitle}" ${N} üyeden ${holders} tanesinin elinde.`);

const passed = ok.length === 1 && holders === 1 && !odd.length;
console.log(passed ? "\nSONUÇ: GEÇTİ, nüsha yalnızca bir üyeye verildi." : "\nSONUÇ: KALDI, sonuçları incele.");

const file = `tests/results/race-${stamp()}.json`;
writeFileSync(file, JSON.stringify({ target: BASE_URL, bookId: BOOK_ID, bookTitle, n: N, totalMs, holders, success: ok.length, rejected: rejected.length, unexpected: odd.length, messages, outcomes }, null, 2));
console.log(`Sonuçlar kaydedildi: ${file}`);
