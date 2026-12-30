"use client";

import { useEffect } from "react";
import { preload } from "react-dom";
import type { Catalog } from "@/lib/catalog";
import { createStore } from "@/lib/create-store";

/**
 * The full product list in the browser. Pages come with the products they show, so this is only loaded once the
 * cart, the search, the wishlist or the filters need it. It then stays until the next full page load.
 */
const url = "/catalog.json";

export type CatalogStatus = "loading" | "ready" | "failed";

const store = createStore<{ catalog: Catalog | null; failed: boolean }>({ catalog: null, failed: false });
let latest = 0;

/** Gets the newest list. The one from before stays in use until then, and also if this fails. */
export async function reloadCatalog() {
  const turn = ++latest;
  store.set(({ catalog }) => ({ catalog, failed: false }));
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url} answered ${response.status}.`);
    const catalog = (await response.json()) as Catalog;
    // An answer that was overtaken by a later request is out of date.
    if (turn === latest) store.set(() => ({ catalog, failed: false }));
  } catch {
    if (turn === latest) store.set(({ catalog }) => ({ catalog, failed: true }));
  }
}

function loadCatalog() {
  const { catalog, failed } = store.get();
  if (latest === 0 || (!catalog && failed)) void reloadCatalog();
}

export function useCatalog(needed: boolean): { catalog: Catalog | null; status: CatalogStatus } {
  const { catalog, failed } = store.use();
  useEffect(() => {
    if (needed) loadCatalog();
  }, [needed]);
  return { catalog, status: catalog ? "ready" : failed ? "failed" : "loading" };
}

/** For pages that are little use without the list. The browser then gets it along with the scripts. */
export function PreloadCatalog() {
  if (typeof window === "undefined") preload(url, { as: "fetch", crossOrigin: "anonymous", fetchPriority: "low" });
  return null;
}
