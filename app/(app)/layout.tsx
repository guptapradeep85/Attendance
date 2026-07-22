import { AppShell } from "@/components/app-shell";
import { requireActiveAccount } from "@/lib/auth";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireActiveAccount();
  return <AppShell profile={profile}>{children}</AppShell>;
}
