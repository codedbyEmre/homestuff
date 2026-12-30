import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { Photo } from "@/components/ui/photo";

export const metadata: Metadata = {
  title: "Our Story",
  description: "How HomeStuff chooses what to sell, and what it leaves out.",
};

const rules = [
  {
    title: "We live with it first",
    text: "Every product spends at least a month in one of our homes before it goes on the site.",
  },
  {
    title: "It has to be fixable",
    text: "Batteries, seals and cables wear out. We pick products where you can replace those parts.",
  },
  {
    title: "One good version is enough",
    text: "You will not find twelve kettles here. We compared them so you do not have to.",
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHeader title="Our Story">
        HomeStuff started with a drawer full of gadgets nobody used, and a question: which of these would we buy again?
      </PageHeader>
      <div className="shell">
        <div className="relative aspect-3/2 overflow-hidden rounded-panel bg-stone sm:aspect-5/2">
          <Photo name="livingBright" alt="A bright living room with a grey sofa, green armchairs and a tall palm" eager sizes="(min-width: 1376px) 1296px, 94vw" />
        </div>
        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.4fr] lg:gap-14">
          <h2 className="text-3xl font-bold leading-[1.12] sm:text-4xl">Most of what was in that drawer had been a good idea once</h2>
          <div className="grid max-w-[62ch] gap-4 text-lg leading-relaxed">
            <p>
              It failed for small reasons. The app stopped working, the charger was odd, or it simply did not look like
              something you would leave out on a table.
            </p>
            <p>
              So we began keeping a list of the things that did last. Friends asked for it, then friends of friends, and
              at some point it made more sense to sell the list than to keep sending it.
            </p>
          </div>
        </div>
        <ul className="mt-12 grid gap-8 rounded-panel bg-panel p-6 sm:p-10 md:grid-cols-3">
          {rules.map(({ title, text }) => (
            <li key={title}>
              <h3 className="text-xl font-bold">{title}</h3>
              <p className="mt-2 text-muted">{text}</p>
            </li>
          ))}
        </ul>
        <Link href="/collections" className="btn btn-solid mt-8">
          See the Collections
        </Link>
      </div>
    </>
  );
}
