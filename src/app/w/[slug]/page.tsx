import type { Metadata } from "next";
import { notFound } from "next/navigation";
import WishExperience from "../../../components/WishExperience";
import { getSeedWish } from "../../../lib/seed";

export const dynamic = "force-dynamic";

interface WishPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: WishPageProps): Promise<Metadata> {
  const { slug } = await params;
  const wish = getSeedWish(slug);
  if (!wish) return {};

  return {
    title: `Happy Birthday ${wish.recipientName} ♥`,
    robots: { index: false, follow: false },
  };
}

export default async function WishPage({ params }: WishPageProps) {
  const { slug } = await params;
  const wish = getSeedWish(slug);
  if (!wish) notFound();

  return <WishExperience wish={wish} />;
}
