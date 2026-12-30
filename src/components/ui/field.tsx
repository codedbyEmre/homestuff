import type { InputHTMLAttributes } from "react";

type Props = { name: string; label: string; problem?: string; hint?: string; className?: string } & Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "name"
>;

/** A labelled input with room for a hint and a problem. The id is the name, so names must be unique on a page. */
export function Field({ name, label, problem, hint, className, ...input }: Props) {
  const note = problem ?? hint;
  return (
    <div className={className}>
      <label htmlFor={name} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <input
        id={name}
        name={name}
        className="field"
        aria-invalid={problem !== undefined}
        aria-describedby={note ? `${name}-note` : undefined}
        {...input}
      />
      {note && (
        <p id={`${name}-note`} className={problem ? "mt-1.5 text-sm text-rust" : "mt-1.5 text-sm text-muted"}>
          {note}
        </p>
      )}
    </div>
  );
}
