import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Careers", description: "Open roles at HomeStuff." };

const roles = [
  { title: "Product Tester", place: "Remote", hours: "Part time", text: "Live with new products for a month and write down everything that annoys you." },
  { title: "Customer Support Specialist", place: "Portland, OR", hours: "Full time", text: "Answer questions by email and chat, and tell the rest of us what keeps coming up." },
  { title: "Frontend Developer", place: "Remote", hours: "Full time", text: "Keep this shop fast, clear and easy to use on any screen." },
];

export default function CareersPage() {
  return (
    <>
      <PageHeader title="Careers">We are a small team, and we hire slowly. These roles are open now.</PageHeader>
      <div className="shell">
        <ul className="divide-y divide-line rounded-panel bg-panel px-6 sm:px-10">
          {roles.map(({ title, place, hours, text }) => (
            <li key={title} className="grid gap-4 py-7 md:grid-cols-[1fr_auto] md:items-center">
              <div>
                <h2 className="text-2xl font-bold">{title}</h2>
                <p className="mt-0.5 text-sm font-semibold">
                  {place}, {hours.toLowerCase()}
                </p>
                <p className="mt-2 max-w-[58ch] text-muted">{text}</p>
              </div>
              <Link href="/contact" className="btn btn-line justify-self-start" aria-label={`Ask about ${title}`}>
                Ask About This Role
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
