import { requireFeature } from "@/lib/features";
import StatusClient from "./StatusClient";
export const dynamic = "force-dynamic";
export const metadata = { title: "Registration Status" };
export default async function StatusPage() {
  await requireFeature("statusLookup");
  return <StatusClient />;
}
