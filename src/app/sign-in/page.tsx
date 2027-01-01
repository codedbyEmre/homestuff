import type { Metadata } from "next";
import { SignIn } from "@/components/account/sign-in";
import { NightPlan } from "@/components/plan/floor-plan";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to Antre with Google, Apple or your email address.",
};

export default function Page() {
  return (
    <div className="entry shell grid gap-x-16 gap-y-8 pt-6 lg:min-h-[min(44rem,calc(100dvh-5rem))] lg:grid-cols-[1fr_1.5fr] lg:items-center lg:pt-0">
      <SignIn />
      <NightPlan className="w-full max-lg:order-first max-lg:max-w-[34rem]" />
    </div>
  );
}
