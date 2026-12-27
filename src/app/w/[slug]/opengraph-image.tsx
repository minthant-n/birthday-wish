import { ImageResponse } from "next/og";
import {
  getOgFallbackText,
  normalizeOccasion,
} from "../../../lib/occasions";
import { getSiteUrl } from "../../../lib/site";
import type { Occasion } from "../../../lib/types";
import { getWishForSlug } from "../../../lib/wishes";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

const CREAM = "#fdf6ee";
const ROSE = "#8b4a5a";
const FETCH_TIMEOUT_MS = 5000;

interface OgImageProps {
  params: Promise<{ slug: string }>;
}

/** Fetch a cover image and inline it as a base64 data URI; null on any failure. */
async function fetchCoverDataUri(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!response.ok) return null;

    const mimeType = (response.headers.get("content-type") ?? "")
      .split(";")[0]
      .trim()
      .toLowerCase();
    if (!mimeType.startsWith("image/")) return null;

    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.byteLength === 0) return null;

    return `data:${mimeType};base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}

function creamFallback(occasion: Occasion): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: CREAM,
          color: ROSE,
          fontSize: 84,
          fontWeight: 600,
        }}
      >
        {getOgFallbackText(occasion)}
      </div>
    ),
    { ...size },
  );
}

export default async function Image({ params }: OgImageProps) {
  const { slug } = await params;
  const wish = await getWishForSlug(slug);
  const occasion = normalizeOccasion(wish?.occasion);
  const cover = wish?.coverUrl ?? wish?.photos[0]?.url ?? null;
  if (!cover) return creamFallback(occasion);

  let coverUrl: URL;
  try {
    coverUrl = new URL(cover, getSiteUrl());
  } catch {
    return creamFallback(occasion);
  }

  const dataUri = await fetchCoverDataUri(coverUrl.toString());
  if (!dataUri) return creamFallback(occasion);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
        }}
      >
        <img
          src={dataUri}
          alt=""
          width={size.width}
          height={size.height}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </div>
    ),
    { ...size },
  );
}
