import { UserRoundCog } from "lucide-react";
import { AccountState } from "@/components/account-state";
export default function AccountSetupPage() {
  return (
    <AccountState
      icon={UserRoundCog}
      title="Profile setup required"
      description="Your sign-in is valid, but the faculty profile could not be loaded. Ask the Super Admin to run the profile/bootstrap setup, then retry."
    />
  );
}
