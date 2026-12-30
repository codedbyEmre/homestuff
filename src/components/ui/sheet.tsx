"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { Toaster } from "@/components/site/toaster";
import { cx } from "@/lib/format";

type Props = {
  open: boolean;
  onClose: () => void;
  side: "left" | "right" | "top";
  title: string;
  children: ReactNode;
  /** Following a link normally closes the panel. Filters stay open so several can be set. */
  keepOpenOnLink?: boolean;
};

const body = {
  left: "absolute inset-y-0 left-0 w-[min(22rem,88vw)] rounded-r-panel",
  right: "absolute inset-y-0 right-0 w-full sm:w-[27rem] sm:rounded-l-panel",
  top: "mx-auto mt-3 w-[min(44rem,calc(100%-1.5rem))] max-h-[calc(100dvh-1.5rem)] rounded-panel sm:mt-16",
};

/** Panel over the page. A native dialog, so focus trapping and Escape come from the browser. */
export function Sheet({ open, onClose, side, title, children, keepOpenOnLink }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="sheet"
      data-side={side}
      aria-label={title}
      onClose={onClose}
      onClick={(event) => {
        const target = event.target as Element;
        if (target === event.currentTarget) onClose();
        else if (!keepOpenOnLink && target.closest("a")) onClose();
      }}
    >
      <div className={cx("sheet-body flex flex-col overflow-hidden bg-panel text-ink", body[side])}>
        {side !== "top" && (
          <div className="flex items-center justify-between border-b border-line py-3 pl-6 pr-3">
            <h2 className="text-xl font-bold">{title}</h2>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
        )}
        {children}
      </div>
      {/* An open dialog covers the page, so messages need a place inside it too. */}
      {open && <Toaster />}
    </dialog>
  );
}
