import { getSettings } from "@/lib/settings";
import { googleLoginAvailable } from "@/lib/gating";
import RegisterForm from "./RegisterForm";
export const dynamic = "force-dynamic";
export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ invite?: string }> }) {
  const settings = await getSettings();
  const { invite } = await searchParams;
  return <RegisterForm googleEnabled={googleLoginAvailable(settings)} inviteCode={invite ?? ""} />;
}
