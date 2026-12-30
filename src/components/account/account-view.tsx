"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { signOut, useAccount } from "@/lib/account";
import { api, messageOf } from "@/lib/api";
import type { CustomerView, OrderView } from "@/lib/api-types";
import { plural } from "@/lib/format";
import { showToast, useOrders, useWishlist } from "@/lib/store";
import { OrderList } from "./order-list";

export function AccountView() {
  const account = useAccount();
  if (account.status === "loading") {
    return <div className="min-h-[28rem] rounded-panel bg-panel" aria-busy="true" />;
  }
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_22rem]">
      {account.status === "customer" ? <CustomerOrders /> : <Guest />}
      <div className="grid gap-5">
        {account.status === "customer" && <Details customer={account.customer} />}
        <WishlistCard />
      </div>
    </div>
  );
}

function Guest() {
  const placed = useOrders();
  return (
    <div className="grid gap-5">
      <SignInCard />
      {placed.length > 0 && (
        <section aria-labelledby="orders-title" className="rounded-panel bg-panel p-5 sm:p-8">
          <h2 id="orders-title" className="text-2xl font-bold">
            Ordered as a Guest
          </h2>
          <p className="mt-1 text-muted">Saved in this browser only.</p>
          <OrderList orders={placed} showStatus={false} />
        </section>
      )}
    </div>
  );
}

function SignInCard() {
  return (
    <section aria-labelledby="sign-in-title" className="rounded-panel bg-panel p-5 sm:p-8">
      <h2 id="sign-in-title" className="text-2xl font-bold">
        You Are Not Signed In
      </h2>
      <p className="mt-1 max-w-[52ch] text-muted">
        With an account, your cart, wishlist and orders come with you to every device.
      </p>
      <Link href="/sign-in" className="btn btn-solid mt-5">
        Sign In
      </Link>
    </section>
  );
}

function CustomerOrders() {
  const [orders, setOrders] = useState<OrderView[] | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    api<OrderView[]>("/orders").then(
      (list) => current && setOrders(list),
      (error: unknown) => current && setFailure(messageOf(error)),
    );
    return () => {
      current = false;
    };
  }, []);

  return (
    <section
      aria-labelledby="orders-title"
      aria-busy={!orders && !failure}
      className="min-h-72 rounded-panel bg-panel p-5 sm:p-8"
    >
      <h2 id="orders-title" className="text-2xl font-bold">
        Orders
      </h2>
      {failure && (
        <p role="alert" className="mt-3 text-rust">
          {failure}
        </p>
      )}
      {orders?.length === 0 && (
        <>
          <p className="mt-3 max-w-[42ch] text-muted">Nothing ordered yet. Your orders show up here once you place one.</p>
          <Link href="/shop" className="btn btn-solid mt-5">
            Shop All Products
          </Link>
        </>
      )}
      {orders && orders.length > 0 && <OrderList orders={orders} showStatus />}
    </section>
  );
}

function Details({ customer }: { customer: CustomerView }) {
  const [busy, setBusy] = useState(false);
  const { address } = customer;
  return (
    <section aria-labelledby="details-title" className="rounded-panel bg-panel p-5 sm:p-7">
      <h2 id="details-title" className="text-xl font-bold">
        Your Details
      </h2>
      <dl className="mt-4 grid gap-4">
        {/* Google and Apple do not always tell the name. The first order adds it. */}
        {(customer.firstName || customer.lastName) && (
          <div>
            <dt className="text-sm text-muted">Name</dt>
            <dd className="font-medium">
              {customer.firstName} {customer.lastName}
            </dd>
          </div>
        )}
        <div>
          <dt className="text-sm text-muted">Email</dt>
          <dd className="break-words font-medium">{customer.email}</dd>
        </div>
        {customer.signsInWith.length > 0 && (
          <div>
            <dt className="text-sm text-muted">Connected to</dt>
            <dd className="font-medium">{customer.signsInWith.join(" and ")}</dd>
          </div>
        )}
        <div>
          <dt className="text-sm text-muted">Delivery address</dt>
          <dd className="font-medium">
            {address ? (
              <>
                <span className="block">{address.street}</span>
                <span className="block">
                  {address.city} {address.postcode}
                </span>
                <span className="block">{address.country}</span>
              </>
            ) : (
              "Saved with your first order"
            )}
          </dd>
        </div>
      </dl>
      <button
        type="button"
        className="btn btn-line mt-6"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await signOut();
            showToast("Signed out");
          } catch (error) {
            showToast(messageOf(error));
            setBusy(false);
          }
        }}
      >
        Sign Out
      </button>
    </section>
  );
}

function WishlistCard() {
  const wished = useWishlist().length;
  return (
    <section aria-labelledby="saved-title" className="rounded-panel bg-leaf p-5 sm:p-7">
      <h2 id="saved-title" className="text-xl font-bold">
        Wishlist
      </h2>
      <p className="mt-1">
        {wished ? `You saved ${plural(wished, "product")}.` : "Tap the heart on a product to save it for later."}
      </p>
      <Link href={wished ? "/wishlist" : "/shop"} className="btn btn-solid mt-4">
        {wished ? "Open Wishlist" : "Browse Products"}
      </Link>
    </section>
  );
}
