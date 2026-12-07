import crypto from "crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "bora_admin_session";

function getSecret(): string | null {
  if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET;
  if (process.env.ADMIN_PASSWORD) {
    return crypto
      .createHash("sha256")
      .update(`bora-session:${process.env.ADMIN_ID || "admin"}:${process.env.ADMIN_PASSWORD}`)
      .digest("hex");
  }
  if (process.env.NODE_ENV === "development") {
    return "bora-dev-secret-local-only";
  }
  return null;
}

export function createSessionToken(username: string): string {
  const secret = getSecret();
  if (!secret) {
    throw new Error("AUTH_SECRET or ADMIN_PASSWORD must be configured.");
  }
  const payload = Buffer.from(
    JSON.stringify({ u: username, exp: Date.now() + 1000 * 60 * 60 * 24 })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const secret = getSecret();
  if (!secret) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  if (sig.length !== expected.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return false;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8"));
    return typeof parsed.exp === "number" && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

export async function isAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  return verifySessionToken(token);
}
