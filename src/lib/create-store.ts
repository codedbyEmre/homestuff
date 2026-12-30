"use client";

import { useSyncExternalStore } from "react";

/** A small store that React components can subscribe to. With a key, it is kept in localStorage. */
export function createStore<T>(initial: T, key?: string, isValid?: (value: unknown) => value is T) {
  let value = initial;
  let loaded = !key;
  const listeners = new Set<() => void>();

  const load = () => {
    loaded = true;
    value = initial;
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(key!) ?? "null");
      if (saved !== null && isValid?.(saved)) value = saved;
    } catch {
      // Storage is blocked or holds something unreadable. Start fresh.
    }
  };

  const get = () => {
    if (!loaded) load();
    return value;
  };

  const set = (update: (current: T) => T) => {
    value = update(get());
    if (key) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        // The change still applies for this visit.
      }
    }
    listeners.forEach((listener) => listener());
  };

  // Keeps several open tabs in step.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== key && event.key !== null) return;
    load();
    listeners.forEach((listener) => listener());
  };

  const subscribe = (listener: () => void) => {
    if (key && listeners.size === 0) window.addEventListener("storage", onStorage);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (key && listeners.size === 0) window.removeEventListener("storage", onStorage);
    };
  };

  return { get, set, subscribe, use: () => useSyncExternalStore(subscribe, get, () => initial) };
}

export const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
