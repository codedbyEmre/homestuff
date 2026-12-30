import type { Metadata } from "next";
import { Confirmation } from "@/components/checkout/confirmation";

export const metadata: Metadata = { title: "Your order" };

export default function Page() {
  return (
    <div className="shell pt-6">
      <Confirmation />
    </div>
  );
}
