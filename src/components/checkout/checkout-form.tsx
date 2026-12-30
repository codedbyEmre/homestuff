"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { CatalogNotice } from "@/components/shop/catalog-notice";
import { Field } from "@/components/ui/field";
import { Photo } from "@/components/ui/photo";
import { rememberAddress, useAccount } from "@/lib/account";
import { api, ApiError, messageOf } from "@/lib/api";
import type { OrderView, PaymentMethod, PaymentOptions, PlaceOrder, ShippingMethod } from "@/lib/api-types";
import { reloadCatalog } from "@/lib/catalog-client";
import {
  countries,
  findProblems,
  newRequestId,
  readDraft,
  saveDraft,
  textOf,
  toPhone,
  type Problems,
} from "@/lib/checkout";
import { cx, formatPrice } from "@/lib/format";
import { finishOrder, giveUpPayment, isPlaced } from "@/lib/payment";
import { computeTotals, shippingMethods } from "@/lib/pricing";
import { pendingPayment, setPromo, useCart, useHydrated, usePromo } from "@/lib/store";
import { EmptyCart } from "./cart-lines";
import { PromoField, TotalRows } from "./order-summary";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="border-t border-line pt-7 first:border-0 first:pt-0">
      <legend className="float-left mb-4 w-full text-xl font-bold tracking-[-0.02em]">{title}</legend>
      <div className="clear-both">{children}</div>
    </fieldset>
  );
}

function Choice({
  name,
  value,
  checked,
  onChange,
  children,
  aside,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <label
      className={cx(
        "flex min-h-14 items-center gap-3.5 rounded-2xl border px-4 py-3 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-forest",
        checked ? "border-forest bg-leaf-soft" : "border-[#c9c7bf] bg-white hover:border-forest",
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        className="size-5 shrink-0 accent-forest outline-none"
      />
      <span className="flex-1">{children}</span>
      {aside && <span className="font-semibold">{aside}</span>}
    </label>
  );
}

export function CheckoutForm({ options }: { options: PaymentOptions }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const { lines, status } = useCart();
  const promo = usePromo();
  const account = useAccount();
  // Not shown before hydration, so the empty draft on the server makes no difference.
  const [draft] = useState(readDraft);
  const [shipping, setShipping] = useState<ShippingMethod>(draft.shipping === "express" ? "express" : "standard");
  const [payment, setPayment] = useState<PaymentMethod>(
    options.card && draft.payment !== "delivery" ? "card" : "delivery",
  );
  const [problems, setProblems] = useState<Problems>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [placed, setPlaced] = useState(false);
  // One id per checkout. If an answer gets lost and the form is sent again, the API returns the same order.
  const requestId = useRef<string | null>(null);

  useEffect(() => {
    // The Back button on iyzico's page can bring this page back exactly as it was left, still busy.
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) setBusy(false);
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  if (!hydrated || placed || account.status === "loading" || status === "loading") {
    return <div className="min-h-[36rem] rounded-panel bg-panel" aria-busy="true" />;
  }
  if (status === "failed") {
    return (
      <div className="rounded-panel bg-panel px-6">
        <CatalogNotice status={status} />
      </div>
    );
  }
  if (lines.length === 0) {
    return (
      <div className="rounded-panel bg-panel px-6">
        <EmptyCart />
      </div>
    );
  }

  const customer = account.status === "customer" ? account.customer : null;
  const priced = lines.map(({ product, qty }) => ({ price: product.price, qty }));
  const percentOff = promo?.percent;
  const totals = computeTotals(priced, { percentOff, shipping });

  /** Both the product list and the pages that this browser keeps still have the old one. */
  function showNewStock() {
    void reloadCatalog();
    router.refresh();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const found = findProblems(form);
    setProblems(found);
    setFailure(null);
    const [first] = Object.keys(found);
    if (first) {
      element.querySelector<HTMLInputElement>(`#${first}`)?.focus();
      return;
    }

    const address = {
      street: textOf(form, "address"),
      city: textOf(form, "city"),
      postcode: textOf(form, "postcode"),
      country: textOf(form, "country"),
    };
    const details: Omit<PlaceOrder, "requestId"> = {
      email: textOf(form, "email"),
      firstName: textOf(form, "firstName"),
      lastName: textOf(form, "lastName"),
      address,
      shipping,
      payment,
      phone: payment === "card" ? toPhone(textOf(form, "phone")) : null,
      promoCode: promo?.code ?? null,
      items: lines.map(({ slug, option, qty }) => ({ slug, option: option ?? null, qty })),
      expectedTotal: totals.total,
    };

    setBusy(true);
    try {
      const earlier = await giveUpPayment();
      if (earlier) requestId.current = null;
      let order = earlier && isPlaced(earlier) ? earlier : null;
      if (!order) {
        requestId.current ??= newRequestId();
        // Before the order, so that a lost answer can still be looked up.
        if (payment === "card") {
          pendingPayment.set(() => requestId.current);
          saveDraft(form);
        }
        order = await api<OrderView>("/orders", {
          method: "POST",
          body: { requestId: requestId.current, ...details } satisfies PlaceOrder,
        });
        rememberAddress(address);
        if (order.paymentUrl) {
          window.location.assign(order.paymentUrl);
          return;
        }
      }
      setPlaced(true);
      // A card order without a page to pay on is not certain yet. The next page finds out.
      if (isPlaced(order)) finishOrder(order);
      router.push("/checkout/confirmation");
      showNewStock();
    } catch (error) {
      setBusy(false);
      if (error instanceof ApiError && error.code === "promo_refused") {
        setPromo(null);
        setFailure(`${error.message} It is removed, so check the new total.`);
      } else {
        setFailure(messageOf(error));
        // The price or the stock may have moved.
        showNewStock();
      }
    }
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_25rem]">
      <form id="checkout" noValidate onSubmit={submit} className="grid gap-8 rounded-panel bg-panel p-5 sm:p-8">
        <Section title="Contact">
          <Field
            name="email"
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="name@example.com"
            defaultValue={draft.email ?? customer?.email}
            problem={problems.email}
          />
        </Section>

        <Section title="Delivery Address">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              name="firstName"
              label="First name"
              autoComplete="given-name"
              maxLength={100}
              defaultValue={draft.firstName ?? customer?.firstName}
              problem={problems.firstName}
            />
            <Field
              name="lastName"
              label="Last name"
              autoComplete="family-name"
              maxLength={100}
              defaultValue={draft.lastName ?? customer?.lastName}
              problem={problems.lastName}
            />
            <Field
              name="address"
              label="Street and house number"
              autoComplete="street-address"
              maxLength={200}
              defaultValue={draft.address ?? customer?.address?.street}
              problem={problems.address}
              className="sm:col-span-2"
            />
            <Field
              name="city"
              label="City"
              autoComplete="address-level2"
              maxLength={100}
              defaultValue={draft.city ?? customer?.address?.city}
              problem={problems.city}
            />
            <Field
              name="postcode"
              label="ZIP or postal code"
              autoComplete="postal-code"
              maxLength={20}
              defaultValue={draft.postcode ?? customer?.address?.postcode}
              problem={problems.postcode}
            />
            <div className="sm:col-span-2">
              <label htmlFor="country" className="mb-1.5 block text-sm font-medium">
                Country
              </label>
              <select
                id="country"
                name="country"
                autoComplete="country-name"
                defaultValue={draft.country ?? customer?.address?.country}
                className="field select-arrow"
              >
                {countries.map((country) => (
                  <option key={country}>{country}</option>
                ))}
              </select>
            </div>
          </div>
        </Section>

        <Section title="Shipping">
          <div className="grid gap-2.5">
            {shippingMethods.map(({ id, name, time }) => {
              const cost = computeTotals(priced, { percentOff, shipping: id }).shipping;
              return (
                <Choice
                  key={id}
                  name="shipping"
                  value={id}
                  checked={shipping === id}
                  onChange={() => setShipping(id)}
                  aside={cost === 0 ? "Free" : formatPrice(cost)}
                >
                  <span className="block font-semibold">{name}</span>
                  <span className="block text-sm text-muted">{time}</span>
                </Choice>
              );
            })}
          </div>
        </Section>

        <Section title="Payment">
          {options.card ? (
            <div className="grid gap-2.5">
              <Choice name="payment" value="card" checked={payment === "card"} onChange={() => setPayment("card")}>
                <span className="block font-semibold">Card</span>
                <span className="block text-sm text-muted">
                  You enter it on the secure page of iyzico, our payment provider.
                </span>
              </Choice>
              {payment === "card" && (
                <div className="grid gap-4 py-2">
                  {options.cardTest && (
                    <p className="rounded-2xl bg-stone px-4 py-3 text-sm">
                      <strong>Test mode.</strong> Only iyzico’s test cards work, and no money is taken.
                    </p>
                  )}
                  <Field
                    name="phone"
                    label="Mobile phone"
                    type="tel"
                    autoComplete="tel"
                    maxLength={30}
                    defaultValue={draft.phone}
                    hint="With the country code, like +90 535 000 00 00. iyzico asks for it. We do not keep it."
                    problem={problems.phone}
                  />
                </div>
              )}
              <Choice
                name="payment"
                value="delivery"
                checked={payment === "delivery"}
                onChange={() => setPayment("delivery")}
              >
                <span className="block font-semibold">Pay on delivery</span>
                <span className="block text-sm text-muted">You pay when your order arrives.</span>
              </Choice>
            </div>
          ) : (
            <p className="rounded-2xl bg-leaf-soft px-4 py-3">
              <span className="block font-semibold">Pay on delivery</span>
              <span className="block text-sm">
                You pay when your order arrives. Card payment is not available right now.
              </span>
            </p>
          )}
        </Section>
      </form>

      <aside aria-label="Order summary" className="grid gap-5 rounded-panel bg-panel p-5 sm:p-7 lg:sticky lg:top-24">
        <h2 className="text-xl font-bold">Your Order</h2>
        <ul className="grid gap-3.5">
          {lines.map(({ key, product, option, qty }) => (
            <li key={key} className="flex items-center gap-3.5">
              <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-stone">
                <Photo name={product.photo} focus={product.focus} zoom={product.zoom} ratio="1:1" alt="" sizes="56px" />
              </span>
              <span className="min-w-0 flex-1 leading-snug">
                <span className="block font-medium">{product.name}</span>
                <span className="block text-sm text-muted">
                  Qty {qty}
                  {option && `, ${option}`}
                </span>
              </span>
              <span className="tabular-nums">{formatPrice(product.price * qty)}</span>
            </li>
          ))}
        </ul>
        <PromoField />
        <TotalRows totals={totals} />
        <button type="submit" form="checkout" className="btn btn-solid min-h-12" disabled={busy}>
          {payment === "card"
            ? busy
              ? "Opening Payment Page"
              : "Continue to Payment"
            : busy
              ? "Placing Order"
              : "Place Order"}
        </button>
        {(failure || Object.keys(problems).length > 0) && (
          <p role="alert" className="text-center text-sm text-rust">
            {failure ?? "Some details are missing. They are marked in the form."}
          </p>
        )}
      </aside>
    </div>
  );
}
