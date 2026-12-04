import { prisma } from "@/lib/prisma";

// Sağlık kontrolü: Docker, Azure ve yük testi uygulamanın ve veritabanının ayakta olduğunu buradan anlar.
// Giriş gerektirmez ve kişisel veri döndürmez. Veritabanına ulaşılamazsa 503 döner.
export async function GET() {
  const started = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return Response.json(
      { status: "ok", database: "ok", dbResponseMs: Date.now() - started, time: new Date().toISOString() },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { status: "error", database: "unreachable", time: new Date().toISOString() },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
