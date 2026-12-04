// Next.js bu fonksiyonu sunucu açılırken bir kez çalıştırır.
export async function register() {
  // Yalnızca Node.js sunucusunda denetle (proxy'nin çalıştığı ortamda değil)
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  // Derleme sırasında (ör. Docker imajı oluşturulurken) gizli bilgiler henüz verilmemiş olabilir
  if (process.env.NEXT_PHASE === "phase-production-build") return;

  const { validateEnv } = await import("./lib/env");
  validateEnv();
}
