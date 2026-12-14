import { cookies } from "next/headers";
import { getSettings } from "./settings";
import { parseLang, type Lang } from "./i18n";

export async function getLang(): Promise<Lang> {
  const jar = await cookies();
  const cookieLang = jar.get("mcw_lang")?.value;
  if (cookieLang) return parseLang(cookieLang);
  const settings = await getSettings();
  return parseLang(settings.language);
}

export async function getMode(): Promise<string> {
  const jar = await cookies();
  return jar.get("mcw_mode")?.value === "dark" ? "dark" : "light";
}
