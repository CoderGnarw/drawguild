import type { Metadata } from "next";
import Link from "next/link";
import { NewThreadPage } from "@/components/community/new-thread";

export const metadata: Metadata = { title: "Suggest a lesson" };

export default function SubmitLessonPage() {
  return <NewThreadPage kind="lesson" title="Suggest a lesson" intro={<>Only the idea for now. An editor reads it and answers right below your post. Then you write it, with help. <Link className="link" href="/contribute">Here&rsquo;s how it works.</Link></>} topic="general" back="/community/submit-lesson" />;
}
