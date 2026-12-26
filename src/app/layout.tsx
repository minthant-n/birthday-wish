import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Analytics } from "@vercel/analytics/next";
import { getSiteUrl } from "../lib/site";
import "./globals.css";
import "../styles.scss";

export const metadata: Metadata = {
  // Resolves relative OG/Twitter image URLs for every route, including the
  // not-found render where the wish page's generateMetadata returns {}.
  metadataBase: getSiteUrl(),
  title: "WishBooth — Birthday wish studio",
  description:
    "Make a lovely animated birthday wish page with photos, a letter and a song — share it with a link.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Playfair+Display:wght@500;600;700&family=Dancing+Script:wght@400;700&family=Noto+Sans+Myanmar:wght@400;500;600&family=Noto+Serif+Myanmar:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
