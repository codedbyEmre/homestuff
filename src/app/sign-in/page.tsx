import type { Metadata } from "next";
import { LitHouse } from "@/components/account/lit-house";
import { SignIn } from "@/components/account/sign-in";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to HomeStuff with Google, Apple or your email address.",
};

export default function Page() {
  return (
    <div className="entry shell grid gap-x-10 gap-y-8 pt-2 lg:min-h-[min(46rem,calc(100dvh-6.5rem))] lg:grid-cols-2">
      <div className="flex justify-center lg:items-center lg:py-10">
        <SignIn />
      </div>
      <div className="relative h-44 overflow-hidden rounded-panel bg-forest-deep max-lg:order-first sm:h-64 lg:h-auto">
        {/* Small screens show the upper floors only, so that both buttons stay in view. */}
        <LitHouse className="absolute left-1/2 top-5 w-[min(78%,24rem)] -translate-x-1/2 sm:top-8 lg:bottom-0 lg:top-auto lg:h-[88%] lg:w-auto" />
      </div>
    </div>
  );
}
