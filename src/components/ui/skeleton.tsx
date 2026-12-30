const bar = "rounded-full bg-stone";

export function ProductSkeleton() {
  return (
    <div className="shell pt-4" role="status" aria-label="Loading product">
      <div className={`h-5 w-64 max-w-full ${bar}`} />
      <div className="mt-5 grid gap-8 lg:grid-cols-[1.25fr_1fr] lg:gap-14">
        <div className="aspect-square rounded-panel bg-stone sm:aspect-6/5" />
        <div className="grid content-start gap-4">
          <div className={`h-11 w-4/5 ${bar}`} />
          <div className={`h-5 w-40 ${bar}`} />
          <div className={`h-5 w-full ${bar}`} />
          <div className={`h-5 w-3/4 ${bar}`} />
          <div className={`mt-4 h-9 w-32 ${bar}`} />
          <div className={`mt-10 h-13 w-full ${bar}`} />
        </div>
      </div>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="shell pt-4" role="status" aria-label="Loading page">
      <div className={`mt-9 h-12 w-96 max-w-full ${bar}`} />
      <div className={`mt-5 h-5 w-[34rem] max-w-full ${bar}`} />
      <div className="mt-9 h-[28rem] rounded-panel bg-stone" />
    </div>
  );
}
