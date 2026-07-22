import { Clock3 } from "lucide-react";
import { getCurrentAccount } from "@/lib/auth";
import { AccountState } from "@/components/account-state";
export default async function PendingPage() {
  const account = await getCurrentAccount();
  return (
    <AccountState
      icon={Clock3}
      title="Approval pending"
      description={`Your verified account${account.profile?.full_name ? ` for ${account.profile.full_name}` : ""} is waiting for Super Admin approval. You’ll be able to access institutional records after activation.`}
    />
  );
}
