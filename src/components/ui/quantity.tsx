"use client";

import { Minus, Plus } from "lucide-react";

export function Quantity({
  value,
  max,
  onChange,
  label,
  compact,
}: {
  value: number;
  max: number;
  onChange: (value: number) => void;
  label: string;
  compact?: boolean;
}) {
  const size = compact ? "size-9 pointer-coarse:size-11" : "size-11";
  const button = `grid place-items-center rounded-full hover:bg-leaf-soft disabled:opacity-35 disabled:hover:bg-transparent ${size}`;
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex items-center rounded-full border border-[#c9c7bf] bg-white"
    >
      <button
        type="button"
        className={button}
        onClick={() => onChange(value - 1)}
        disabled={value <= 1}
        aria-label="Decrease quantity"
      >
        <Minus className="size-4" aria-hidden="true" />
      </button>
      <span className="min-w-7 text-center font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className={button}
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label="Increase quantity"
      >
        <Plus className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
