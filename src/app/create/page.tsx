import type { Metadata } from "next";
import CreateWizard from "../../components/create/CreateWizard";
import {
  parseExperienceQuery,
  parseOccasionQuery,
  parseVibeQuery,
} from "../../lib/create-query";

export const metadata: Metadata = {
  title: "Create a wish — WishBooth",
};

// Query preselects the wizard vibe, occasion and photo experience, so render
// per request (no stale HTML).
export const dynamic = "force-dynamic";

interface CreatePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function CreatePage({ searchParams }: CreatePageProps) {
  const query = await searchParams;
  return (
    <CreateWizard
      initialVibe={parseVibeQuery(query.vibe)}
      initialOccasion={parseOccasionQuery(query.occasion)}
      initialExperience={parseExperienceQuery(query.experience)}
    />
  );
}
