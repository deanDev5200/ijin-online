import { createHmac, timingSafeEqual } from "node:crypto";

function getSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET must contain at least 32 characters.");
  }
  return secret;
}

export function createPermissionVerificationToken(requestId: string): string {
  return createHmac("sha256", getSecret())
    .update(`permission-verification:${requestId}`)
    .digest("base64url");
}

export function isValidPermissionVerificationToken(
  requestId: string,
  token: string,
): boolean {
  if (!/^[\w-]{43}$/u.test(token)) return false;

  const expected = Buffer.from(
    createPermissionVerificationToken(requestId),
    "base64url",
  );
  const supplied = Buffer.from(token, "base64url");

  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}
