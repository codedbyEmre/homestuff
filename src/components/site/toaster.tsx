"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { dismissToast, useToast } from "@/lib/store";

export function Toaster() {
  const toast = useToast();
  const id = toast?.id;

  useEffect(() => {
    if (id === undefined) return;
    const timer = setTimeout(() => dismissToast(id), 5000);
    return () => clearTimeout(timer);
  }, [id]);

  const action = "shrink-0 rounded-full px-3 py-2 font-semibold text-leaf hover:bg-white/10";
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4 max-lg:bottom-24"
    >
      {toast && (
        <div
          key={toast.id}
          className="pointer-events-auto flex max-w-full items-center gap-3 rounded-full bg-ink py-2 pl-4 pr-2 text-[0.9375rem] text-white shadow-float transition duration-200 starting:translate-y-3 starting:opacity-0"
        >
          <Check className="size-4 shrink-0 text-leaf" aria-hidden="true" />
          <span className="truncate py-1.5 pr-2">{toast.text}</span>
          {toast.action?.href && (
            <Link href={toast.action.href} className={action} onClick={() => dismissToast(toast.id)}>
              {toast.action.label}
            </Link>
          )}
          {toast.action?.run && (
            <button
              type="button"
              className={action}
              onClick={() => {
                toast.action?.run?.();
                dismissToast(toast.id);
              }}
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
