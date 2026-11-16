# Expanded ASOS reference catalog

The owner requested 22 items per subcategory, using the catalog categories in the master brief. The prior twelve-piece edit is preserved within the expanded category counts, including its product names and routes.

| Main section | Subcategories | Pieces per subcategory | Total |
| --- | ---: | ---: | ---: |
| Women | 13 | 22 | 286 |
| Men | 11 | 22 | 242 |
| Footwear | 8 | 22 | 176 |
| Bags | 7 | 22 | 154 |
| Accessories | 9 | 22 | 198 |
| Total | 48 | 22 | 1,056 |

Every item has a distinct ASOS source product ID and photograph, a new FORME display name, and retained original brand, original descriptive name, source URL and capture date. All records are non-purchasable references used only when a production database is not configured. The brand FORME. and the approved visual identity are unchanged.

## Source and currency details

The records were read from publicly rendered ASOS category pages on November 15, 2026, Pacific time. Dollar-denominated source listings were retained as USD reference amounts. Six additional watch references came from cached, publicly available ASOS UK product pages; those retain their GBP amounts and a note that they were unavailable in the original browser region. Watches do not include similarly named Watch beanies or gloves. Prices are snapshots, not offers or currency conversions.

Matching Sets includes coordinating garments sold as separates. They are named co-ord pieces and preserve the actual source description, rather than claiming that the displayed price includes a complete outfit. Sizes are illustrative controls; actual SKU inventory and size availability were not imported.

## Rebuild and verification

`src/data/asos-source.json` is the original source snapshot. Run `pnpm catalog:build` to validate exactly 48 groups of 22 and produce the normalized product and category files. The script rejects duplicate source IDs, duplicate product routes, missing prices and unexpected source hosts. Unit tests check the count matrix, source uniqueness, preview safety, watch types and currency handling. Browser tests visit every category and decode its images, plus test mobile browsing, category navigation and shopping.

Images link to the original ASOS media CDN and may become unavailable. Image licensing, commercial reuse and reseller permissions remain unverified. None of this catalog is verified FORME inventory.
