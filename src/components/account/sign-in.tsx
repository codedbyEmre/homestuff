"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { isProvider, providerNames, useAccount, type Provider } from "@/lib/account";
import { useOrders } from "@/lib/store";
import { EmailForm } from "./email-form";
import { ProviderButtons } from "./provider-buttons";

type View = "choices" | "sign-in" | "register";

/** Why Google or Apple sent the visitor back without signing them in. The API puts it in the address. */
type Outcome = { provider: Provider; result: string } | null;

const outcomeTexts: Record<string, (name: string) => string> = {
  cancelled: (name) => `You left ${name} before signing in. Nothing has changed.`,
  no_email: (name) => `${name} did not give us a confirmed email address, and orders need one. Use your email instead.`,
  failed: (name) => `Signing in with ${name} did not work. Try again, or use your email instead.`,
};

const titles: Record<View, { title: string; intro: string }> = {
  choices: { title: "Who is at the door?", intro: "Sign in to see your orders, and to find your cart and saved things on every device." },
  "sign-in": { title: "Sign in with email", intro: "Your cart, saved things and orders come with you to every device." },
  register: { title: "Make yourself at home", intro: "Your cart, saved things and orders come with you to every device." },
};

export function SignIn() {
  return (
    <Suspense fallback={<SignInView outcome={null} />}>
      <SignInFromUrl />
    </Suspense>
  );
}

function SignInFromUrl() {
  const params = useSearchParams();
  const provider = params.get("provider");
  const result = params.get("result");
  return <SignInView outcome={isProvider(provider) && result ? { provider, result } : null} />;
}

function SignInView({ outcome }: { outcome: Outcome }) {
  const router = useRouter();
  const account = useAccount();
  const ordered = useOrders().length > 0;
  const name = outcome && providerNames[outcome.provider];
  const connecting = outcome?.result === "connect";
  const [view, setView] = useState<View>(connecting ? "sign-in" : "choices");
  const [problem, setProblem] = useState<string | null>(
    outcome && name && !connecting ? (outcomeTexts[outcome.result] ?? outcomeTexts.failed)(name) : null,
  );

  const isCustomer = account.status === "customer";
  useEffect(() => {
    if (isCustomer) router.replace("/account");
  }, [isCustomer, router]);

  const { title, intro } =
    connecting && view === "sign-in"
      ? {
          title: `Connect ${name}`,
          intro: `Your ${name} email address already has an account here. Sign in with its password this once, and ${name} works from then on.`,
        }
      : titles[view];
  const small = "link py-1.5 text-[0.9375rem] font-medium";
  const open = (next: View) => {
    setView(next);
    setProblem(null);
  };

  return (
    <div className="w-full max-w-[25rem]">
      <h1 className="text-[2.625rem] font-bold leading-none tracking-[-0.03em] sm:text-5xl">{title}</h1>
      <p className="mt-3 text-[1.0625rem] leading-relaxed text-muted">{intro}</p>
      <div className="mt-7">
        {view === "choices" ? (
          <>
            <ProviderButtons onProblem={setProblem} />
            <p role="status" className={problem ? "mt-4 text-[0.9375rem] text-rust" : "sr-only"}>
              {problem}
            </p>
            <div className="mt-4 text-center">
              <button type="button" className={small} onClick={() => open("sign-in")}>
                Use your email instead
              </button>
            </div>
            <p className="mt-7 border-t border-line pt-5 text-sm leading-relaxed text-muted">
              Google and Apple tell us your name and email address, never your password.{" "}
              <Link href="/legal/privacy" className="link">
                Privacy policy
              </Link>
            </p>
            {ordered && (
              <p className="mt-3 text-sm text-muted">
                Ordered without an account?{" "}
                <Link href="/account" className="link">
                  See your orders
                </Link>
              </p>
            )}
          </>
        ) : (
          <>
            {/* The key empties the fields when the form changes its purpose. */}
            <EmailForm key={view} isNew={view === "register"} />
            <div className="mt-5 flex flex-wrap justify-between gap-x-6 gap-y-1">
              {!connecting && (
                <button
                  type="button"
                  className={small}
                  onClick={() => open(view === "register" ? "sign-in" : "register")}
                >
                  {view === "register" ? "I already have an account" : "Create an account"}
                </button>
              )}
              <button type="button" className={small} onClick={() => open("choices")}>
                Use Google or Apple
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
