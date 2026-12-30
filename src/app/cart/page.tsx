import type { Metadata } from "next";
import { CartView } from "@/components/checkout/cart-view";
import { PageHeader } from "@/components/ui/page-header";
import { PreloadCatalog } from "@/lib/catalog-client";

export const metadata: Metadata = { title: "Cart" };

export default function Page() {
  return (
    <>
      <PageHeader title="Cart" />
      <div className="shell">
        <PreloadCatalog />
        <CartView />
      </div>
    </>
  );
}
