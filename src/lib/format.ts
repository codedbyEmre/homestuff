const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export const formatPrice = (value: number) => usd.format(value);

/** 2100 becomes "2.1k", 980 stays "980". */
export const formatCount = (value: number) =>
  value < 1000 ? String(value) : `${(value / 1000).toFixed(1).replace(/\.0$/, "")}k`;

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;

export const cx = (...parts: (string | false | null | undefined)[]) =>
  parts.filter(Boolean).join(" ");
