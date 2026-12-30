"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useRef, useState } from "react";
import type { Product } from "@/lib/catalog";
import { ProductCard } from "./product-card";

export function ProductCarousel({ title, products }: { title: string; products: Product[] }) {
  const track = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  const measure = () => {
    const el = track.current;
    if (!el) return;
    const start = el.scrollLeft < 8;
    const end = el.scrollLeft + el.clientWidth > el.scrollWidth - 8;
    setEdge((current) => (current.start === start && current.end === end ? current : { start, end }));
  };

  const move = (direction: 1 | -1) => {
    const el = track.current;
    el?.scrollBy({ left: direction * el.clientWidth * 0.9, behavior: "smooth" });
  };

  const arrow = "icon-btn bg-panel shadow-float disabled:opacity-40 disabled:hover:bg-panel";
  return (
    <section aria-label={title} className="mt-10">
      <div className="shell flex items-center justify-between gap-4">
        <h2 className="text-2xl font-bold sm:text-[1.75rem]">{title}</h2>
        <div className="flex gap-3">
          <button type="button" className={arrow} onClick={() => move(-1)} disabled={edge.start} aria-label="Previous products">
            <ArrowLeft className="size-5" aria-hidden="true" />
          </button>
          <button type="button" className={arrow} onClick={() => move(1)} disabled={edge.end} aria-label="More products">
            <ArrowRight className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>
      <ul
        ref={track}
        onScroll={measure}
        className="no-scrollbar shell mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 sm:gap-4 xl:gap-5"
        style={{ scrollPaddingInline: "clamp(1rem, 3.2vw, 2.5rem)" }}
      >
        {products.map((product) => (
          <li
            key={product.slug}
            className="w-[min(15.5rem,70vw)] shrink-0 snap-start sm:w-[calc((100%-1rem)/2)] md:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-3rem)/4)] xl:w-[calc((100%-3.75rem)/4)]"
          >
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
    </section>
  );
}
