import type { Metadata } from "next";
import Link from "next/link";
import { WishlistView } from "@/components/account/wishlist-view";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Wishlist" };

export default function Page() {
  return (
    <>
      <PageHeader title="Wishlist">
        Products you saved.{" "}
        <Link href="/sign-in" className="link">
          Sign in
        </Link>{" "}
        to see them on every device.
      </PageHeader>
      <div className="shell">
        <WishlistView />
      </div>
    </>
  );
}
