import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const DAY = 24 * 60 * 60 * 1000;

// Kitap listesi: [başlık, yazar, tür, kopya sayısı]
const BOOKS: [string, string, string, number][] = [
  ["Suç ve Ceza", "Fyodor Dostoyevski", "Klasik", 3],
  ["Sefiller", "Victor Hugo", "Klasik", 2],
  ["Tutunamayanlar", "Oğuz Atay", "Klasik", 2],
  ["1984", "George Orwell", "Bilim Kurgu", 3],
  ["Dune", "Frank Herbert", "Bilim Kurgu", 2],
  ["Vakıf", "Isaac Asimov", "Bilim Kurgu", 1],
  ["Nutuk", "Mustafa Kemal Atatürk", "Tarih", 2],
  ["Sapiens", "Yuval Noah Harari", "Tarih", 2],
  ["Devlet", "Platon", "Felsefe", 1],
  ["Zerdüşt Böyle Buyurdu", "Friedrich Nietzsche", "Felsefe", 2],
  ["Zamanın Kısa Tarihi", "Stephen Hawking", "Bilim", 2],
  ["Kozmos", "Carl Sagan", "Bilim", 1],
  ["Küçük Prens", "Antoine de Saint-Exupéry", "Çocuk", 3],
  ["Pinokyo", "Carlo Collodi", "Çocuk", 1],
];

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword) {
    throw new Error("ADMIN_EMAIL ve ADMIN_PASSWORD .env dosyasında tanımlı olmalı.");
  }

  // 1) Admin hesabı (yalnızca seed ile oluşur, kayıt ekranından admin açılamaz)
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: "Kütüphaneci",
      email: adminEmail,
      passwordHash: await bcrypt.hash(adminPassword, 10),
      role: "ADMIN",
    },
  });

  // 2) Türler
  const categoryNames = [...new Set(BOOKS.map((b) => b[2]))];
  const categories = new Map<string, number>();
  for (const name of categoryNames) {
    const c = await prisma.category.upsert({ where: { name }, update: {}, create: { name } });
    categories.set(name, c.id);
  }

  // 3) Kitaplar ve kopyalar (kopya kodu: KTP-0001, KTP-0002, ...)
  let copyNo = (await prisma.copy.count()) + 1;
  for (const [title, author, category, copyCount] of BOOKS) {
    const exists = await prisma.book.findFirst({ where: { title, author } });
    if (exists) continue;
    const book = await prisma.book.create({
      data: { title, author, categoryId: categories.get(category)! },
    });
    for (let i = 0; i < copyCount; i++) {
      await prisma.copy.create({
        data: { bookId: book.id, code: `KTP-${String(copyNo++).padStart(4, "0")}` },
      });
    }
  }

  // 4) Deneme üyeleri (sadece geliştirme içindir, bulutta kullanılmayacak)
  const demoHash = await bcrypt.hash("uye12345", 10);
  const demoUsers = [];
  for (const [name, email] of [
    ["Ayşe Yılmaz", "ayse@ornek.com"],
    ["Mehmet Demir", "mehmet@ornek.com"],
    ["Zeynep Kaya", "zeynep@ornek.com"],
  ]) {
    demoUsers.push(
      await prisma.user.upsert({
        where: { email },
        update: {},
        create: { name, email, passwordHash: demoHash },
      }),
    );
  }

  // 5) Deneme ödünçleri: ekranları test edebilmek için (yalnızca hiç ödünç yoksa)
  if ((await prisma.loan.count()) === 0) {
    const copies = await prisma.copy.findMany({ orderBy: { id: "asc" }, take: 5 });
    const now = Date.now();
    // Ayşe: 10 gündür elinde, süresi var
    await prisma.loan.create({
      data: { userId: demoUsers[0].id, copyId: copies[0].id, borrowedAt: new Date(now - 10 * DAY), dueDate: new Date(now + 20 * DAY) },
    });
    // Mehmet: 40 gün önce aldı, 10 gün gecikmiş (hâlâ elinde)
    await prisma.loan.create({
      data: { userId: demoUsers[1].id, copyId: copies[1].id, borrowedAt: new Date(now - 40 * DAY), dueDate: new Date(now - 10 * DAY) },
    });
    // Zeynep: geçmişte 3 gün geç iade etmiş, cezası ödenmemiş (6 TL)
    const old = await prisma.loan.create({
      data: {
        userId: demoUsers[2].id,
        copyId: copies[2].id,
        borrowedAt: new Date(now - 50 * DAY),
        dueDate: new Date(now - 20 * DAY),
        returnedAt: new Date(now - 17 * DAY),
      },
    });
    await prisma.fine.create({
      data: { loanId: old.id, userId: demoUsers[2].id, daysLate: 3, amount: 6 },
    });
  }

  console.log("Seed tamamlandı.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
