"use client";

import { useState, type FormEvent } from "react";
import { Field } from "@/components/ui/field";
import { register, signIn } from "@/lib/account";
import { messageOf } from "@/lib/api";
import { isEmail, textOf, type Problems } from "@/lib/checkout";

const MIN_PASSWORD = 8;

export function EmailForm({ isNew }: { isNew: boolean }) {
  const [problems, setProblems] = useState<Problems>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const input = {
      firstName: textOf(form, "firstName"),
      lastName: textOf(form, "lastName"),
      email: textOf(form, "email"),
      // Spaces around a password may be meant.
      password: String(form.get("password")),
    };
    const found: Problems = {};
    if (isNew && !input.firstName) found.firstName = "Enter your first name.";
    if (isNew && !input.lastName) found.lastName = "Enter your last name.";
    if (!isEmail(input.email)) found.email = "Enter an email address like name@example.com.";
    if (!input.password) found.password = "Enter your password.";
    else if (isNew && input.password.length < MIN_PASSWORD) {
      found.password = `Use at least ${MIN_PASSWORD} characters.`;
    }
    setProblems(found);
    setFailure(null);
    const [first] = Object.keys(found);
    if (first) {
      element.querySelector<HTMLInputElement>(`#${first}`)?.focus();
      return;
    }

    setBusy(true);
    try {
      await (isNew ? register(input) : signIn({ email: input.email, password: input.password }));
      // The page sends customers on to their account.
    } catch (error) {
      setFailure(messageOf(error));
      setBusy(false);
    }
  }

  return (
    <form noValidate onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      {isNew && (
        <>
          <Field name="firstName" label="First name" autoComplete="given-name" autoFocus problem={problems.firstName} />
          <Field name="lastName" label="Last name" autoComplete="family-name" problem={problems.lastName} />
        </>
      )}
      <Field
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="name@example.com"
        autoFocus={!isNew}
        problem={problems.email}
        className="sm:col-span-2"
      />
      <Field
        name="password"
        label="Password"
        type="password"
        autoComplete={isNew ? "new-password" : "current-password"}
        maxLength={128}
        hint={isNew ? `At least ${MIN_PASSWORD} characters.` : undefined}
        problem={problems.password}
        className="sm:col-span-2"
      />
      {failure && (
        <p role="alert" className="text-sm text-rust sm:col-span-2">
          {failure}
        </p>
      )}
      <button type="submit" className="btn btn-solid mt-1 min-h-12 text-base sm:col-span-2" disabled={busy}>
        {isNew ? "Create account" : "Sign in"}
      </button>
    </form>
  );
}
