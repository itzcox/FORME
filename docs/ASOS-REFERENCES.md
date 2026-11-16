# ASOS womenswear reference update

The owner requested clothing from https://www.asos.com/women/ with new product names, and confirmed that FORME.'s brand name stays unchanged.

Twelve ASOS DESIGN reference garments were read from the rendered new-in clothing listing on November 15, 2026 (Pacific time). The site's browser locale showed dollar prices; those displayed amounts were retained as preview reference amounts without conversion. No FORME selling prices, actual stock, size availability, fabric composition, delivery promises or resale relationship are inferred.

Each record in `src/lib/asos-preview.ts` retains its source URL, original descriptive name, brand and capture date. Detail pages show the source and link to the original garment. The imported items are used only when no production database is configured, and every imported record has `preview: true`.

## New names and original product IDs

| New display name | Source product ID |
| --- | --- |
| The midnight column dress | 209702624 |
| The waterfall mini dress | 209897405 |
| The olive long-sleeve dress | 210853832 |
| The asymmetric rib dress | 210796775 |
| The khaki smock dress | 210847419 |
| The wine batwing dress | 211747062 |
| The fringe-scarf maxi dress | 211780923 |
| The silver sequin dress | 211780992 |
| The ochre satin mini | 211192832 |
| The berry velvet shorts | 211188220 |
| The raglan everyday sweat | 210893071 |
| The colorline crewneck knit | 211187271 |

The existing men's, footwear and bag preview pieces remain. Homepage category tiles now select the matching department/category instead of relying on array positions. Old browser-saved wishlist entries may point to replaced preview items; the shopping bag is preserved.

Images remain linked to ASOS's original media CDN, so availability can change. This update grants no image license or reseller authorization; establish those before using the material in a commercial launch. The import is a selected 12-piece reference edit, not ASOS's entire catalog.
