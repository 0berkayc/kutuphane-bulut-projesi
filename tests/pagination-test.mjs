// Sayfalama deneyi: katalog büyüdükçe /books sayfasının yanıt süresi nasıl değişiyor?
// İstekler sırayla (tek tek) gönderilir, böylece ölçüm yük değil sayfanın kendi hızını gösterir.
// Kullanım:  BASE_URL=http://<IP> node tests/pagination-test.mjs
// Katalog büyüklüğünü sayfadan okur ("1000 kitaptan 1-20 arası"), dosya adına yazar.
import { writeFileSync } from "node:fs";
import { BASE_URL, registerUser, stats, stamp } from "./lib.mjs";

const REPEAT = Number(process.env.REPEAT || 40);
const cookie = await registerUser("Sayfalama Testi", `sayfa-${Date.now()}@test.com`);

const first = await fetch(`${BASE_URL}/books`, { headers: { cookie } }).then((r) => r.text());
const m = first.match(/(\d+)\s*kitaptan\s*1/);
const total = m ? Number(m[1]) : null;
const pages = total ? Math.ceil(total / 20) : null;
if (!total) { console.error("Kitap sayısı sayfadan okunamadı. BASE_URL doğru mu?"); process.exit(1); }

const targets = [
  ["Liste, 1. sayfa", "/books"],
  [`Liste, orta sayfa (${Math.ceil(pages / 2)}.)`, `/books?page=${Math.ceil(pages / 2)}`],
  [`Liste, son sayfa (${pages}.)`, `/books?page=${pages}`],
  ["Arama (dune)", "/books?q=dune"],
  ["Tür filtresi + sayfa 2", "/books?category=1&page=2"],
];

console.log(`Hedef: ${BASE_URL} | Katalog: ${total} kitap, ${pages} sayfa | Her adres ${REPEAT} kez (sırayla)\n`);
for (const [, p] of targets) await fetch(BASE_URL + p, { headers: { cookie } }).then((r) => r.arrayBuffer()); // ısınma

const rows = [];
for (const [name, path] of targets) {
  const lat = [];
  let bad = 0;
  for (let i = 0; i < REPEAT; i++) {
    const t0 = performance.now();
    const res = await fetch(BASE_URL + path, { headers: { cookie }, redirect: "manual" });
    await res.arrayBuffer();
    lat.push(performance.now() - t0);
    if (res.status !== 200) bad++;
  }
  const s = stats(lat);
  rows.push({ name, path, avgMs: Math.round(s.avg), p50Ms: Math.round(s.p50), p95Ms: Math.round(s.p95), maxMs: Math.round(s.max), bad });
}

console.log("Sayfa".padEnd(30), "Ort ms", "p50", "p95", "Maks", "Hata");
for (const r of rows) console.log(r.name.padEnd(30), String(r.avgMs).padStart(6), String(r.p50Ms).padStart(3), String(r.p95Ms).padStart(3), String(r.maxMs).padStart(4), String(r.bad).padStart(4));

const file = `tests/results/pagination-${total}-kitap-${stamp()}.json`;
writeFileSync(file, JSON.stringify({ target: BASE_URL, totalBooks: total, pages, repeat: REPEAT, rows }, null, 2));
console.log(`\nSonuçlar kaydedildi: ${file}`);
