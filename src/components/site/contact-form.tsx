"use client";

import { useState, type FormEvent } from "react";
import { api, messageOf } from "@/lib/api";
import { isEmail, textOf } from "@/lib/checkout";

type Problems = { name?: string; email?: string; message?: string };

/** The API accepts the same list (api/HomeStuff.Api/Contact/ContactEndpoints.cs). */
const topics = ["An order", "A return", "A product question", "Something else"];

export function ContactForm() {
  const [problems, setProblems] = useState<Problems>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const text = (name: string) => textOf(form, name);
    const found: Problems = {};
    if (!text("name")) found.name = "Enter your name.";
    if (!isEmail(text("email"))) found.email = "Enter an email address like name@example.com.";
    if (text("message").length < 10) found.message = "Tell us a little more, at least 10 characters.";
    setProblems(found);
    const [first] = Object.keys(found);
    setFailure(null);
    if (first) {
      element.querySelector<HTMLElement>(`#contact-${first}`)?.focus();
      return;
    }
    setBusy(true);
    try {
      await api("/messages", {
        method: "POST",
        body: { name: text("name"), email: text("email"), topic: text("topic"), message: text("message") },
      });
      setSentTo(text("email"));
    } catch (error) {
      setFailure(messageOf(error));
    }
    setBusy(false);
  }

  if (sentTo) {
    return (
      <div role="status">
        <h2 className="text-2xl font-bold">Message sent</h2>
        <p className="mt-2 max-w-[52ch] text-muted">
          We reply to {sentTo} within one business day.
        </p>
        <button type="button" className="btn btn-line mt-5" onClick={() => setSentTo(null)}>
          Write Another
        </button>
      </div>
    );
  }

  const wiring = (name: keyof Problems) => ({
    id: `contact-${name}`,
    name,
    "aria-invalid": problems[name] !== undefined,
    "aria-describedby": problems[name] ? `contact-${name}-problem` : undefined,
  });
  const problem = (name: keyof Problems) =>
    problems[name] && (
      <p id={`contact-${name}-problem`} className="mt-1.5 text-sm text-rust">
        {problems[name]}
      </p>
    );
  const label = "mb-1.5 block text-sm font-medium";

  return (
    <form noValidate onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor="contact-name" className={label}>
          Name
        </label>
        <input {...wiring("name")} autoComplete="name" maxLength={100} className="field" />
        {problem("name")}
      </div>
      <div>
        <label htmlFor="contact-email" className={label}>
          Email
        </label>
        <input {...wiring("email")} type="email" autoComplete="email" className="field" />
        {problem("email")}
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="contact-topic" className={label}>
          What is it about?
        </label>
        <select id="contact-topic" name="topic" className="field select-arrow">
          {topics.map((topic) => (
            <option key={topic}>{topic}</option>
          ))}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="contact-message" className={label}>
          Message
        </label>
        <textarea {...wiring("message")} rows={6} maxLength={4000} className="field" />
        {problem("message")}
      </div>
      {failure && (
        <p role="alert" className="text-sm text-rust sm:col-span-2">
          {failure}
        </p>
      )}
      <button type="submit" className="btn btn-solid min-h-12 justify-self-start px-8" disabled={busy}>
        Send Message
      </button>
    </form>
  );
}
