import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/site/contact-form";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Contact Us" };

export default function ContactPage() {
  return (
    <>
      <PageHeader title="Contact Us">We reply within one business day, usually sooner.</PageHeader>
      <div className="shell grid items-start gap-5 lg:grid-cols-[1fr_22rem]">
        <div className="rounded-panel bg-panel p-6 sm:p-10">
          <ContactForm />
        </div>
        <aside className="rounded-panel bg-leaf p-6 sm:p-7">
          <h2 className="text-xl font-bold">Faster Answers</h2>
          <ul className="mt-3 grid gap-1">
            <li>
              <Link href="/help/shipping" className="link inline-block py-1.5">
                Where is my parcel?
              </Link>
            </li>
            <li>
              <Link href="/help/returns" className="link inline-block py-1.5">
                How do I return something?
              </Link>
            </li>
            <li>
              <Link href="/help/faq" className="link inline-block py-1.5">
                Everything else
              </Link>
            </li>
          </ul>
          <p className="mt-5 border-t border-forest/20 pt-5">
            Monday to Friday, 9 am to 6 pm
            <span className="block">help@homestuff.example</span>
          </p>
        </aside>
      </div>
    </>
  );
}
