import { requireFeature } from "@/lib/features";
import PartnerForm from "./PartnerForm";
export const dynamic = "force-dynamic";
export default async function PartnersPage() {
  await requireFeature("partners");
  return (
    <div className="mx-auto max-w-xl py-10">
      <h1 className="text-3xl font-bold">Become a Club Partner</h1>
      <p className="mt-2" style={{ color: "var(--color-muted)" }}>Partner clubs help spread the word and join our events together.</p>
      <PartnerForm />
    </div>
  );
}
