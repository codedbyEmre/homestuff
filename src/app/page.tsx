import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { ProductBrowser } from "@/components/shop/product-browser";
import { ProductCarousel } from "@/components/shop/product-carousel";
import { HeroPhoto } from "@/components/site/hero-photo";
import { Newsletter } from "@/components/site/newsletter";
import { getProducts, pageSize } from "@/lib/catalog";
import { getSummaries } from "@/lib/catalog-server";

const picks = [
  "smart-led-bulb",
  "portable-bluetooth-speaker",
  "desk-organizer",
  "smart-plug-wifi",
  "ring-vase",
  "cable-knit-throw",
  "smartwatch-active",
  "gooseneck-kettle",
];

export default async function HomePage() {
  const { categories, products } = await getSummaries();
  return (
    <>
      <section className="relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <HeroPhoto />
          {/* Lifts the text off the photo: from below on phones, from the left on wider screens. */}
          <div className="absolute inset-0 bg-linear-to-b from-paper from-35% via-paper/75 via-55% to-paper/0 to-80% sm:bg-linear-to-r sm:from-8% sm:via-40% sm:to-66%" />
        </div>
        <div className="shell pb-72 pt-7 sm:pb-24 sm:pt-12 lg:pb-32 lg:pt-16">
          <p className="text-[0.9375rem] font-semibold">Home & Lifestyle</p>
          <h1 className="mt-2 text-[clamp(2.1rem,10.6vw,2.75rem)] font-bold leading-[1.04] tracking-[-0.035em] sm:text-6xl lg:text-7xl">
            Smart Gadgets <br />
            for a <span className="text-forest">Better Home</span>
          </h1>
          <p className="mt-4 max-w-[30ch] text-lg leading-snug sm:text-xl">
            Discover practical, stylish and smart solutions for your home.
          </p>
          <Link href="/shop" className="btn btn-solid mt-6 min-h-13 px-8 text-base">
            Shop Now
            <ArrowRight className="size-5" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <div className="relative -mt-8 px-[clamp(0rem,1.6vw,1.25rem)]">
        <div className="mx-auto max-w-[84.75rem]">
          <ProductBrowser
            path="/"
            title="Find What You Need"
            heading="h2"
            categories={categories}
            first={products.slice(0, pageSize["/"])}
            total={products.length}
          />
        </div>
      </div>

      <ProductCarousel title="You May Also Like" products={getProducts(products, picks)} />
      <Newsletter />
    </>
  );
}
