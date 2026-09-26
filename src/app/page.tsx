import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export default async function RootPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/onboarding");
  // A signed-in user with zero exams is a valid state now (they may have
  // used "Skip for now" in onboarding) — send them to Today either way;
  // its own empty state handles prompting them to add an exam.
  redirect("/today");
}
