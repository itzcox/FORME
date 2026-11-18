import type { BagItem } from "@/components/store";

export function readBag(value: unknown): BagItem[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is BagItem => {
    if (!item || typeof item !== "object") return false;
    const p = item.product;
    return (
      p &&
      typeof p === "object" &&
      [
        "id",
        "slug",
        "name",
        "category",
        "department",
        "material",
        "description",
      ].every((key) => typeof p[key] === "string" && p[key].length > 0) &&
      ["images", "colors", "sizes"].every(
        (key) =>
          Array.isArray(p[key]) &&
          p[key].length > 0 &&
          p[key].every((s: unknown) => typeof s === "string" && s.length > 0),
      ) &&
      p.images.every((s: string) => s.startsWith("https://") || /^\/media\/user-bags\/bag-\d{2}\.jpg$/.test(s)) &&
      Number.isSafeInteger(p.price) &&
      p.price > 0 &&
      (p.currency === undefined || ["USD", "GBP"].includes(p.currency)) &&
      (p.preview === undefined || typeof p.preview === "boolean") &&
      typeof item.size === "string" &&
      p.sizes.includes(item.size) &&
      typeof item.color === "string" &&
      p.colors.includes(item.color) &&
      Number.isInteger(item.quantity) &&
      item.quantity > 0 &&
      item.quantity <= 10
    );
  });
}
