import type { Metadata } from "next";
import { AccountView } from "@/components/account/account-view";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Account" };

export default function Page() {
  return (
    <>
      <PageHeader title="Account">Your orders and details in one place.</PageHeader>
      <div className="shell">
        <AccountView />
      </div>
    </>
  );
}
