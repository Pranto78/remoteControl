import { redirect } from "next/navigation";
import SettingsView, { type Tab } from "./SettingsView";
import { getSession } from "@/lib/session";
import { getAdminProfile } from "@/lib/auth";
import { getPanelSettings } from "@/lib/panel";

const TABS: Tab[] = ["profile", "password", "appearance"];

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  const { tab } = await searchParams;
  let profile = { email: session.email, name: "" };
  let profileError = "";
  try {
    profile = await getAdminProfile(session.email);
  } catch (err) {
    profileError = (err as Error).message;
  }
  return (
    <SettingsView
      tab={TABS.includes(tab as Tab) ? (tab as Tab) : "profile"}
      profile={profile}
      profileError={profileError}
      panel={await getPanelSettings()}
    />
  );
}
