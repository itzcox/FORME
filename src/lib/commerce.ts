import { z } from "zod";
export const cartSchema = z
  .object({
    items: z
      .array(
        z.object({
          productId: z.string().min(1).max(100),
          size: z.string().min(1).max(20),
          color: z.string().min(1).max(40),
          quantity: z.number().int().min(1).max(10),
        }),
      )
      .min(1)
      .max(30),
  })
  .strict();
export function consolidate(items: z.infer<typeof cartSchema>["items"]) {
  const grouped = new Map<string, (typeof items)[number]>();
  for (const item of items) {
    const key = JSON.stringify([item.productId, item.size, item.color]);
    const current = grouped.get(key);
    if (current) {
      current.quantity += item.quantity;
      if (current.quantity > 10) throw new Error("Limit of 10 per variant");
    } else grouped.set(key, { ...item });
  }
  return [...grouped.values()];
}
export const transitions: Record<string, string[]> = {
  UNFULFILLED: ["PROCESSING"],
  PROCESSING: ["PACKED"],
  PACKED: ["SHIPPED"],
  SHIPPED: ["OUT_FOR_DELIVERY"],
  OUT_FOR_DELIVERY: ["DELIVERED"],
  DELIVERED: [],
};
export function canTransition(from: string, to: string) {
  return transitions[from]?.includes(to) ?? false;
}
export function requiresEvidence(status: string) {
  return ["SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"].includes(status);
}
