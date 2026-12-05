// Ölçeklenebilirlik deneyi: katalogu deneme kitaplarıyla TARGET sayısına tamamlar (varsayılan 1000).
// Kaldırmak için: BULK_REMOVE=true ile çalıştır (ödünç kaydı olan deneme kitabına dokunulmaz).
// Yerelde:  npx tsx prisma/seed-bulk.ts
// Docker'da: docker compose run --rm migrate npx tsx prisma/seed-bulk.ts
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const TARGET = Number(process.env.TARGET || 1000);
const PREFIX = "Deneme Kitabı ";

async function main() {
  if (process.env.BULK_REMOVE === "true") {
    const books = await prisma.book.findMany({
      where: { title: { startsWith: PREFIX }, copies: { none: { loans: { some: {} } } } },
      select: { id: true },
    });
    const ids = books.map((b) => b.id);
    await prisma.copy.deleteMany({ where: { bookId: { in: ids } } });
    const { count } = await prisma.book.deleteMany({ where: { id: { in: ids } } });
    console.log(`${count} deneme kitabı silindi. Katalogda ${await prisma.book.count()} kitap var.`);
    return;
  }

  const current = await prisma.book.count();
  const missing = TARGET - current;
  if (missing <= 0) {
    console.log(`Katalogda zaten ${current} kitap var, ekleme yapılmadı.`);
    return;
  }

  const categories = await prisma.category.findMany({ select: { id: true } });
  const last = await prisma.copy.findFirst({ orderBy: { code: "desc" }, select: { code: true } });
  let copyNo = last ? parseInt(last.code.slice(4), 10) + 1 : 1;
  const existing = await prisma.book.count({ where: { title: { startsWith: PREFIX } } });

  for (let i = 0; i < missing; i++) {
    const n = existing + i + 1;
    await prisma.book.create({
      data: {
        title: `${PREFIX}${String(n).padStart(4, "0")}`,
        author: `Deneme Yazar ${(n % 50) + 1}`,
        categoryId: categories[n % categories.length].id,
        copies: { create: [{ code: `KTP-${String(copyNo++).padStart(4, "0")}` }] },
      },
    });
  }
  console.log(`${missing} deneme kitabı eklendi. Katalogda ${await prisma.book.count()} kitap var.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
