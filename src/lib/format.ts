const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export const formatPrice = (value: number) => usd.format(value);

/** For price tags: $27 instead of $27.00. Sums in the cart keep their cents, so that they line up. */
export const formatTag = (value: number) => usd.format(value).replace(".00", "");

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;

export const cx = (...parts: (string | false | null | undefined)[]) =>
  parts.filter(Boolean).join(" ");
