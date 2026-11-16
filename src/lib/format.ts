export function money(cents: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: cents % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}
export function bagTotals(
  items: { product: { price: number; currency?: string }; quantity: number }[],
) {
  const totals = new Map<string, number>();
  for (const item of items) {
    const currency = item.product.currency || "USD";
    totals.set(
      currency,
      (totals.get(currency) || 0) + item.product.price * item.quantity,
    );
  }
  return items.length
    ? [...totals].map(([currency, total]) => ({ currency, total }))
    : [{ currency: "USD", total: 0 }];
}
