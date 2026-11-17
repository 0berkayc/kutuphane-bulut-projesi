"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { validateEmail } from "@/lib/email";
import { checkLock, clearFailures, recordFailure } from "@/lib/rate-limit";
import { createSession, deleteSession } from "@/lib/session";

export type AuthState =
  | {
      error?: string;
      success?: string;
      name?: string;
      email?: string;
      retryAfter?: number; // kilitliyse beklenecek saniye
      at?: number; // her kilit yanıtında farklı: arayüzde geri sayımı sıfırlamak için
    }
  | undefined;

const MAX_PASSWORD_BYTES = 72; // bcrypt bundan fazlasını sessizce keser

const tooLong = (password: string) => Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES;

function locked(seconds: number, extra: { email?: string } = {}): AuthState {
  return {
    ...extra,
    error: `Çok fazla hatalı deneme. ${seconds} saniye sonra tekrar dene.`,
    retryAfter: seconds,
    at: Date.now(),
  };
}

// Kullanıcı bulunamasa da bcrypt karşılaştırması yapılır: yanıt süresi hesabın var olup olmadığını ele vermesin
let dummyHash: string | undefined;
const getDummyHash = () => (dummyHash ??= bcrypt.hashSync("zamanlama-icin-sahte-sifre", 10));

export async function register(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const keep = { name, email };

  if (name.length < 2) return { ...keep, error: "Ad soyad en az 2 karakter olmalı." };
  if (name.length > 100) return { ...keep, error: "Ad soyad en fazla 100 karakter olabilir." };
  const emailError = validateEmail(email);
  if (emailError) return { ...keep, error: emailError };
  if (password.length < 8) return { ...keep, error: "Şifre en az 8 karakter olmalı." };
  if (tooLong(password)) return { ...keep, error: `Şifre en fazla ${MAX_PASSWORD_BYTES} karakter olabilir.` };
  if (password !== confirm) return { ...keep, error: "Şifreler birbiriyle eşleşmiyor." };

  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) return { ...keep, error: "Bu e-posta adresiyle kayıtlı bir hesap zaten var." };

  let user;
  try {
    // Rol her zaman USER. Admin yalnızca seed ile oluşturulur.
    user = await prisma.user.create({
      data: { name, email, passwordHash: await bcrypt.hash(password, 10) },
    });
  } catch {
    // aynı anda aynı e-posta ile iki kayıt denenirse veritabanı benzersizlik kuralı devreye girer
    return { ...keep, error: "Kayıt oluşturulamadı. Lütfen tekrar deneyin." };
  }

  await createSession({ userId: user.id, role: user.role, v: user.tokenVersion });
  redirect("/books");
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  // Anahtar uzunluğu sınırlı: saldırgan sınırsız büyüklükte anahtar yazamasın
  const key = `login:${email.slice(0, 254)}`;

  // Kilitliyse şifreye hiç bakılmaz (doğru şifre bile reddedilir)
  const wait = await checkLock(key);
  if (wait > 0) return locked(wait, { email });

  // Geçerli bir şifre/e-posta bu sınırları aşamaz (kayıtta aynı sınırlar var). Aşırı uzun girdi
  // veritabanına ve bcrypt'e hiç ulaşmadan hatalı sayılır, deneme sınırına da dahil edilir.
  const invalidInput = email.length > 254 || tooLong(password);
  const user = invalidInput ? null : await prisma.user.findUnique({ where: { email } });
  const ok = invalidInput ? false : await bcrypt.compare(password, user?.passwordHash ?? getDummyHash());

  if (!user || !ok) {
    const lockSeconds = await recordFailure(key);
    if (lockSeconds > 0) return locked(lockSeconds, { email });
    // Hangisinin yanlış olduğunu belli etmeyen tek bir mesaj
    return { email, error: "E-posta veya şifre hatalı." };
  }

  await clearFailures(key);

  // Mesaj yalnızca doğru şifreden sonra: yanlış şifreyle deneyen biri hesabın durumunu öğrenemesin
  if (user.suspendedAt) {
    const reason = user.suspendReason ? ` Gerekçe: ${user.suspendReason}` : "";
    return { email, error: `Hesabın askıya alındı. Ayrıntı için kütüphaneye başvur.${reason}` };
  }

  await createSession({ userId: user.id, role: user.role, v: user.tokenVersion });
  redirect(user.role === "ADMIN" ? "/admin" : "/books");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}

export async function changePassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const user = await requireUser(); // oturum yoksa /login'e yönlenir
  const key = `password:${user.id}`;

  const wait = await checkLock(key);
  if (wait > 0) return locked(wait);

  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  // Biçim hataları deneme sayılmaz, yalnızca yanlış mevcut şifre sayılır
  if (next.length < 8) return { error: "Yeni şifre en az 8 karakter olmalı." };
  if (tooLong(next)) return { error: `Yeni şifre en fazla ${MAX_PASSWORD_BYTES} karakter olabilir.` };
  if (next !== confirm) return { error: "Yeni şifreler birbiriyle eşleşmiyor." };
  if (next === current) return { error: "Yeni şifre mevcut şifreyle aynı olamaz." };

  const row = await prisma.user.findUnique({ where: { id: user.id }, select: { passwordHash: true } });
  const ok = row && !tooLong(current) ? await bcrypt.compare(current, row.passwordHash) : false;
  if (!ok) {
    const lockSeconds = await recordFailure(key);
    if (lockSeconds > 0) return locked(lockSeconds);
    return { error: "Mevcut şifre hatalı." };
  }

  // tokenVersion artınca bu üyenin diğer tüm oturumları geçersiz olur
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await bcrypt.hash(next, 10), tokenVersion: { increment: 1 } },
    select: { id: true, role: true, tokenVersion: true },
  });
  await clearFailures(key);
  // Bu cihazın oturumu yeni sürümle yenilenir, kullanıcı çıkış yapmak zorunda kalmaz
  await createSession({ userId: updated.id, role: updated.role, v: updated.tokenVersion });

  return { success: "Şifren değiştirildi. Diğer cihazlardaki oturumların kapatıldı." };
}
