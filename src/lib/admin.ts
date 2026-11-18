import { z } from "zod";
export const productInput = z.object({
  name: z.string().min(2).max(150),
  slug: z
    .string()
    .min(2)
    .max(150)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().min(10).max(5000),
  category: z.string().min(1).max(80),
  department: z.enum(["Women", "Men", "Accessories"]),
  material: z.string().min(1).max(200),
  taxCode: z.string().regex(/^txcd_\d{8}$/).nullable().optional(),
  price: z.number().int().min(1).max(10000000),
  images: z
    .array(
      z.url().refine((s) => s.startsWith("https://"), "Use HTTPS image links"),
    )
    .min(1)
    .max(12),
  published: z.boolean(),
});
export const variantInput = z.object({
  productId: z.string().min(1),
  sku: z.string().min(1).max(100),
  size: z.string().min(1).max(20),
  color: z.string().min(1).max(40),
  stock: z.number().int().min(0).max(1000000),
});
