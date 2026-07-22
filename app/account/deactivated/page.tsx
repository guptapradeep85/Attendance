import { ShieldOff } from "lucide-react";
import { AccountState } from "@/components/account-state";
export default function DeactivatedPage() {
  return (
    <AccountState
      icon={ShieldOff}
      title="Account deactivated"
      description="This faculty account is not currently active. Contact the Department Super Admin if you believe this is an error."
    />
  );
}
