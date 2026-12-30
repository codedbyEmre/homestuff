import type { Metadata } from "next";
import Link from "next/link";
import { PopularProducts } from "@/components/shop/popular-products";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <div className="shell pt-6">
        <div className="rounded-panel bg-leaf px-6 py-14 sm:px-12 sm:py-20">
          <h1 className="text-4xl font-bold sm:text-6xl">This page is not here</h1>
          <p className="mt-3 max-w-[46ch] text-lg">
            The link may be old, or the address has a typo. Search from the top of the page, or start from the shop.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/shop" className="btn btn-solid">
              Shop All Products
            </Link>
            <Link href="/" className="btn btn-line">
              Go to Home
            </Link>
          </div>
        </div>
      </div>
      <PopularProducts />
    </>
  );
}
