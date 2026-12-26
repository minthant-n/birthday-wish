import { createHash } from "node:crypto";

export const DEFAULT_IP_HASH_SALT = "wishbooth-dev-salt";
export const DEFAULT_CLIENT_IP = "0.0.0.0";

/** First entry of `x-forwarded-for`, else `x-real-ip`, else `"0.0.0.0"`. */
export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  const firstForwarded = forwarded?.split(",")[0]?.trim();
  if (firstForwarded) return firstForwarded;

  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return DEFAULT_CLIENT_IP;
}

/**
 * sha256 hex of the client IP joined with `IP_HASH_SALT` (dev default
 * `wishbooth-dev-salt`). Raw IPs are never stored.
 */
export function hashIp(ip: string): string {
  const salt = process.env.IP_HASH_SALT || DEFAULT_IP_HASH_SALT;
  return createHash("sha256").update(`${ip}:${salt}`).digest("hex");
}
