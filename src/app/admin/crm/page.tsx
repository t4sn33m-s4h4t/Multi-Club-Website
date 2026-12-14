import { requireUser } from "@/lib/auth";
import { can } from "@/lib/capabilities";
import { requireFeature } from "@/lib/features";
import CrmClient from "./CrmClient";
export const dynamic = "force-dynamic";
export default async function AdminCrmPage() {
  await requireFeature("crm");
  const user = await requireUser();
  if (!user || !(await can(user, "manage_participants")))
    return <p>You do not have permission to manage contacts.</p>;
  return <CrmClient />;
}
