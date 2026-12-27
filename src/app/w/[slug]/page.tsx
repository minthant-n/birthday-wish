import type { Metadata } from "next";
import { notFound } from "next/navigation";
import WishExperience from "../../../components/WishExperience";
import {
  getWishTitle,
  normalizeOccasion,
} from "../../../lib/occasions";
import { getSiteUrl } from "../../../lib/site";
import { getVibeCopy } from "../../../lib/vibes";
import { getWishForSlug } from "../../../lib/wishes";

export const dynamic = "force-dynamic";

interface WishPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: WishPageProps): Promise<Metadata> {
  const { slug } = await params;
  const wish = await getWishForSlug(slug);
  if (!wish) return {};

  const siteUrl = getSiteUrl();
  const occasion = normalizeOccasion(wish.occasion);
  const title = getWishTitle(occasion, wish.recipientName);
  const description = getVibeCopy(
    wish.vibe,
    wish.language,
    occasion,
  ).metaDescription;

  return {
    metadataBase: siteUrl,
    title,
    description,
    openGraph: {
      type: "website",
      url: `${siteUrl}/w/${slug}`,
      title,
      description,
      images: [
        {
          url: `${siteUrl}/w/${slug}/opengraph-image`,
          width: 1200,
          height: 630,
        },
      ],
    },
    twitter: { card: "summary_large_image" },
    robots: { index: false, follow: false },
  };
}

export default async function WishPage({ params }: WishPageProps) {
  const { slug } = await params;
  const wish = await getWishForSlug(slug);
  if (!wish) notFound();

  return <WishExperience wish={wish} />;
}
