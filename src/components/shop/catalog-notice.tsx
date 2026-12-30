"use client";

import { reloadCatalog, type CatalogStatus } from "@/lib/catalog-client";

/** Stands where products belong while their list is on its way, or when it did not arrive. */
export function CatalogNotice({ status }: { status: CatalogStatus }) {
  if (status !== "failed") {
    return (
      <p role="status" className="py-14 text-center text-muted">
        Loading products
      </p>
    );
  }
  return (
    <div className="py-14 text-center">
      <p role="alert" className="mx-auto max-w-[36ch] text-muted">
        The products could not be loaded. Check your connection and try again.
      </p>
      <button type="button" className="btn btn-line mt-5" onClick={() => void reloadCatalog()}>
        Try Again
      </button>
    </div>
  );
}
