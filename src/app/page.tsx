import { Search } from "lucide-react";
import Link from "next/link";
import { FloorPlan } from "@/components/plan/floor-plan";
import { MiniPlan } from "@/components/plan/mini-plan";
import { ProductGrid } from "@/components/shop/product-card";
import { Newsletter } from "@/components/site/newsletter";
import { Photo } from "@/components/ui/photo";
import { collections } from "@/data/collections";
import { roomHref, rooms } from "@/data/rooms";
import { countByCategory } from "@/lib/catalog";
import { getSummaries } from "@/lib/catalog-server";

const PER_ROOM = 3;

export default async function HomePage() {
  const { products } = await getSummaries();
  const counts = countByCategory(products);
  return (
    <>
      <div className="shell pt-6 sm:pt-8">
        <FloorPlan counts={counts}>
          <h1 className="text-[clamp(2.75rem,12vw,3.75rem)] font-bold leading-[0.98] tracking-[-0.035em] md:text-5xl lg:text-[clamp(2.25rem,3.9vw,3.5rem)]">
            Come in and pick a room
          </h1>
          <p className="mt-4 max-w-[34ch] text-lg leading-snug lg:mt-[1.1vw] lg:text-[clamp(0.9375rem,1.25vw,1.125rem)]">
            {products.length} things for the home, kept where you would use them.
          </p>
          <form action="/shop" role="search" className="mt-5 flex h-12 max-w-[21rem] border-2 border-wall lg:mt-[1.4vw] lg:max-w-[72%]">
            <input
              type="search"
              name="q"
              required
              placeholder="Or search, like “lamp”"
              aria-label="Search products"
              enterKeyHint="search"
              className="min-w-0 flex-1 bg-page px-3 outline-none placeholder:text-muted focus-visible:bg-glow max-sm:text-base"
            />
            <button type="submit" className="grid w-12 place-items-center bg-wall text-white hover:bg-lamp hover:text-ink" aria-label="Search">
              <Search className="size-5" aria-hidden="true" />
            </button>
          </form>
        </FloorPlan>
      </div>

      <div className="mt-16 grid gap-16 lg:mt-24 lg:gap-24">
        {rooms.map(({ id, name, line }) => {
          const here = products.filter(({ category }) => category === id);
          if (here.length === 0) return null;
          return (
            <section key={id} aria-labelledby={`room-${id}`} className="shell">
              <div className="walled grid gap-x-12 gap-y-6 pt-6 lg:grid-cols-[17rem_1fr] lg:pt-8 xl:grid-cols-[20rem_1fr]">
                <div className="lg:flex lg:flex-col">
                  <h2 id={`room-${id}`} className="text-4xl font-bold leading-none tracking-[-0.03em] lg:text-5xl">
                    {name}
                  </h2>
                  <p className="mt-3 max-w-[36ch] text-muted">{line}</p>
                  <Link href={roomHref(id)} className="btn btn-line mt-5 self-start">
                    See all {here.length}
                  </Link>
                  <MiniPlan lit={id} className="mt-auto w-full max-lg:hidden" />
                </div>
                <ProductGrid
                  products={here.slice(0, PER_ROOM)}
                  className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 max-md:[&>li:nth-child(3)]:hidden"
                />
              </div>
            </section>
          );
        })}
      </div>

      <section aria-labelledby="sets-title" className="shell mt-16 lg:mt-24">
        <div className="walled grid gap-6 pt-6 lg:grid-cols-[17rem_1fr] lg:gap-12 lg:pt-8 xl:grid-cols-[20rem_1fr]">
          <div>
            <h2 id="sets-title" className="text-4xl font-bold leading-none tracking-[-0.03em] lg:text-5xl">
              Sets
            </h2>
            <p className="mt-3 max-w-[36ch] text-muted">Things from different rooms that solve one problem together.</p>
          </div>
          <ul className="divide-y divide-line border-b border-line">
            {collections.map(({ slug, name, summary, photo, focus }) => (
              <li key={slug} className="group relative flex items-center gap-5 py-4 hover:bg-glow sm:gap-8">
                <span className="relative h-20 w-28 shrink-0 overflow-hidden bg-plaster sm:h-24 sm:w-40">
                  <Photo name={photo} focus={focus} ratio="5:3" alt="" sizes="160px" />
                </span>
                <div className="min-w-0 xl:grid xl:flex-1 xl:grid-cols-2 xl:items-center xl:gap-8">
                  <h3 className="text-xl font-bold sm:text-2xl">
                    <Link href={`/collections/${slug}`} className="after:absolute after:inset-0">
                      {name}
                    </Link>
                  </h3>
                  <p className="mt-1 text-muted xl:mt-0">{summary}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <Newsletter />
    </>
  );
}
