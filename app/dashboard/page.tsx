import type { Metadata } from "next";
import { Dashboard } from "@/components/dashboard/dashboard";
import { getLibrary } from "@/lib/content/loader";
import { summarize } from "@/lib/content/read";

export const metadata: Metadata = { title: "Dashboard", description: "Your next lesson, your week, and what you’ve practiced so far." };

export default function DashboardPage() {
  const { lessons, guides } = getLibrary();
  return <Dashboard lessons={lessons.map(summarize)} guides={guides.map(({ meta: { slug, title, description } }) => ({ slug, title, description }))} />;
}
