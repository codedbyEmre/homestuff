"use client";

import { Check, Copy } from "lucide-react";
import { useState, type FormEvent } from "react";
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
    <section aria-labelledby="newsletter-title" className="shell mt-20 lg:mt-28">
      <div className="grid gap-x-12 gap-y-6 rounded-tr-[clamp(4rem,14vw,12rem)] bg-lamp px-6 py-10 sm:px-10 lg:grid-cols-[1.1fr_1fr] lg:items-end lg:px-14 lg:py-16">
        <h2 id="newsletter-title" className="max-w-[15ch] text-4xl font-bold leading-none tracking-[-0.03em] sm:text-5xl lg:text-6xl">
          Leave a light on for us
        </h2>
        <div className="lg:pr-20">
          {done ? (
            <div role="status">
              <p className="text-lg">You are on the list.{promo && " Use this code at checkout:"}</p>
              {promo && (
                <button
                  type="button"
                  className="btn mt-3 bg-wall text-white hover:bg-wall-deep"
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
              <p className="max-w-[42ch] text-lg leading-snug">
                One letter a month about what is new in which room, and {WELCOME_PERCENT}% off your first order.
              </p>
              <div className="mt-5 flex gap-2 max-sm:flex-col">
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  placeholder="name@example.com"
                  aria-label="Email address"
                  aria-invalid={problem?.field === "email"}
                  aria-describedby={problem ? "newsletter-problem" : undefined}
                  className="h-12 min-w-0 flex-1 bg-page px-4 outline-none placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wall max-sm:flex-none max-sm:text-base"
                />
                <button type="submit" className="btn min-h-12 bg-wall text-white hover:bg-wall-deep" disabled={busy}>
                  Send me the code
                </button>
              </div>
              <label className="mt-4 flex min-h-8 w-fit items-start gap-2.5 leading-snug">
                <span className="relative mt-px size-5 shrink-0">
                  <input
                    type="checkbox"
                    name="consent"
                    className="peer size-5 appearance-none border-2 border-wall bg-page checked:bg-wall"
                  />
                  <Check
                    strokeWidth={3}
                    className="pointer-events-none absolute inset-0.5 size-4 text-white opacity-0 peer-checked:opacity-100"
                    aria-hidden="true"
                  />
                </span>
                Yes, write to me. I can stop it in every letter.
              </label>
              {problem && (
                <p id="newsletter-problem" role="alert" className="mt-3 w-fit bg-page px-3 py-1.5 font-medium text-rust">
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
