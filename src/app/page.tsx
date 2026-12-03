import AppShell from "@/components/AppShell";
import { getState } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function Home() {
  const initial = await getState();
  return <AppShell initial={initial} />;
}
