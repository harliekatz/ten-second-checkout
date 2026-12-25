# SimplyCodes — The Ten-Second Checkout Moment

An interactive prototype for one moment: someone is at a store's checkout, sees the promo code box, and leaves to look for a code. They want to know how much it saves, whether it applies to their order, why they should trust it and how to use it, and they have about ten seconds.

**Live prototype:** https://simplycodes-harliekatz.netlify.app

This is an independent design prototype. It isn't an official SimplyCodes product, and it hasn't been deployed to SimplyCodes' production site.

## Key decisions

- **The deciding details come first.** Each code leads with what it takes off, what it works on and when someone last confirmed it. Only two things are set in yellow, a minimum order and who can use the code, because those most often rule someone out. The rest is under "See details".
- **One press to redeem.** "Show code" uncovers the code. The next press copies it and opens the store's cart in a new tab. If the browser refuses to copy, nothing opens, and the code is selected with a link to the cart beside it.
- **One meaning of "Verified".** A shopper or community member confirmed that it worked on that day. A code someone tried without saying how it went says "Last used" instead, and is listed below the verified ones.
- **A cart is optional.** The page works without one. Filters hide what can't apply to an order. Uploading a cart goes further: it orders the codes for that cart and estimates the savings.
- **Sometimes the best code is none.** VistaPrint applies codes to the full price and drops any sale discount, so a working code can raise the total. The page says to keep the sale price.
- **No codes is an answer too.** Apple's page says it has none, then shows other ways to save.
- **Shoppers can correct the page.** After copying a code, someone can say whether it worked and suggest a label it was missing. A person would review suggestions before anything changes.

## What's in it

| Page                                                                 | Address                                             |
| -------------------------------------------------------------------- | --------------------------------------------------- |
| Homepage: search, cart upload, stores by category, featured codes    | `/`                                                 |
| How codes are verified, what each label means, and how money is made | `/about`                                            |
| Store list, filtered by category                                     | `/stores`, `/stores?kind=Beauty`                    |
| Store pages                                                          | `/store/vistaprint.com` and the others listed below |
| A store whose codes aren't in the prototype                          | `/store/temu.com`, or any other in the list         |
| A cart whose store couldn't be read from its picture                 | `/cart`                                             |

Some states are hard to reach by hand. These addresses open them:

| Address                             | Shows                                                         |
| ----------------------------------- | ------------------------------------------------------------- |
| `/store/vistaprint.com?sample=both` | A cart where a code beats the sale price                      |
| `/store/vistaprint.com?sample=mug`  | A cart where every code costs more                            |
| `/store/nike.com?noclip`            | A browser that refuses to copy                                |
| `/?motion=off`                      | No animation, the same as the device's reduced motion setting |

### Stores

| Store      | Address                 | Codes | Made up for the prototype |
| ---------- | ----------------------- | ----- | ------------------------- |
| VistaPrint | `/store/vistaprint.com` | 7     | None                      |
| adidas     | `/store/adidas.com`     | 11    | All 11                    |
| DoorDash   | `/store/doordash.com`   | 6     | 3                         |
| Sephora    | `/store/sephora.com`    | 6     | 3                         |
| Crocs      | `/store/crocs.com`      | 7     | 4                         |
| Nike       | `/store/nike.com`       | 6     | 5                         |
| Apple      | `/store/apple.com`      | 0     | None                      |

About 700 more stores can be found by search and category, without their codes.

## What works and what's simulated

**Works:**

- Search, including pasted product links and small typos.
- Showing and copying a code, and opening the store. DoorDash has no address for its cart, so its homepage opens.
- Filters by cart total, membership and new customers.
- Uploading a cart, by sharing its tab, choosing a screenshot or pasting one. The text is read in the browser with [Tesseract](https://github.com/naptha/tesseract.js), and the picture is never sent anywhere. If something is missing or the numbers don't add up, the page asks. Its files, about 7 MB, load the first time someone adds a picture.
- Everything by keyboard.

**Simulated:**

- **Reports on whether a code worked.** There's no server, so an answer or a suggested label stays in the browser. "Sent for review" is what the page would say.
- **The checkout on the homepage's phone.** The store, code and amounts are made up.
- **The receipts on the About page.** They're examples and don't update.

"Add to Chrome" is a link to the real SimplyCodes extension in the Chrome Web Store, which isn't part of this project.

## Data

Everything comes from files in `src/data`. Nothing updates on its own, and nothing loads from another site.

**Much of it is example data, and most pages don't say so.** The pages are written as they would be in production, so this section is the record of what's real.

| Example data                                        | Where                                                                                                                                                                                                                                                                                                 |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 26 of the 43 codes, with everything said about them | adidas: all 11. Nike: `CREW20`, `MILES25`, `STARTER15`, `FLEECE20`, `LITTLE10`. Crocs: `CLUB10`, `NEWSTEP15`, `CHARM5`, `TINY15`. DoorDash: `MIDDAY7`, `PANTRY20`, `PASS15`. Sephora: `GLOW15`, `MINI5`, `HELLOBI10`. They won't work at the stores, and "Verified" beside one is part of the example |
| How often codes have been used                      | Every store page. Two of DoorDash's counts, for `HAIR10` and `YOURDP30`, came from SimplyCodes                                                                                                                                                                                                        |
| Some conditions on real codes                       | `COZY20` is shown as full-price styles only, and SimplyCodes lists it as storewide. Gift cards being excluded at Crocs is also an example                                                                                                                                                             |
| Reviews and star ratings                            | Every store page. The reviews section says they're examples                                                                                                                                                                                                                                           |
| Receipts and report counts                          | The About page                                                                                                                                                                                                                                                                                        |

| Real data                                                         | Source                                                                               |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| The other 17 codes, with their amounts, minimums and dates        | Public pages on simplycodes.com and the stores' own sites, read December 21–24, 2026 |
| Amounts for VistaPrint's `AFFBMSM` and `SAVEBIG`                  | Other public coupon sites. VistaPrint doesn't publish them                           |
| VistaPrint's rules on sale prices, multiple products and delivery | vistaprint.com/offers                                                                |
| Best deals                                                        | Each store's own site. The prices and terms may have changed since                   |
| Store names, categories and other stores' code counts             | simplycodes.com                                                                      |
| Tests, receipts and stores tracked, on the homepage and `/about`  | Published by SimplyCodes about itself                                                |

**None of this should be read as a store's actual terms.** Where a condition isn't published, the page says "not listed" or "may". Real codes stay on the page after they expire, and some end in December 2026.

## Getting started

Needs Node 22.12 or later. There's no backend, account, API key or environment variable.

```bash
npm install
npm run dev
```

Then open the address it prints.

| Command                                               | Does                                                       |
| ----------------------------------------------------- | ---------------------------------------------------------- |
| `npm run dev`                                         | Starts the development server                              |
| `npm run build`                                       | Checks types and builds to `dist`                          |
| `npm run preview`                                     | Serves the build                                           |
| `npm test`                                            | Runs the unit tests                                        |
| `npm run test:e2e`                                    | Builds, then tests in Chromium at 1440 and 375 pixels wide |
| `npm run typecheck`, `npm run lint`, `npm run format` | Code checks                                                |

The end-to-end tests need a browser once: `npx playwright install chromium`.

## Testing

Unit tests cover the logic where a mistake would mislead someone: which code suits a cart, reading totals out of a picture, filters, store search, and whether the offer data agrees with itself.

End-to-end tests open every kind of page directly at widths from 320 to 1440 pixels, redeem codes, upload carts, report on codes and run automated accessibility checks. They replace the stores with a blank page, so they never touch a real site. Any console error or other outside request fails them.

Copying a code was tried once on an iPhone. Nothing else has been tested on a physical phone, and the site hasn't been tested in desktop browsers other than Chromium or by people who use screen readers. Sharing a tab was checked once in Chromium, with the tab chosen automatically, and isn't in the automated tests. Reading carts was tested on a small set of pictures, so there's no accuracy figure to give.

## Project structure

```text
src/
  pages/        One file for each page
  components/   Code cards, filters, header, search and other shared pieces
  cart/         Uploading a cart, reading it and matching it with the codes
  hero/         The homepage's phone: a picture first, then 3D drawn in a worker
  hooks/        Copying, coming back to a page, and what a tab remembers
  lib/          Routing, events, reports, clipboard, focus and motion
  data/         Offers, stores and categories
  styles/       Design tokens, then a file for each part of the site
tests/          End-to-end tests
public/         Logos and pictures
```

Built with React, TypeScript, Vite, three.js and Tesseract. Routing is about 60 lines in `src/lib/router.tsx`, so there's no router dependency. Three.js and Tesseract run in workers, and each loads only when it's needed.

## Measurement

The proposed primary metric is the **successful checkout rate**: the percentage of search visitors to store pages with a verified code who complete a purchase. Measuring it depends on attributing each order to the version of the page the shopper saw, using an ID in the affiliate link. The prototype can't measure it, and there's no baseline or result to report.

Supporting metrics are time to cart, repeat copying, reported success and reporting rate. `src/lib/events.ts` records what the page itself can contribute, in memory only. Events aren't stored or sent, and a page reload clears them.

| Event                                         | Recorded when                                                  |
| --------------------------------------------- | -------------------------------------------------------------- |
| `view`                                        | A store page opens                                             |
| `copy_requested`, `copy_done`, `copy_blocked` | A shown code is pressed, and what the browser did              |
| `cart_opened`, `store_link`                   | A code leads to the store, and any link to a store is followed |
| `code_failed`                                 | Someone says a code didn't work                                |
| `details_opened`                              | "See details" is opened                                        |
| `cart_compared`                               | A cart is matched with the codes                               |
| `store_searched`                              | A store is chosen from search                                  |

Events carry the name of a code or store, and never the clipboard, cart amounts, a picture or a suggested label. In development, each event is printed to the console at the Verbose level, and React's Strict Mode records `view` twice.

Separately, the browser keeps some things so the page is as someone left it. Codes shown and copied and filter answers last until the tab closes, and cart amounts for up to an hour. Reports on codes stay until they're undone or the browser's storage is cleared. None of it leaves the device, and pictures aren't kept.

## Before production

- **Live offer data**, with full terms from each store and results that update.
- **A server for reports**, with a review step before a suggested label is shown.
- **Analytics** behind `track()`, with consent, and a way to tell which visits come from search.
- **Affiliate links.** Store links here are plain and earn nothing. Whether an affiliate link can open each store's cart directly, and keep credit through checkout, hasn't been verified for each store. Private browsing, tracker blockers and checkouts on another domain are known risks.
- **Cart reading** tested on many more carts, layouts and devices, with a privacy review.
- **Cart addresses** checked for each store and region, and on phones where a store's app opens instead.
- **Permission** for store logos and names.

## Deployment

The build is a folder of static files, hosted on Netlify. `netlify.toml` sends every address that isn't a file to the app, which direct links such as `/store/nike.com` need. `vercel.json` has the same rules for Vercel.

The prototype asks search engines not to index it.

## Attribution

- The SimplyCodes name, wordmark and published figures belong to SimplyCodes.
- Store names and logos belong to their owners and are used only to identify the stores. The logo files came from simplycodes.com.
- The Chrome logo belongs to Google.
- [Figtree](https://fonts.google.com/specimen/Figtree) is licensed under the SIL Open Font License. [Phosphor Icons](https://phosphoricons.com), [React](https://react.dev), [three.js](https://threejs.org) and Tesseract's English [language data](https://github.com/naptha/tessdata) package are under the MIT License. [Tesseract.js](https://github.com/naptha/tesseract.js) is under the Apache License 2.0.
