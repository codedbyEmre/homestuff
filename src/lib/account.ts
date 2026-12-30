"use client";

import { api, ApiError } from "@/lib/api";
import type { CustomerView, ExternalPage, Register, Session, SignIn } from "@/lib/api-types";
import { createStore } from "@/lib/create-store";
import { cart, forgetEverything, lineKey, showToast, wishlist, type CartItem } from "@/lib/store";

/**
 * Signing in, and keeping the cart and wishlist of a signed-in customer the same everywhere.
 *
 * The browser's own copy is what the page shows, so changes appear at once. Each change is then
 * saved to the account. What was saved last is remembered, so the next visit can tell a copy that
 * is merely old, which the account replaces, from one with changes that never got through.
 */

type Account = { status: "loading" } | { status: "guest" } | { status: "customer"; customer: CustomerView };

const account = createStore<Account>({ status: "loading" });
export const useAccount = account.use;

/** Where the person icon leads. */
export const useAccountLink = () =>
  account.use().status === "guest" ? { name: "Sign In", href: "/sign-in" } : { name: "Account", href: "/account" };

export const providerNames = { google: "Google", apple: "Apple" };
export type Provider = keyof typeof providerNames;
export const isProvider = (name: string | null): name is Provider => name !== null && Object.hasOwn(providerNames, name);

const signedIn = () => account.get().status === "customer";

/** Browsers can block storage, or clear it while the sign-in cookie stays. */
const storage = {
  read(key: string) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  write(key: string, value: string | null) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {
      // The copy in memory is enough for this visit.
    }
  },
};

function createSync<T>(name: string, local: { get(): T; set(update: () => T): void }, toBody: (value: T) => unknown) {
  const key = `homestuff:saved-${name}`;
  const serialize = (value: T) => JSON.stringify(toBody(value));
  let saved = storage.read(key);
  let running = false;

  const remember = (value: string | null) => {
    saved = value;
    storage.write(key, value);
  };

  /** Saves until nothing is new, so quick changes in a row never arrive in the wrong order. */
  async function save() {
    if (running) return;
    running = true;
    try {
      while (signedIn() && saved !== serialize(local.get())) {
        const value = local.get();
        await api(`/account/${name}`, { method: "PUT", body: toBody(value) });
        remember(serialize(value));
      }
    } catch (error) {
      if (error instanceof ApiError && error.code === "401") account.set(() => ({ status: "guest" }));
      // Anything else stays unsaved, and goes along with the next change or the next visit.
    } finally {
      running = false;
    }
  }

  /** Takes over what the account holds, unless this browser has changes that never got through. */
  function catchUp(value: T) {
    // Nothing remembered means that this browser lost its copy. An empty one must not empty the account.
    if (saved !== null && saved !== serialize(local.get())) {
      void save();
      return;
    }
    remember(serialize(value));
    local.set(() => value);
  }

  return { save, catchUp, forget: () => remember(null) };
}

const cartSync = createSync("cart", cart, (items) => ({
  items: items.map(({ slug, option, qty }) => ({ slug, option: option ?? null, qty })),
}));
const wishlistSync = createSync("wishlist", wishlist, (slugs) => ({ slugs }));

const toItems = (lines: Session["cart"]): CartItem[] =>
  lines.map(({ slug, option, qty }) => ({ slug, qty, ...(option ? { option } : {}) }));

let started = false;

/** Called once per page load. */
export async function startAccount() {
  if (started) return;
  started = true;
  cart.subscribe(() => void cartSync.save());
  wishlist.subscribe(() => void wishlistSync.save());

  const session = await api<Session>("/account/session").catch(() => null);
  // Signing in may have been quicker than this answer.
  if (account.get().status !== "loading") return;
  if (!session?.customer) {
    account.set(() => ({ status: "guest" }));
    return;
  }
  const comesFrom = new URLSearchParams(window.location.search).get("signed-in");
  if (isProvider(comesFrom)) {
    window.history.replaceState(null, "", window.location.pathname);
    enter(session);
    showToast(`Signed in with ${providerNames[comesFrom]}`);
    return;
  }
  const { customer } = session;
  account.set(() => ({ status: "customer", customer }));
  cartSync.catchUp(toItems(session.cart));
  wishlistSync.catchUp(session.wishlist);
}

/** Adds what the visitor picked as a guest to what the account already holds. */
function enter({ customer, cart: savedCart, wishlist: savedWishes }: Session) {
  if (!customer) return;
  account.set(() => ({ status: "customer", customer }));
  cart.set((picked) => {
    const lines = new Map(toItems(savedCart).map((item) => [lineKey(item), item]));
    for (const item of picked) {
      const saved = lines.get(lineKey(item));
      lines.set(lineKey(item), saved ? { ...saved, qty: Math.max(saved.qty, item.qty) } : item);
    }
    return [...lines.values()];
  });
  wishlist.set((picked) => [...new Set([...picked, ...savedWishes])]);
}

export const signIn = async (body: SignIn) =>
  enter(await api<Session>("/account/sign-in", { method: "POST", body }));

/** Leaves for Google or Apple. Visitors return to /account?signed-in=…, or to /sign-in if it did not work. */
export async function openProvider(provider: Provider) {
  const { url } = await api<ExternalPage>(`/account/external/${provider}`, { method: "POST" });
  window.location.assign(url);
}

export const register = async (body: Register) =>
  enter(await api<Session>("/account/register", { method: "POST", body }));

export async function signOut() {
  await api("/account/sign-out", { method: "POST" });
  // First the status, or the emptied cart would be saved to the account.
  account.set(() => ({ status: "guest" }));
  forgetEverything();
  cartSync.forget();
  wishlistSync.forget();
}

/** The API remembers the address of the last order. This shows it without a reload. */
export const rememberAddress = (address: CustomerView["address"]) =>
  account.set((current) =>
    current.status === "customer" ? { ...current, customer: { ...current.customer, address } } : current,
  );
