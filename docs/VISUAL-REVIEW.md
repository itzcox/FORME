# Visual review

GATE: OPEN 36 (rounds used up)

No waivers were added. The owner's specific brand and commerce layout remain authoritative. This is not a passing gate. The checker's own final findings are retained below. Manual responsive verification after the final narrow-screen fix found all images loaded and no horizontal overflow at 320, 390, 768, 1024 and 1440 pixels.

## Direction and assets

Product site. Owner-selected Chalk & Ink palette, Instrument Serif / Geist, centered wordmark, split photo hero, editorial collection image, restrained hover/press states. No palette or type deal replaced the supplied identity. Supplied headline and story copy retained. No coined brand search or domain/trademark availability claim. No assumed business promotions, reviews or sales figures. Illustrative catalog prices and stock-free variants are explicitly labeled; purchases disabled.

Stand-in images: campaign photo-1539109136881-3be0616acf4b; editorial photo-1483985988355-763728e1935b; products photo-1598554747436-c9293d6a588f, photo-1434389677669-e08b4cac3105, photo-1594633312681-425c7b97ccd1, photo-1584917865442-de89df76afd3, photo-1596755094514-f87e34085b2c, photo-1521572163474-6864f9cf17ab, photo-1560343090-f0409e92791a, photo-1539533018447-63fcce2678e3, all via Unsplash. Replace every frame with licensed FORME photography. There are no client-supplied photographs, video or logo files. Canonical domain remains undecided.

Voice: supplied fashion editorial copy; concise functional controls; no fabricated proof. Newsletter reports actual API outcomes and remains unavailable without a database. No stand-in contact addresses are published.

## Open findings

### flush

Target: `main#main > section.hero > div.hero-photo > img "img: Contemporary fashion in natural lig"`

its last line sits 0px above the lower edge of section.hero, where the ground changes to section.section.categories

Checker suggestion: give the section its padding at the edge where the ground changes (the closing call keeps a clear gap above the footer)

### flush

Target: `main#main > section.collection-feature > img "img: An editorial study of silhouette an"`

its first line sits 0px under the top edge of section.collection-feature, where the ground changes

Checker suggestion: give the section its padding at the edge where the ground changes (the closing call keeps a clear gap above the footer)

### nav

Target: `header.header`

the nav has no bar, and its pieces sit past the content's edges (64-1370px against 64-1042px)

Checker suggestion: make the nav one bar from the content's left edge to its right edge, with every link and action inside it

### no-visual

Target: `main#main > section.brand-story "Less noise. More style."`

no picture, effect or mock in this section; a feature section needs a visual

Checker suggestion: give the section a visual: a UI fragment on a ground, real icons, or a photograph that fits

### text-only

Target: `main#main > section.newsletter "A fresh perspective, in your inbox."`

the closing section is only text: no picture, icon, mock or effect in it

Checker suggestion: give the section a visual: a photograph that fits, the real icons, or a UI fragment on a ground

### cta

Target: `main#main > section.newsletter "A fresh perspective, in your inbox."`

the last section before the footer ends with no button

Checker suggestion: add the action: a button in the hero, one on every priced item, one in the closing section

### copy-headline

Target: `main#main > section.hero > div.hero-copy > h1 "Style is in the details."`

"Style is in the details." does not name what is sold (fashion clothing, fashion, clothing, from flags)

Checker suggestion: put the category noun in the h1 (and who it is for, or where), in 2 to 8 words

### copy-fact

Target: `main#main > section.hero > div.hero-copy > h1 "Style is in the details."`

the first screen holds no number, price, date, place, platform or genre

Checker suggestion: put one hard fact from the brief on the first screen: a number, a price, a date, the place, the platforms it runs on or a game's genre; take it from the brief or remove the claim

### copy-headings

Target: `main#main > section.section:nth-of-type(3) > div.section-head > h2 "New arrivals."`

"New arrivals." names no product, part, place or section (4 headings like it; at most one brand line per page) (and 3 more like it: "The art of everyday dres", "The considered edit.", "A fresh perspective, in ")

Checker suggestion: name the thing in every heading: the product, a part, the place or a section noun

### heading-scale

Target: `main#main > section.brand-story > h2 "Less noise. More style."`

h2 headings in 4 sizes, 40px ("A fresh perspective, in ") to 80px (x2.00)

Checker suggestion: size headings by level: the h1 largest, one size per level, each level below the one above

### off-grid

Target: `div.product-grid > article.product-card:nth-of-type(1) > div.swatches > span:nth-of-type(2)`

left edge at 80px, 16px off the page margin at 64px (21 elements, like span:nth-of-type(1)); 3 more in this section off the grid too (span:nth-of-type(2) at 414px, span:nth-of-type(2) at 748px, span:nth-of-type(2) at 1082px)

Checker suggestion: move it onto the page margin, or the column edge its section uses

### text-contrast

Target: `main#main > section.collection-feature > div > p "Pieces that work together. Style that fe"`

a caption, label or muted line in #6c6c66 on #e8e6e0 reads 4.23:1 (needs 4.5:1)

Checker suggestion: body text in the ink at 7:1 or more; grey (4.5:1 or more) only for captions and labels

### section-gaps

Target: `main#main > section.section.categories / main#main > section.section:nth-of-type(3)`

203px between these sections, +119% against the median 93px

Checker suggestion: use one gap between sections (all within 25% of each other)

### photo-repeat

Target: `article.product-card:nth-of-type(1) > div.product-photo > a:nth-of-type(1) > img "photo-1598554747436-c9293d6a588f"`

the photograph photo-1598554747436-c9293d6a588f is shown 2 times on the page: a picture the visitor has already seen

Checker suggestion: show each view of the product once: the hero side, the product section three-quarter, the use scene, the parts as close-ups or the exploded view, the order rear-quarter

### photo-repeat

Target: `article.product-card:nth-of-type(1) > div.product-photo > a:nth-of-type(1) > img "photo-1596755094514-f87e34085b2c"`

the photograph photo-1596755094514-f87e34085b2c is shown 2 times on the page: a picture the visitor has already seen

Checker suggestion: show each view of the product once: the hero side, the product section three-quarter, the use scene, the parts as close-ups or the exploded view, the order rear-quarter

### photo-repeat

Target: `article.product-card:nth-of-type(3) > div.product-photo > a:nth-of-type(1) > img "photo-1560343090-f0409e92791a"`

the photograph photo-1560343090-f0409e92791a is shown 2 times on the page: a picture the visitor has already seen

Checker suggestion: show each view of the product once: the hero side, the product section three-quarter, the use scene, the parts as close-ups or the exploded view, the order rear-quarter

### section-tile

Target: `main#main > section.section.categories "Your style, your way."`

the section is 749px tall (0.83 screens at 1440x900), shorter than the screen: its tile (the screen from its top) shows 749px of it and 151px of the next section, its heading "New arrivals." on screen

Checker suggestion: set every section after the hero to one screen or two (height: calc(var(--h,1) * 100vh)) and fit its content above --padb

### empty-area

Target: `main#main > section.brand-story "Less noise. More style."`

62% of the section is empty: 62% beside content that covers under half the container, in its 238px of rows (WARN over 35%, FAIL over 50%)

Checker suggestion: fill the section: a picture or a second column beside the words, or more of its own content; the section stays one or two screens tall (T-height)

### hero-enter

Target: `main#main > section.hero`

the hero does not enter on load: no head line setting html.m-enter (motion.md, The hero's entrance)

Checker suggestion: put data-enter on the hero <section> and keep the head line from starter.html that sets html.m-enter

### moment-none

Target: `(the page)`

a product page (--type) deals no moment: every kind carries one, two on a long page (moments.md)

Checker suggestion: deal one (moments.mjs pick --page product --photo) and mount it in its own section

### hero-screen

Target: `main#main > section.hero "Style is inthe details.Modern essentials"`

the hero ends at 901px on a 900px screen, 1px below the fold: it ends at the fold, 1px either way (SR-1)

Checker suggestion: make the hero exactly one screen (height: 100svh, its content fitted inside), never taller or shorter

### section-height

Target: `main#main > section.newsletter "A fresh perspective, in your inbox.Colle"`

the section is 339px tall (0.4 screens), 561px short of one screen (900px): every section after the hero is one screen or two, 2px either way (SR-2)

Checker suggestion: set the section to one screen or two (height: calc(var(--h,1) * 100vh), --h 1 or 2) and cut or split its content to fit

### section-height

Target: `footer.footer "FORME.Wear What Moves You.ExploreWomenMe"`

the section is 414px tall (0.5 screens), 486px short of one screen (900px): every section after the hero is one screen or two, 2px either way (SR-2)

Checker suggestion: set the section to one screen or two (height: calc(var(--h,1) * 100vh), --h 1 or 2) and cut or split its content to fit

### section-air

Target: `main#main > section.newsletter "A fresh perspective, in your inbox.Colle"`

the content fills 32.5% of the section's height (110 of 339px): 55% or more (40% WARN) (SR-3)

Checker suggestion: fill the section to 55%: more content, a picture or a background layer, or merge it into the section above as its last block

### one-section

Target: `main#main > section.newsletter > div > h2 "A fresh perspective, in your inbox."`

the screen at scroll 3880px (the top of section 6) shows 339px of section 7 and the heading of section 7 whole and the content of 3 sections, over 24px each beside section 6: a screen shows one section (another may peek 8px, 24px WARN) (SR-4)

Checker suggestion: make each section exactly one screen or two, so a screen shows one section and no neighbour peeks

### one-heading

Target: `main#main > section.section:nth-of-type(3) > div.section-head > h2 "New arrivals."`

headings of two sections show whole on one screen at 17 of 84 scroll positions (20.2%; at scroll 900, 950, 2400, 2450px), here with "Your style, your way.": at most 3% on a desktop (SR-5)

Checker suggestion: make the sections one screen tall so their headings sit a screen apart and two never share one

### container-edges

Target: `main#main > section.hero "Style is inthe details.Modern essentials"`

the content of section 1 runs 0px from the left and 0px from the right (read from its outermost blocks: no .wrap): the page's container starts at 64px; the margin is 64-120px at 1440px (one container, equal margins, 2px either way) (SR-6)

Checker suggestion: use one container on every section and the nav (.wrap): one margin left and right, 64-120px on a desktop, 16-24px on a phone

### container-edges

Target: `main#main > section.collection-feature "The art ofeveryday dressing.Pieces that "`

the content of section 4 runs 0px from the left and 0px from the right (read from its outermost blocks: no .wrap): the page's container starts at 64px; the margin is 64-120px at 1440px (one container, equal margins, 2px either way) (SR-6)

Checker suggestion: use one container on every section and the nav (.wrap): one margin left and right, 64-120px on a desktop, 16-24px on a phone

### container-edges

Target: `a.skip-link "Skip to content"`

a <a> at the top of the page, outside header.nav, main, footer.closing and nav.actionbar (SR-6)

Checker suggestion: build the page as header.nav, a main of sections (each one in-flow .wrap plus background layers) and footer.closing

### container-edges

Target: `div.announcement "FORME. â€” Wear What Moves You."`

a <div> at the top of the page, outside header.nav, main, footer.closing and nav.actionbar (and 11 more like it: "SearchFORME.0New InWomen", "Design preview Â· Illustr", "FORME.Wear What Moves Yo") (SR-6)

Checker suggestion: build the page as header.nav, a main of sections (each one in-flow .wrap plus background layers) and footer.closing

### container-edges

Target: `header.header > nav.desktop-nav "New InWomenMenShoesBagsAccessoriesCollec"`

a box runs 0-1440px, outside the container lines of the nav at 64-1376px: full width is for background layers and grounds only (SR-6)

Checker suggestion: keep it inside the container lines (.wrap): full width is for background layers and grounds only

### container-edges

Target: `main#main > section.collection-feature > div > h2 "The art ofeveryday dressing."`

the h2 starts 806px right of the container's left: every h1 and h2 starts on it, 2px either way (SR-6)

Checker suggestion: start the text on the container's left, or on the one split line every split shares

### container-edges

Target: `main#main > section.newsletter > form > label.consent "I agree to receive FORME. emails. Unsubs"`

1 text block starts on a left line at x 816, 752px from the container's left: text starts on the container's left, or on one split line (x 621, 732, 843) (and 2 more like it: x 128, "Style is inthe details.") (SR-6)

Checker suggestion: start the text on the container's left, or on the one split line every split shares

### container-edges

Target: `main#main > section.hero > div.hero-photo "FORME."`

a box over half the container wide runs 662-1440px, not on the container's lines at 0-1440px (SR-6)

Checker suggestion: run the picture or box from the container's left line to its right line, or put it in a row or a split

### off-grid

Target: `main#main > section.newsletter > form > label.consent "I agree to receive FORME. emails. Unsubs"`

left edge at 41px, 21px off the page margin at 20px (48 elements, like form)

Checker suggestion: move it onto the page margin, or the column edge its section uses

### container

Target: `page`

no .wrap

Checker suggestion: put the content in one .wrap

## Remaining warnings

- copy-actions: 2 labels for one target /collections: "Explore the collection", "Explore the edit" (main#main > section.hero > div.hero-copy > a.button "Explore the collection")
- copy-actions: the main action "Explore the collection" does not read word for word the same in the closing section ((the page))
- section-gaps: uneven space at the edge of a band: 139px outside its edge, 70px inside it (the space on either side of a change of ground reads as one gap only when the two match) (main#main > section.newsletter / footer.footer)
- photo-set: 13 photographs in more than one look: lightness from 0.52 to 0.88; saturation from 0.10 to 0.47; the odd one out is photo-1584917865442-de89df76afd3 (div.category-grid > a.category:nth-of-type(4) > div.category-image > img "photo-1584917865442-de89df76afd3")
- photo-credit: 11 library sources (unsplash): the page credits unsplash, photo-1539109136881-3be0616acf4b, photo-1598554747436-c9293d6a588f, photo-1596755094514-f87e34085b2c, photo-1560343090-f0409e92791a, ...; confirm each shows the client's own product, place or people (main#main > section.hero > div.hero-photo > img)
- nav-family: the nav's links come in 2 sizes (14, 12px) (header.header)
- grounds: 4 flat grounds across the page (#f8f7f4 section x5, #e8e6e0 section, #424a3d section, #1c1d1b footer): three at most (the base, a surface, an inverse) (main#main > section.collection-feature "The art of everyday dressing. Pieces tha")
- one-screen: 5 sections are shorter than the screen, so the next one's heading or picture shows with them: "Your style, your way." is 749px of the 900px under the nav, and "New arrivals." shows below it ("New arrivals.", "The art of everyday ", "The considered edit.") (main#main > section.section.categories "Your style, your way.")
- product-shown: the hero's product is drawn 778 x 700px, 61% of the 1267px content width at 1440px (its img is 778px wide): a product page shows the product at 80% of the content width or more (under 60% FAILs) (main#main > section.hero > div.hero-photo > img "img: Contemporary fashion in natural lig")
- share-meta: the head lacks og:title, og:description, og:image, twitter:card, an icon, theme-color: a shared link shows no picture or title of its own (head)
- section-air: the content fills 43.1% of the section's height (186 of 430px): 55% or more (40% WARN) (SR-3) (main#main > section.brand-story "Less noise.More style.A considered selec")
- section-air: 89px of air between the content of these two sections: 128-480px (64-600px WARN) (every gap out of the band at 1440px, top to bottom: 116px after "New arrivals.Shop ne", 89px after "The art ofeveryday d") (SR-3) (main#main > section.collection-feature / main#main > section.section:nth-of-type(5))
- section-air: 116px of air between the content of these two sections: 128-480px (64-600px WARN) (SR-3) (main#main > section.section:nth-of-type(3) / main#main > section.collection-feature)
- nav: the nav is lopsided: its first item starts 8px inside the content's edge (20px), while its last ends on the other edge (header.header > div.masthead > div.header-left > button.icon-button.mobile-menu)
- tap-size: a 113x34px tap target: under the 44px a phone needs (header.header > div.masthead > a.wordmark "FORME.")
- tap-size: a 169x19px tap target (and 1 more like it on this screen): under the 44px a phone needs (div.product-grid > article.product-card:nth-of-type(1) > div.product-meta > a "The relaxed cotton shirt")
- busy-ground: text over a detailed part of a picture (its ground changes by 2.9 L* from one pixel to the next under the words) (main#main > section.hero > div.hero-photo > span.photo-mark "FORME.")
- section-gaps: uneven space at the edge of a band: 42px outside its edge, 96px inside it (the space on either side of a change of ground reads as one gap only when the two match) (main#main > section.brand-story / main#main > section.newsletter)

## Verification limits

Full perf.mjs run and a complete accessibility audit were not completed. Checkout, authentication, real inventory concurrency and admin database mutations were not exercised against external services. Browser QA uses Microsoft Edge/Chromium, including phone emulation; real Safari and physical-device checks remain open.