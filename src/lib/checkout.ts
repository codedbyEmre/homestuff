import { isObject } from "@/lib/create-store";

/** The API accepts the same list (DeliveryAddress in api/HomeStuff.Api/Checkout/OrderEndpoints.cs). */
export const countries = [
  "United States",
  "Canada",
  "United Kingdom",
  "Germany",
  "France",
  "Netherlands",
  "Türkiye",
];

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

/** Text of a form field, without spaces around it. */
export const textOf = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

/** "+90 (535) 000-00-00" becomes "+905350000000". */
export const toPhone = (value: string) => value.replace(/[\s().-]/g, "").replace(/^00/, "+");

/* What was typed at checkout, kept in this tab while the customer is on iyzico's page. */

const DRAFT = "homestuff:checkout";

export type Draft = Partial<Record<string, string>>;

export function readDraft(): Draft {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(DRAFT) ?? "null");
    if (!isObject(saved)) return {};
    return Object.fromEntries(Object.entries(saved).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
  } catch {
    // Also on the server, where there is no storage.
    return {};
  }
}

export function saveDraft(form: FormData) {
  try {
    sessionStorage.setItem(DRAFT, JSON.stringify(Object.fromEntries(form)));
  } catch {
    // Storage is blocked. The form is then empty after coming back.
  }
}

export function dropDraft() {
  try {
    sessionStorage.removeItem(DRAFT);
  } catch {
    // Nothing was saved either.
  }
}

export type Problems = Record<string, string>;

/** Checks the form in the order the fields appear, so focus can go to the first problem. */
export function findProblems(form: FormData): Problems {
  const problems: Problems = {};
  if (!isEmail(textOf(form, "email"))) problems.email = "Enter an email address like name@example.com.";
  if (!textOf(form, "firstName")) problems.firstName = "Enter your first name.";
  if (!textOf(form, "lastName")) problems.lastName = "Enter your last name.";
  if (!textOf(form, "address")) problems.address = "Enter your street and house number.";
  if (!textOf(form, "city")) problems.city = "Enter your city.";
  if (!textOf(form, "postcode")) problems.postcode = "Enter your ZIP or postal code.";
  if (textOf(form, "payment") === "card" && !/^\+[1-9]\d{7,14}$/.test(toPhone(textOf(form, "phone")))) {
    problems.phone = "Enter your phone number with the country code, like +90 535 000 00 00.";
  }
  return problems;
}

/** A random id. crypto.randomUUID is missing on plain http addresses, such as a phone on the local network. */
export function newRequestId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}
