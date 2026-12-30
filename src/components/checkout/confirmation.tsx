"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { messageOf } from "@/lib/api";
import type { OrderView } from "@/lib/api-types";
import { formatPrice } from "@/lib/format";
import { checkPayment, finishOrder, isPlaced } from "@/lib/payment";
import { pendingPayment, useHydrated, useOrders } from "@/lib/store";
import { OrderDetails } from "./order-card";

function Message({ title, children, actions }: { title: string; children: ReactNode; actions: ReactNode }) {
  return (
    <div className="rounded-panel bg-panel px-6 py-16 text-center" role="status">
      <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
      <p className="mx-auto mt-3 max-w-[52ch] text-muted">{children}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">{actions}</div>
    </div>
  );
}

function howPaid({ payment, status, totals }: OrderView) {
  if (status === "paymentReview") return "is placed. iyzico is still checking the payment, and we pack it right after.";
  if (payment === "card") return `is placed, and your payment of ${formatPrice(totals.total)} arrived.`;
  return `is placed. You pay ${formatPrice(totals.total)} when it arrives.`;
}

type Outcome = { kind: "waiting"; order: OrderView } | { kind: "unpaid" } | { kind: "unclear"; message: string };

/** Shows the newest order. After a card payment it first asks how that ended. */
export function Confirmation() {
  const hydrated = useHydrated();
  const pending = pendingPayment.use();
  const [order] = useOrders();
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (!pending) return;
    let current = true;
    checkPayment(pending)
      .then((found) => {
        if (!current) return;
        if (found && isPlaced(found)) {
          finishOrder(found);
        } else if (found?.status === "awaitingPayment") {
          setOutcome({ kind: "waiting", order: found });
        } else {
          setOutcome({ kind: "unpaid" });
          pendingPayment.set(() => null);
        }
      })
      .catch((error: unknown) => {
        if (current) setOutcome({ kind: "unclear", message: messageOf(error) });
      });
    return () => {
      current = false;
    };
  }, [pending, round]);

  const checkAgain = () => {
    setOutcome(null);
    setRound((count) => count + 1);
  };

  if (!hydrated || (pending && !outcome)) {
    return (
      <div className="grid min-h-[28rem] place-items-center rounded-panel bg-panel text-muted" aria-busy="true">
        {hydrated && <p role="status">Checking your payment</p>}
      </div>
    );
  }
  if (outcome?.kind === "unpaid") {
    return (
      <Message
        title="The payment did not go through"
        actions={
          <>
            <Link href="/checkout" className="btn btn-solid">
              Back to Checkout
            </Link>
            <Link href="/cart" className="btn btn-line">
              View Cart
            </Link>
          </>
        }
      >
        No order was placed and your card was not charged. Your cart is still full, so you can try again, use another
        card or pay on delivery.
      </Message>
    );
  }
  if (pending && outcome) {
    return (
      <Message
        title={outcome.kind === "waiting" ? "Your payment is not finished" : "We cannot check your payment yet"}
        actions={
          <>
            {outcome.kind === "waiting" && outcome.order.paymentUrl && (
              <a href={outcome.order.paymentUrl} className="btn btn-solid">
                Go to Payment
              </a>
            )}
            <button type="button" onClick={checkAgain} className="btn btn-line">
              Check Again
            </button>
          </>
        }
      >
        {outcome.kind === "waiting"
          ? "We hold your products for a while. If you have just paid, it can take a moment until iyzico tells us."
          : outcome.message}
      </Message>
    );
  }
  if (!order) {
    return (
      <Message
        title="No order yet"
        actions={
          <Link href="/shop" className="btn btn-solid">
            Shop All Products
          </Link>
        }
      >
        Once you place an order, its details show up here.
      </Message>
    );
  }
  return (
    <div className="rounded-panel bg-panel p-5 sm:p-10">
      <span className="grid size-14 place-items-center rounded-full bg-leaf">
        <Check className="size-7 text-forest" strokeWidth={2.5} aria-hidden="true" />
      </span>
      <h1 className="mt-5 text-4xl font-bold sm:text-5xl">Thank you, {order.firstName}</h1>
      <p className="mt-3 max-w-[56ch] text-lg text-muted">
        Order <strong className="text-ink">{order.number}</strong> {howPaid(order)}
      </p>
      <div className="mt-9 border-t border-line pt-8">
        <OrderDetails order={order} />
      </div>
      <div className="mt-9 flex flex-wrap gap-3">
        <Link href="/shop" className="btn btn-solid">
          Keep Shopping
        </Link>
        <Link href="/account" className="btn btn-line">
          See All Orders
        </Link>
      </div>
    </div>
  );
}
