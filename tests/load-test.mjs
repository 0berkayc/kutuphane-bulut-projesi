// Yük testi: artan eşzamanlı kullanıcı sayısında yanıt süresi, hata oranı ve saniyedeki istek.
// Kullanım:  node tests/load-test.mjs
// Ayarlar:   BASE_URL=http://<VM-IP> LEVELS=10,50,100 DURATION=30 node tests/load-test.mjs
// Aynı anda başka bir terminalde CPU/RAM için:  docker stats
import { writeFileSync } from "node:fs";
import { BASE_URL, registerUser, stats, stamp } from "./lib.mjs";

const LEVELS = (process.env.LEVELS || "10,50,100").split(",").map(Number);
const DURATION = Number(process.env.DURATION || 30); // her seviye için saniye

// Gerçek bir üyenin gezinmesine benzer karışım (giriş yapmış üye olarak)
const PATHS = ["/api/health", "/", "/books", "/books?page=3", "/books?q=dune", "/books/1", "/profile"];

async function runLevel(concurrency, cookie) {
  const latencies = [];
  let errors = 0;
  const errorKinds = {};
  const perPath = {};
  const end = Date.now() + DURATION * 1000;
  let i = 0;

  async function worker() {
    while (Date.now() < end) {
      const path = PATHS[i++ % PATHS.length];
      const t0 = performance.now();
      try {
        const res = await fetch(BASE_URL + path, { headers: { cookie }, redirect: "manual" });
        await res.arrayBuffer(); // gövdeyi sonuna kadar oku: tarayıcı da öyle yapar
        const ms = performance.now() - t0;
        latencies.push(ms);
        (perPath[path] ??= []).push(ms);
        if (res.status !== 200) {
          errors++;
          errorKinds[res.status] = (errorKinds[res.status] || 0) + 1;
        }
      } catch (e) {
        errors++;
        const k = e.cause?.code || e.name;
        errorKinds[k] = (errorKinds[k] || 0) + 1;
      }
    }
  }

  const started = performance.now();
  await Promise.all(Array.from({ length: concurrency }, worker));
  const seconds = (performance.now() - started) / 1000;
  const total = latencies.length + (errors - Object.entries(errorKinds).filter(([k]) => /^\d+$/.test(k)).reduce((a, [, v]) => a + v, 0));

  return {
    concurrency,
    seconds: +seconds.toFixed(1),
    requests: total,
    rps: +(total / seconds).toFixed(1),
    errors,
    errorRate: +((errors / Math.max(total, 1)) * 100).toFixed(2),
    errorKinds,
    ...Object.fromEntries(Object.entries(stats(latencies)).map(([k, v]) => [k + "Ms", Math.round(v)])),
    perPath: Object.fromEntries(Object.entries(perPath).map(([p, l]) => [p, Object.fromEntries(Object.entries(stats(l)).map(([k, v]) => [k + "Ms", Math.round(v)]))])),
  };
}

const health = await fetch(BASE_URL + "/api/health").then((r) => r.json()).catch(() => null);
if (health?.status !== "ok") {
  console.error(`Uygulamaya ulaşılamadı: ${BASE_URL}/api/health`);
  process.exit(1);
}

console.log(`Hedef: ${BASE_URL} | Seviyeler: ${LEVELS.join(", ")} eşzamanlı kullanıcı | Her biri ${DURATION} sn`);
const cookie = await registerUser("Yük Testi", `yuk-${Date.now()}@test.com`);
console.log("Test üyesi oluşturuldu, ısınma isteği gönderiliyor...");
for (const p of PATHS) await fetch(BASE_URL + p, { headers: { cookie } }).then((r) => r.arrayBuffer());

const results = [];
for (const level of LEVELS) {
  process.stdout.write(`${level} eşzamanlı kullanıcı çalışıyor... `);
  const r = await runLevel(level, cookie);
  results.push(r);
  console.log(`bitti (${r.requests} istek)`);
  await new Promise((res) => setTimeout(res, 5000)); // seviyeler arası dinlenme
}

console.log("\nKullanıcı | İstek | İstek/sn | Hata % | Ort ms | p50 | p95 | p99 | Maks");
for (const r of results) {
  console.log(
    `${String(r.concurrency).padStart(9)} | ${String(r.requests).padStart(5)} | ${String(r.rps).padStart(8)} | ${String(r.errorRate).padStart(6)} | ${String(r.avgMs).padStart(6)} | ${String(r.p50Ms).padStart(3)} | ${String(r.p95Ms).padStart(3)} | ${String(r.p99Ms).padStart(3)} | ${r.maxMs}`,
  );
  if (r.errors) console.log(`          hatalar: ${JSON.stringify(r.errorKinds)}`);
}

const file = `tests/results/load-${stamp()}.json`;
writeFileSync(file, JSON.stringify({ target: BASE_URL, duration: DURATION, paths: PATHS, date: new Date().toISOString(), results }, null, 2));
const csv = ["kullanici,istek,istek_sn,hata_yuzde,ort_ms,p50_ms,p95_ms,p99_ms,maks_ms", ...results.map((r) => [r.concurrency, r.requests, r.rps, r.errorRate, r.avgMs, r.p50Ms, r.p95Ms, r.p99Ms, r.maxMs].join(","))].join("\n");
writeFileSync(file.replace(".json", ".csv"), csv + "\n");
console.log(`\nSonuçlar kaydedildi: ${file} (ve .csv)`);
