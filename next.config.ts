import type { NextConfig } from "next";

// cacheComponents / partialPrefetching are intentionally left off: wish pages
// read fresh data per request and classic dynamic rendering keeps that simple.
const nextConfig: NextConfig = {};

export default nextConfig;
