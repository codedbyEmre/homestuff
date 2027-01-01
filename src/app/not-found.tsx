import type { Metadata } from "next";
import Link from "next/link";
import { MiniPlan } from "@/components/plan/mini-plan";
import { OnePerRoom } from "@/components/shop/one-per-room";
import { roomHref } from "@/data/rooms";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <div className="shell grid items-center gap-x-16 gap-y-8 pb-14 pt-10 lg:grid-cols-[1fr_30rem] lg:py-20">
        <div>
          <h1 className="text-5xl font-bold leading-[0.98] tracking-[-0.035em] sm:text-7xl">There is no such room</h1>
          <p className="mt-4 max-w-[46ch] text-lg text-muted">
            The link may be old, or the address has a typo. Pick one of the rooms we do have.
          </p>
          <Link href="/" className="btn btn-solid mt-6">
            Back to the front door
          </Link>
        </div>
        <nav aria-label="Rooms">
          <MiniPlan href={roomHref} />
        </nav>
      </div>
      <div className="shell">
        <div className="walled pt-8">
          <OnePerRoom />
        </div>
      </div>
    </>
  );
}
