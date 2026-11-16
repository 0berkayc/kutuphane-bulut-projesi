"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export type FormState = { error?: string; success?: string } | undefined;
type ActionResult = { error?: string } | undefined;

const COPY_PREFIX = "KTP-";
const MAX_COPIES_AT_ONCE = 20;

function isUniqueViolation(e: unknown) {
  return typeof e === "object" && e !== null && (e as { code?: unknown }).code === "P2002";
}

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();

type BookInput = {
  title: string;
  author: string;
  categoryId: number;
  coverUrl: string | null;
  description: string | null;
};

function parseBook(formData: FormData): { error: string } | { data: BookInput } {
  const title = text(formData, "title");
  const author = text(formData, "author");
  const description = text(formData, "description");
  const coverUrl = text(formData, "coverUrl");
  const categoryId = Number(text(formData, "category"));

  if (title.length < 1 || title.length > 200) return { error: "Kitap adı 1-200 karakter olmalı." };
  if (author.length < 1 || author.length > 200) return { error: "Yazar adı 1-200 karakter olmalı." };
  if (!Number.isInteger(categoryId) || categoryId <= 0) return { error: "Bir tür seçmelisin." };
  if (description.length > 2000) return { error: "Açıklama en fazla 2000 karakter olabilir." };
  if (coverUrl) {
    try {
      const url = new URL(coverUrl);
      if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error();
    } catch {
      return { error: "Kapak adresi geçerli bir http(s) bağlantısı olmalı." };
    }
  }
  return {
    data: { title, author, categoryId, coverUrl: coverUrl || null, description: description || null },
  };
}

function parseCopyCount(formData: FormData): number | null {
  const n = Number(text(formData, "copies"));
  return Number.isInteger(n) && n >= 1 && n <= MAX_COPIES_AT_ONCE ? n : null;
}

// Sıradaki nüsha kodları: mevcut en büyük koddan devam eder (KTP-0030, KTP-0031, ...)
async function nextCodes(tx: Pick<typeof prisma, "copy">, count: number) {
  const last = await tx.copy.findFirst({ orderBy: { code: "desc" }, select: { code: true } });
  const lastNo = last ? parseInt(last.code.slice(COPY_PREFIX.length), 10) : 0;
  const start = Number.isFinite(lastNo) ? lastNo : 0;
  return Array.from({ length: count }, (_, i) => `${COPY_PREFIX}${String(start + i + 1).padStart(4, "0")}`);
}

export async function createBook(formData: FormData): Promise<FormState> {
  await requireAdmin();

  const parsed = parseBook(formData);
  if ("error" in parsed) return parsed;
  const copies = parseCopyCount(formData);
  if (copies === null) return { error: `Nüsha sayısı 1 ile ${MAX_COPIES_AT_ONCE} arasında olmalı.` };

  const category = await prisma.category.findUnique({ where: { id: parsed.data.categoryId } });
  if (!category) return { error: "Seçilen tür bulunamadı." };

  let bookId: number;
  try {
    bookId = await prisma.$transaction(async (tx) => {
      const book = await tx.book.create({ data: parsed.data });
      const codes = await nextCodes(tx, copies);
      await tx.copy.createMany({ data: codes.map((code) => ({ code, bookId: book.id })) });
      return book.id;
    });
  } catch (e) {
    // iki admin aynı anda nüsha eklerse kod benzersizlik kuralı devreye girer
    if (isUniqueViolation(e)) return { error: "Nüsha kodu çakıştı, lütfen tekrar dene." };
    throw e;
  }

  revalidatePath("/admin", "layout");
  redirect(`/admin/books/${bookId}/edit?created=1`);
}

export async function updateBook(bookId: number, formData: FormData): Promise<FormState> {
  await requireAdmin();
  if (!Number.isInteger(bookId) || bookId <= 0) return { error: "Geçersiz kitap." };

  const parsed = parseBook(formData);
  if ("error" in parsed) return parsed;

  const category = await prisma.category.findUnique({ where: { id: parsed.data.categoryId } });
  if (!category) return { error: "Seçilen tür bulunamadı." };

  const updated = await prisma.book.updateMany({ where: { id: bookId }, data: parsed.data });
  if (updated.count === 0) return { error: "Kitap bulunamadı." };

  revalidatePath("/admin", "layout");
  return { success: "Değişiklikler kaydedildi." };
}

export async function addCopies(bookId: number, formData: FormData): Promise<FormState> {
  await requireAdmin();
  if (!Number.isInteger(bookId) || bookId <= 0) return { error: "Geçersiz kitap." };
  const count = parseCopyCount(formData);
  if (count === null) return { error: `Nüsha sayısı 1 ile ${MAX_COPIES_AT_ONCE} arasında olmalı.` };

  const book = await prisma.book.findUnique({ where: { id: bookId }, select: { id: true } });
  if (!book) return { error: "Kitap bulunamadı." };

  let codes: string[];
  try {
    codes = await prisma.$transaction(async (tx) => {
      const newCodes = await nextCodes(tx, count);
      await tx.copy.createMany({ data: newCodes.map((code) => ({ code, bookId })) });
      return newCodes;
    });
  } catch (e) {
    if (isUniqueViolation(e)) return { error: "Nüsha kodu çakıştı, lütfen tekrar dene." };
    throw e;
  }

  revalidatePath("/admin", "layout");
  return { success: `${codes.length} nüsha eklendi: ${codes.join(", ")}` };
}

/** Nüshayı dolaşımdan çıkarır (kayıp/hasarlı) ya da geri alır. Ödünçteki nüsha çıkarılamaz. */
export async function toggleCopy(copyId: number, activate: boolean): Promise<ActionResult> {
  await requireAdmin();
  if (!Number.isInteger(copyId) || copyId <= 0) return { error: "Geçersiz nüsha." };

  if (activate) {
    const updated = await prisma.copy.updateMany({ where: { id: copyId, isActive: false }, data: { isActive: true } });
    if (updated.count === 0) return { error: "Nüsha zaten dolaşımda ya da bulunamadı." };
  } else {
    // Koşullu güncelleme: aktif ödüncü varsa hiçbir şey değişmez
    const updated = await prisma.copy.updateMany({
      where: { id: copyId, isActive: true, loans: { none: { returnedAt: null, cancelledAt: null } } },
      data: { isActive: false },
    });
    if (updated.count === 0) {
      return { error: "Nüsha şu an ödünçte olduğu için dolaşımdan çıkarılamaz (önce iade alınmalı) ya da zaten çıkarılmış." };
    }
  }
  revalidatePath("/admin", "layout");
}

export async function createCategory(formData: FormData): Promise<FormState> {
  await requireAdmin();
  const name = text(formData, "name");
  if (name.length < 2 || name.length > 40) return { error: "Tür adı 2-40 karakter olmalı." };

  try {
    await prisma.category.create({ data: { name } });
  } catch (e) {
    if (isUniqueViolation(e)) return { error: "Bu tür zaten var." };
    throw e;
  }
  revalidatePath("/admin", "layout");
  return { success: `"${name}" türü eklendi.` };
}
