import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { Photo } from "@/components/ui/photo";

export const metadata: Metadata = {
  title: "Sustainability",
  description: "What HomeStuff does about packaging, repairs and old devices.",
};

const parts = [
  {
    title: "Packaging",
    text: "Parcels are cardboard and paper tape, with no plastic filler. Boxes come in nine sizes so we ship less air.",
  },
  {
    title: "Repairs",
    text: "We stock seals, batteries and cables for the products we sell. If a part can be replaced, we send it with instructions.",
  },
  {
    title: "Old devices",
    text: "Send back any small device when you buy a new one. Working ones are refurbished, the rest are recycled for parts.",
  },
  {
    title: "What we have not solved",
    text: "Express delivery still travels by road in a half-empty van. If you can wait, standard shipping is the better choice.",
  },
];

export default function SustainabilityPage() {
  return (
    <>
      <PageHeader title="Sustainability">The most sustainable product is the one you do not have to replace.</PageHeader>
      <div className="shell grid items-start gap-6 lg:grid-cols-[1fr_1.25fr] lg:gap-10">
        <div className="relative aspect-3/2 overflow-hidden rounded-panel bg-stone lg:sticky lg:top-24 lg:aspect-4/5">
          <Photo name="monstera" alt="A monstera in a pot against a pale wall" eager sizes="(min-width: 1024px) 42vw, 94vw" />
        </div>
        <dl className="divide-y divide-line rounded-panel bg-panel px-6 sm:px-10">
          {parts.map(({ title, text }) => (
            <div key={title} className="py-8">
              <dt className="text-2xl font-bold tracking-[-0.022em]">{title}</dt>
              <dd className="mt-2 max-w-[54ch] text-lg leading-relaxed text-muted">{text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  );
}
