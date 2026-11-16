import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 gün (saniye)

// v: kullanıcının tokenVersion değeri. Şifre değişince artar, eski çerezler geçersiz olur.
export type SessionPayload = { userId: number; role: "USER" | "ADMIN"; v: number };

function getKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET .env dosyasında en az 32 karakter olarak tanımlı olmalı.");
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(payload: SessionPayload) {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getKey());
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  const key = getKey(); // ayar eksikse sessizce null dönmesin, hata fırlatsın
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    if (typeof payload.userId !== "number" || typeof payload.v !== "number") return null;
    if (payload.role !== "USER" && payload.role !== "ADMIN") return null;
    return { userId: payload.userId, role: payload.role, v: payload.v };
  } catch {
    return null; // süresi dolmuş veya imzası geçersiz
  }
}
