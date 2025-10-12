// src/sockets/tokenStore.ts
import crypto from "crypto";

const tokenToUser = new Map<string, number>();
const userToToken = new Map<number, string>();

export function issueTokenForUser(userId: number): string {
  // reuse token เดิมถ้ามี จะได้ไม่ทับ connection เก่า
  const existing = userToToken.get(userId);
  if (existing) return existing;

  const token = crypto.randomBytes(24).toString("base64url");
  tokenToUser.set(token, userId);
  userToToken.set(userId, token);
  return token;
}

export function getUserIdByToken(token?: string | null): number | null {
  if (!token) return null;
  return tokenToUser.get(token) ?? null;
}

export function revokeToken(token: string) {
  const uid = tokenToUser.get(token);
  if (uid != null) {
    tokenToUser.delete(token);
    userToToken.delete(uid);
  }
}
