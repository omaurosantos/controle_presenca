import crypto from "node:crypto";

export const TOKEN_TTL_SECONDS = 120;

export function generateToken() {
  return crypto.randomBytes(12).toString("base64url");
}

export function getTokenExpiration(baseDate = new Date()) {
  return new Date(baseDate.getTime() + TOKEN_TTL_SECONDS * 1000).toISOString();
}
