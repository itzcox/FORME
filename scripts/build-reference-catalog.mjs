import { readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const sections = {
  women: {
    label: "Women",
    department: "Women",
    categories: {
      "t-shirts": ["T-Shirts", "tee"],
      shirts: ["Shirts", "shirt"],
      tops: ["Tops", "top"],
      hoodies: ["Hoodies", "hoodie"],
      knitwear: ["Knitwear", "knit"],
      jackets: ["Jackets", "jacket"],
      coats: ["Coats", "coat"],
      jeans: ["Jeans", "jeans"],
      trousers: ["Trousers", "trouser"],
      shorts: ["Shorts", "shorts"],
      skirts: ["Skirts", "skirt"],
      dresses: ["Dresses", "dress"],
      "matching-sets": ["Matching Sets", "co-ord piece"],
    },
  },
  men: {
    label: "Men",
    department: "Men",
    categories: {
      "t-shirts": ["T-Shirts", "tee"],
      shirts: ["Shirts", "shirt"],
      hoodies: ["Hoodies", "hoodie"],
      sweatshirts: ["Sweatshirts", "sweatshirt"],
      knitwear: ["Knitwear", "knit"],
      jackets: ["Jackets", "jacket"],
      coats: ["Coats", "coat"],
      jeans: ["Jeans", "jeans"],
      trousers: ["Trousers", "trouser"],
      shorts: ["Shorts", "shorts"],
      "matching-sets": ["Matching Sets", "co-ord piece"],
    },
  },
  shoes: {
    label: "Footwear",
    department: "Unisex",
    categories: {
      sneakers: ["Sneakers", "sneaker"],
      boots: ["Boots", "boot"],
      loafers: ["Loafers", "loafer"],
      heels: ["Heels", "heel"],
      sandals: ["Sandals", "sandal"],
      flats: ["Flats", "flat"],
      "formal-shoes": ["Formal Shoes", "formal shoe"],
      "casual-shoes": ["Casual Shoes", "casual shoe"],
    },
  },
  bags: {
    label: "Bags",
    department: "Accessories",
    categories: {
      handbags: ["Handbags", "handbag"],
      "tote-bags": ["Tote Bags", "tote"],
      "crossbody-bags": ["Crossbody Bags", "crossbody"],
      "shoulder-bags": ["Shoulder Bags", "shoulder bag"],
      backpacks: ["Backpacks", "backpack"],
      clutches: ["Clutches", "clutch"],
      "travel-bags": ["Travel Bags", "travel bag"],
    },
  },
  accessories: {
    label: "Accessories",
    department: "Accessories",
    categories: {
      sunglasses: ["Sunglasses", "sunglasses"],
      jewelry: ["Jewelry", "jewelry piece"],
      watches: ["Watches", "watch"],
      belts: ["Belts", "belt"],
      hats: ["Hats", "hat"],
      scarves: ["Scarves", "scarf"],
      wallets: ["Wallets", "wallet"],
      socks: ["Socks", "socks"],
      "hair-accessories": ["Hair Accessories", "hair accessory"],
    },
  },
};
const names = [
  "Arc",
  "Line",
  "Fold",
  "Frame",
  "Contour",
  "Drape",
  "Studio",
  "Everyday",
  "Form",
  "Edge",
  "Drift",
  "Curve",
  "Poise",
  "Mode",
  "Edit",
  "Shape",
  "Trace",
  "Flow",
  "Thread",
  "Panel",
  "Volume",
  "Outline",
];
const mensNames = [
  "Axis",
  "Field",
  "Range",
  "Block",
  "Base",
  "Transit",
  "Stride",
  "North",
  "Locale",
  "Shift",
  "Workday",
  "Urban",
  "Daybreak",
  "Union",
  "Parallel",
  "Core",
  "Quarter",
  "Element",
  "Station",
  "Metric",
  "Standard",
  "Ground",
];
const snapshot = JSON.parse(
  await readFile(
    new URL("../src/data/asos-source.json", import.meta.url),
    "utf8",
  ),
);
assert.equal(snapshot.length, 48);
const byKey = new Map(snapshot.map((group) => [group.key, group]));
assert.equal(byKey.size, 48);
const products = [],
  taxonomy = [],
  ids = new Set(),
  slugs = new Set();
const titleCase = (s) =>
  s.replaceAll("-", " ").replace(/\b\w/g, (l) => l.toUpperCase());
for (const [section, config] of Object.entries(sections)) {
  const categoryEntries = [];
  for (const [categorySlug, [category, noun]] of Object.entries(
    config.categories,
  )) {
    const key = `${section}/${categorySlug}`,
      group = byKey.get(key);
    assert(group, `Missing ${key}`);
    assert.equal(group.records.length, 22, key);
    group.records.forEach((row, index) => {
      const sourceURL = new URL(row.url),
        image = new URL(row.image);
      assert.equal(sourceURL.hostname, "www.asos.com");
      assert.equal(image.hostname, "images.asos-media.com");
      const id = image.pathname.match(/\/(\d+)-\d/)?.[1];
      assert(id, `No product identifier: ${row.image}`);
      assert(!ids.has(id), `Duplicate source item: ${id}`);
      ids.add(id);
      const amounts = [...row.text.matchAll(/[$£]([\d,.]+)/g)];
      assert(amounts.length, `No price: ${id}`);
      const price = Math.round(
        Number(amounts.at(-1)[1].replaceAll(",", "")) * 100,
      );
      assert(Number.isSafeInteger(price) && price > 0);
      const currency = row.currency || "USD",
        name = row.displayName || `The ${(section === "men" ? mensNames : names)[index]} ${noun}`;
      const slug = row.displaySlug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      assert(!slugs.has(slug), `Duplicate name: ${name}`);
      slugs.add(slug);
      const brandSlug = sourceURL.pathname.split("/")[1];
      const brand =
        brandSlug === "asos-design"
          ? "ASOS DESIGN"
          : brandSlug === "asos-luxe"
            ? "ASOS LUXE"
            : brandSlug === "other-stories"
              ? "& Other Stories"
              : titleCase(brandSlug);
      let color = row.originalName
        .match(/\bin ([a-z][a-z &/-]{1,45})$/i)?.[1]
        ?.replace(/\s+co-ord.*$/i, "")
        .trim();
      if (!color) color = "As shown";
      color = color[0].toUpperCase() + color.slice(1);
      const descriptor = row.originalName
        .toLowerCase()
        .startsWith(brand.toLowerCase())
        ? row.originalName.slice(brand.length).trim()
        : row.originalName;
      products.push({
        id: `asos-reference-${id}`,
        slug,
        name,
        section,
        categorySlug,
        category,
        department: config.department,
        price,
        currency,
        colors: [color],
        sizes:
          section === "bags" || section === "accessories"
            ? ["One size"]
            : section === "shoes"
              ? ["6", "7", "8", "9", "10", "11"]
              : ["XS", "S", "M", "L", "XL"],
        material: "Composition not verified",
        images: [row.image],
        description:
          descriptor[0].toUpperCase() +
          descriptor.slice(1).replace(/\.$/, "") +
          ".",
        preview: true,
        source: {
          retailer: "ASOS",
          brand,
          originalName: row.originalName,
          url: row.url,
          checkedAt: "2026-11-15",
          currency,
          ...(row.availability ? { availability: row.availability } : {}),
        },
      });
    });
    categoryEntries.push({
      slug: categorySlug,
      label: category,
      href: `/${section}/${categorySlug}`,
      count: 22,
      sourceURL: group.url,
    });
  }
  taxonomy.push({
    slug: section,
    label: config.label,
    categories: categoryEntries,
  });
}
assert.equal(products.length, 1056);
assert.equal(ids.size, 1056);
await writeFile(
  new URL("../src/data/asos-products.json", import.meta.url),
  JSON.stringify(products, null, 2) + "\n",
);
await writeFile(
  new URL("../src/data/catalog-taxonomy.json", import.meta.url),
  JSON.stringify(taxonomy, null, 2) + "\n",
);
console.log(
  `Generated ${products.length} unique products in ${taxonomy.reduce((n, s) => n + s.categories.length, 0)} categories. Purchases remain disabled.`,
);
