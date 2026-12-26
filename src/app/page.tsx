import type { Metadata } from "next";
import LandingPage from "../components/landing/LandingPage";
import { getSiteUrl } from "../lib/site";

const siteUrl = getSiteUrl();
const title = "WishBooth — Make a birthday wish they'll never forget";
const description =
  "Turn photos, a heartfelt letter, a song and a blooming surprise into one private birthday wish link you can share on Messenger. No account needed, completely free.";
const ogImage = "/og-cover.png?v=2";
const ogImageAlt =
  "WishBooth — Make a birthday wish they'll never forget";

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title,
  description,
  openGraph: {
    type: "website",
    url: siteUrl,
    title,
    description,
    images: [{ url: ogImage, width: 1200, height: 630, alt: ogImageAlt }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [{ url: ogImage, alt: ogImageAlt }],
  },
};

export default function HomePage() {
  return <LandingPage />;
}
