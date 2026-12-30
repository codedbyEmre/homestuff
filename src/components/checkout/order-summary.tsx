"use client";

import { X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { api, ApiError, messageOf } from "@/lib/api";
import type { PromoView, Totals } from "@/lib/api-types";
import { formatPrice } from "@/lib/format";
import { setPromo, usePromo } from "@/lib/store";

export function TotalRows({ totals }: { totals: Totals }) {
  return (
    <dl className="grid gap-2.5 tabular-nums">
      <div className="flex justify-between">
        <dt className="text-muted">Subtotal</dt>
        <dd>{formatPrice(totals.subtotal)}</dd>
      </div>
      {totals.discount > 0 && (
        <div className="flex justify-between text-forest">
          <dt>Discount</dt>
          <dd className="shrink-0 whitespace-nowrap">−{formatPrice(totals.discount)}</dd>
        </div>
      )}
      <div className="flex justify-between">
        <dt className="text-muted">Shipping</dt>
        <dd>{totals.shipping === 0 ? "Free" : formatPrice(totals.shipping)}</dd>
      </div>
      <div className="mt-1.5 flex items-baseline justify-between border-t border-line pt-4 text-xl font-bold">
        <dt>Total</dt>
        <dd>{formatPrice(totals.total)}</dd>
      </div>
    </dl>
  );
}

export function PromoField() {
  const promo = usePromo();
  const [code, setCode] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const wanted = code.trim();
    if (!wanted) {
      setProblem("Enter a code first.");
      return;
    }
    setBusy(true);
    try {
      setPromo(await api<PromoView>(`/promos/${encodeURIComponent(wanted)}`));
      setCode("");
    } catch (error) {
      setProblem(
        error instanceof ApiError && error.code === "404"
          ? "That code does not work. Check for typos and try again."
          : messageOf(error),
      );
    }
    setBusy(false);
  }

  if (promo) {
    return (
      <p className="flex items-center justify-between rounded-2xl bg-leaf-soft py-1 pl-4 pr-1">
        <span>
          Code <strong>{promo.code}</strong> takes {promo.percent}% off
        </span>
        <button type="button" className="icon-btn hover:bg-leaf" onClick={() => setPromo(null)} aria-label="Remove promo code">
          <X className="size-4" aria-hidden="true" />
        </button>
      </p>
    );
  }

  return (
    <form noValidate onSubmit={submit}>
      <label htmlFor="promo" className="mb-1.5 block text-sm font-medium">
        Promo code
      </label>
      <div className="flex gap-2">
        <input
          id="promo"
          value={code}
          onChange={(event) => {
            setCode(event.target.value);
            setProblem(null);
          }}
          autoComplete="off"
          autoCapitalize="characters"
          aria-invalid={problem !== null}
          aria-describedby={problem ? "promo-problem" : undefined}
          className="field min-h-11 uppercase"
        />
        <button type="submit" className="btn btn-line" disabled={busy}>
          Apply
        </button>
      </div>
      {problem && (
        <p id="promo-problem" role="alert" className="mt-1.5 text-sm text-rust">
          {problem}
        </p>
      )}
    </form>
  );
}
