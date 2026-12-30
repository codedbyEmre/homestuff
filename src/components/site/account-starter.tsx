"use client";

import { useEffect } from "react";
import { startAccount } from "@/lib/account";

/** Finds out who is visiting and loads their saved cart and wishlist. */
export function AccountStarter() {
  useEffect(() => void startAccount(), []);
  return null;
}
