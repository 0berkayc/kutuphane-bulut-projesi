"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSession, deleteSession } from "@/lib/session";

export type AuthState = { error?: string; name?: string; email?: string } | undefined;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function register(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const keep = { name, email };

  if (name.length < 2) return { ...keep, error: "Ad soyad en az 2 karakter olmalı." };
  if (!EMAIL_RE.test(email)) return { ...keep, error: "Geçerli bir e-posta adresi girin." };
  if (password.length < 8) return { ...keep, error: "Şifre en az 8 karakter olmalı." };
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

  await createSession({ userId: user.id, role: user.role });
  redirect("/books");
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  const user = await prisma.user.findUnique({ where: { email } });
  const ok = user ? await bcrypt.compare(password, user.passwordHash) : false;
  // Hangisinin yanlış olduğunu belli etmeyen tek bir mesaj
  if (!user || !ok) return { email, error: "E-posta veya şifre hatalı." };

  await createSession({ userId: user.id, role: user.role });
  redirect(user.role === "ADMIN" ? "/admin" : "/books");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}
