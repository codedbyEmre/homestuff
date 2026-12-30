import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { PageHeader } from "@/components/ui/page-header";
import { PreloadCatalog } from "@/lib/catalog-client";
import { getPaymentOptions } from "@/lib/payment-options";

export const metadata: Metadata = { title: "Checkout" };

async function Form() {
  return <CheckoutForm options={await getPaymentOptions()} />;
}

export default function Page() {
  return (
    <>
      <PageHeader title="Checkout" />
      <div className="shell">
        <PreloadCatalog />
        <Suspense fallback={<div className="min-h-[36rem] rounded-panel bg-panel" aria-busy="true" />}>
          <Form />
        </Suspense>
      </div>
    </>
  );
}
