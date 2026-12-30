import type { OrderView } from "@/lib/api-types";
import { formatPrice } from "@/lib/format";
import { shippingMethods } from "@/lib/pricing";
import { TotalRows } from "./order-summary";

export const formatOrderDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

export function OrderDetails({ order }: { order: OrderView }) {
  const method = shippingMethods.find(({ id }) => id === order.shipping);
  return (
    <div className="grid gap-8 md:grid-cols-[1fr_18rem]">
      <div>
        <h3 className="font-bold">Items</h3>
        <ul className="mt-3 divide-y divide-line">
          {order.items.map((item) => (
            <li key={`${item.slug}-${item.option}`} className="flex justify-between gap-4 py-2.5">
              <span>
                {item.name}
                <span className="block text-sm text-muted">
                  Qty {item.qty}
                  {item.option && `, ${item.option}`}
                </span>
              </span>
              <span className="tabular-nums">{formatPrice(item.price * item.qty)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <dt className="font-bold">Delivery</dt>
            <dd className="mt-1 text-muted">
              {order.firstName} {order.lastName}
              <span className="block">{order.address.street}</span>
              <span className="block">
                {order.address.city} {order.address.postcode}
              </span>
              <span className="block">{order.address.country}</span>
            </dd>
          </div>
          <div>
            <dt className="font-bold">Shipping and payment</dt>
            <dd className="mt-1 text-muted">
              {method && `${method.name}, ${method.time.toLowerCase()}`}
              <span className="block">{order.payment === "card" ? "Card payment" : "Pay on delivery"}</span>
            </dd>
          </div>
        </dl>
      </div>
      <div className="h-fit rounded-card bg-card p-5">
        <TotalRows totals={order.totals} />
      </div>
    </div>
  );
}
