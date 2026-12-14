import { requireFeature } from "@/lib/features";
import JoinForm from "./JoinForm";
export const dynamic = "force-dynamic";
export default async function JoinIndexPage() {
  await requireFeature("inviteLinks");
  return <JoinForm />;
}
