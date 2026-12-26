import type { Metadata } from "next";
import CreateWizard from "../../components/create/CreateWizard";
import type { VibeId } from "../../lib/types";

export const metadata: Metadata = {
  title: "Create a birthday wish — WishBooth",
};

// Query preselects the wizard vibe, so render per request (no stale HTML).
export const dynamic = "force-dynamic";

interface CreatePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function parseInitialVibe(
  value: string | string[] | undefined,
): VibeId | undefined {
  return value === "romantic" || value === "bestie" ? value : undefined;
}

export default async function CreatePage({ searchParams }: CreatePageProps) {
  const query = await searchParams;
  return <CreateWizard initialVibe={parseInitialVibe(query.vibe)} />;
}
