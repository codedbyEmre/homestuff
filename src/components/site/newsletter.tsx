"use client";

import { Check, Copy, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Photo } from "@/components/ui/photo";
import { api, messageOf } from "@/lib/api";
import type { PromoView } from "@/lib/api-types";
import { isEmail, textOf } from "@/lib/checkout";
import { WELCOME_PERCENT } from "@/lib/pricing";
import { setPromo, showToast } from "@/lib/store";

type Problem = { field: "email" | "consent" | null; text: string } | null;

export function Newsletter() {
  const [problem, setProblem] = useState<Problem>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [promo, setNewPromo] = useState<PromoView | undefined>();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (!isEmail(textOf(form, "email"))) {
      setProblem({ field: "email", text: "Enter an email address like name@example.com." });
    } else if (!form.get("consent")) {
      setProblem({ field: "consent", text: "Tick the box so we can send you the code." });
    } else {
      setProblem(null);
      setBusy(true);
      try {
        setNewPromo(
          await api<PromoView | undefined>("/newsletter", {
            method: "POST",
            body: { email: textOf(form, "email"), consent: true },
          }),
        );
        setDone(true);
      } catch (error) {
        setProblem({ field: null, text: messageOf(error) });
      }
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="newsletter-title" className="shell mt-10">
      <div className="relative isolate grid overflow-hidden rounded-panel bg-linear-to-r from-[#86a27c] via-[#5f7f59] to-[#48663f] text-white md:grid-cols-[11rem_1fr] lg:grid-cols-[15rem_1fr_1.35fr] lg:items-center">
        <div className="relative hidden self-stretch md:row-span-2 md:block lg:row-span-1">
          <Photo
            name="pilea"
            alt=""
            sizes="240px"
            focus={[0.5, 0.62]}
            ratio="1:1"
            className="mix-blend-multiply [mask-image:linear-gradient(to_right,#000_70%,transparent)]"
          />
        </div>
        <h2
          id="newsletter-title"
          className="px-6 pt-8 text-3xl font-bold leading-[1.12] sm:text-4xl md:pl-8 lg:py-10"
        >
          Get {WELCOME_PERCENT}% Off
          <br />
          Your First Order
        </h2>
        <div className="px-6 pb-8 pt-5 md:pl-8 lg:my-7 lg:border-l lg:border-white/35 lg:py-2 lg:pl-9 lg:pr-10">
          {done ? (
            <div role="status" className="flex flex-wrap items-center gap-3">
              <p className="w-full text-lg">
                You are on the list.{promo && " Use this code at checkout:"}
              </p>
              {promo && (
                <button
                  type="button"
                  className="btn bg-white text-forest hover:bg-leaf-soft"
                  onClick={async () => {
                    setPromo(promo);
                    try {
                      await navigator.clipboard.writeText(promo.code);
                      showToast("Code copied and applied to your cart");
                    } catch {
                      showToast("Code applied to your cart");
                    }
                  }}
                >
                  {promo.code}
                  <Copy className="size-4" aria-hidden="true" />
                  <span className="sr-only">Copy the code and apply it to the cart</span>
                </button>
              )}
            </div>
          ) : (
            <form noValidate onSubmit={submit}>
              <div className="flex rounded-full bg-white p-1.5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-white">
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  placeholder="Enter your email"
                  aria-label="Email address"
                  aria-invalid={problem?.field === "email"}
                  aria-describedby={problem ? "newsletter-problem" : undefined}
                  className="min-w-0 flex-1 rounded-full bg-transparent px-4 text-ink outline-none placeholder:text-[#6a6f65]"
                />
                <button type="submit" className="btn btn-solid px-6" aria-label="Subscribe" disabled={busy}>
                  <Send className="size-5" aria-hidden="true" />
                </button>
              </div>
              <label className="mt-3 flex min-h-8 w-fit items-start gap-2.5 text-[0.9375rem] leading-snug">
                <span className="relative mt-px size-5 shrink-0">
                  <input
                    type="checkbox"
                    name="consent"
                    className="peer size-5 appearance-none rounded-md border border-white bg-white/15 checked:bg-white focus-visible:outline-white"
                  />
                  <Check
                    strokeWidth={3}
                    className="pointer-events-none absolute inset-0.5 size-4 text-forest opacity-0 peer-checked:opacity-100"
                    aria-hidden="true"
                  />
                </span>
                Subscribe to get exclusive deals, new arrivals and more.
              </label>
              {problem && (
                <p id="newsletter-problem" role="alert" className="mt-2 w-fit rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-rust">
                  {problem.text}
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
