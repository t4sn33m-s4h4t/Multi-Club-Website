import { getSettings } from "@/lib/settings";
import { googleLoginAvailable } from "@/lib/gating";
import LoginForm from "./LoginForm";
export const dynamic = "force-dynamic";
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const settings = await getSettings();
  const { error } = await searchParams;
  const initialError = error === "google" ? "Google sign-in failed. Please try email and password." : error === "google-disabled" ? "Google sign-in is not enabled." : "";
  return <LoginForm googleEnabled={googleLoginAvailable(settings)} initialError={initialError} />;
}
