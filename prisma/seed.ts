import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { BOOKS } from "./seed-data";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const DAY = 24 * 60 * 60 * 1000;

// .env.example'daki yer tutucular gerçek şifre olarak kabul edilmez
const PLACEHOLDER_PASSWORDS = ["degistir_beni", "buraya_kendi_sifren"];
const MIN_ADMIN_PASSWORD_LENGTH = 12;

async function main() {
  // Deneme üyeleri ve ödünçleri yalnızca açıkça istenirse oluşur (geliştirme). Varsayılan: kapalı.
  // Bulutta bu değişken tanımlanmaz ya da false olur, böylece bilinen şifreli hesaplar oluşmaz.
  const demo = process.env.SEED_DEMO_DATA === "true";

  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword) {
    throw new Error("ADMIN_EMAIL ve ADMIN_PASSWORD .env dosyasında tanımlı olmalı.");
  }
  if (PLACEHOLDER_PASSWORDS.includes(adminPassword)) {
    throw new Error("ADMIN_PASSWORD hâlâ örnek değerde. .env dosyasında kendi şifreni belirle.");
  }
  if (!demo && adminPassword.length < MIN_ADMIN_PASSWORD_LENGTH) {
    throw new Error(
      `ADMIN_PASSWORD en az ${MIN_ADMIN_PASSWORD_LENGTH} karakter olmalı. ` +
        "(Yerel geliştirmede kısa şifre için .env dosyasına SEED_DEMO_DATA=true ekleyebilirsin.)",
    );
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
  const lastCopy = await prisma.copy.findFirst({ orderBy: { code: "desc" }, select: { code: true } });
  let copyNo = lastCopy ? parseInt(lastCopy.code.slice(4), 10) + 1 : 1;
  let addedBooks = 0;
  for (const [title, author, category, copyCount] of BOOKS) {
    const exists = await prisma.book.findFirst({ where: { title, author } });
    if (exists) continue;
    addedBooks++;
    const book = await prisma.book.create({
      data: { title, author, categoryId: categories.get(category)! },
    });
    for (let i = 0; i < copyCount; i++) {
      await prisma.copy.create({
        data: { bookId: book.id, code: `KTP-${String(copyNo++).padStart(4, "0")}` },
      });
    }
  }
  console.log(`${addedBooks} yeni kitap eklendi (katalogda toplam ${BOOKS.length} kitap tanımlı).`);

  if (!demo) {
    console.log("Deneme üyeleri ve ödünçleri atlandı (SEED_DEMO_DATA=true değil).");
    console.log("Seed tamamlandı.");
    return;
  }

  // 4) Deneme üyeleri (yalnızca geliştirme: bilinen şifre!)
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

  console.log("Seed tamamlandı (deneme verisiyle).");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
