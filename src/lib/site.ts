/**
 * `NEXT_PUBLIC_SITE_URL` → `VERCEL_PROJECT_PRODUCTION_URL` → `VERCEL_URL` →
 * `http://localhost:3000`, without a trailing slash.
 */
export function getSiteUrl(): string {
  const raw =
    [
      process.env.NEXT_PUBLIC_SITE_URL,
      process.env.VERCEL_PROJECT_PRODUCTION_URL,
      process.env.VERCEL_URL,
    ]
      .map((value) => value?.trim())
      .find((value): value is string => Boolean(value)) ?? "http://localhost:3000";
  const trimmed = raw.replace(/\/+$/, "");
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}
