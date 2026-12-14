import { requireFeature } from "@/lib/features";
import JudgeClient from "./JudgeClient";
export const dynamic = "force-dynamic";
export const metadata = { title: "Judge Scoring" };
export default async function JudgePage() {
  await requireFeature("judges");
  return <JudgeClient />;
}
