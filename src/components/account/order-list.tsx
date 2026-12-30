import { ChevronDown } from "lucide-react";
import { formatOrderDate, OrderDetails } from "@/components/checkout/order-card";
import type { OrderStatus, OrderView } from "@/lib/api-types";
import { cx, formatPrice, plural } from "@/lib/format";

const statusNames: Record<OrderStatus, string> = {
  beingPacked: "Being packed",
  onItsWay: "On its way",
  delivered: "Delivered",
  cancelled: "Cancelled",
  awaitingPayment: "Waiting for payment",
  paymentReview: "Payment being checked",
};

/** Guests see their orders without a status, because this browser only knows what it was at checkout. */
export function OrderList({ orders, showStatus }: { orders: OrderView[]; showStatus: boolean }) {
  return (
    <ul className="mt-5 grid gap-3">
      {orders.map((order, index) => (
        <li key={order.number}>
          <details open={index === 0} className="group rounded-card bg-card">
            <summary className="flex list-none items-center gap-4 rounded-card p-4 sm:px-6 [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{order.number}</span>
                <span className="block text-sm text-muted">
                  {formatOrderDate(order.date)}, {plural(order.items.reduce((sum, { qty }) => sum + qty, 0), "item")}
                </span>
              </span>
              {showStatus && (
                <span
                  className={cx(
                    "rounded-full px-3 py-1 text-sm font-semibold max-sm:hidden",
                    order.status === "delivered" || order.status === "cancelled" ? "bg-stone" : "bg-leaf",
                  )}
                >
                  {statusNames[order.status]}
                </span>
              )}
              <span className="font-semibold tabular-nums">{formatPrice(order.totals.total)}</span>
              <ChevronDown className="size-5 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="px-4 pb-5 sm:px-6 [&_.bg-card]:bg-panel">
              {showStatus && (
                <p className="mb-4 text-sm font-semibold text-forest sm:hidden">{statusNames[order.status]}</p>
              )}
              <OrderDetails order={order} />
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}
