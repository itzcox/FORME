import data from "../data/catalog-taxonomy.json";
export const catalogSections = data;
export function sectionFor(product: {
  section?: string;
  department: string;
  category: string;
}) {
  if (product.section) return product.section;
  if (product.category === "Shoes") return "shoes";
  if (product.category === "Bags") return "bags";
  for (const slug of ["shoes", "bags"]) {
    if (
      catalogSections
        .find((section) => section.slug === slug)
        ?.categories.some(
          (category) =>
            category.label.toLowerCase() === product.category.toLowerCase(),
        )
    )
      return slug;
  }
  return product.department.toLowerCase();
}
export const sectionLabels: Record<string, string> = {
  women: "Women",
  men: "Men",
  shoes: "Footwear",
  bags: "Bags",
  accessories: "Accessories",
};
