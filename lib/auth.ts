import { cache } from "react";
import { redirect } from "next/navigation";
import { prisma } from "./prisma";
import { readSession } from "./session";

// Kullanıcıyı her istekte veritabanından okuruz (token'daki role körü körüne güvenmeyiz).
// Böylece silinen ya da rolü değişen kullanıcı hemen etkilenir. cache(): aynı istekte tek sorgu.
export const getCurrentUser = cache(async () => {
  const session = await readSession();
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, email: true, role: true, tokenVersion: true, suspendedAt: true },
  });
  // Şifre değiştirilmişse eski oturumlar (farklı sürüm) geçersizdir
  if (!user || user.tokenVersion !== session.v) return null;
  // Askıya alınmış hesabın açık oturumları anında geçersizdir
  if (user.suspendedAt) return null;
  return user;
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/forbidden");
  return user;
}
