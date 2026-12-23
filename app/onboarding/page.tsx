import type { Metadata } from "next";
import { Questions } from "@/components/onboarding/questions";
import { getLibrary } from "@/lib/content/loader";
import { summarize } from "@/lib/content/read";

export const metadata: Metadata = { title: "Find your path", description: "Five short questions, and you know where to start." };

export default function OnboardingPage() {
  const { lessons, guides } = getLibrary();
  return (
    <div className="shell">
      <Questions lessons={lessons.map(summarize)} guides={guides.map(({ meta: { slug, title, description, tiers } }) => ({ slug, title, description, tiers }))} />
    </div>
  );
}
