# SimplyCodes — The Ten-Second Checkout Moment

An interactive prototype for one moment: someone is at a store's checkout, sees the promo code box, and leaves to look for a code. They want to know how much it saves, whether it applies to their order, why they should trust it and how to use it, and they have about ten seconds.

**Live prototype:** `[LIVE URL: add after deployment]`

This is an independent design prototype. It isn't an official SimplyCodes product, and it hasn't been deployed to SimplyCodes' production site.

## Key decisions

- **One press to redeem.** On a store page the code is the button. Pressing it copies the code and opens the store's cart in the same tab. If the browser refuses to copy, the page stays put and shows the code to copy by hand.
- **Four questions, in order.** Each code shows how much it saves, whether it applies, why to trust it and how to use it. A condition that could rule someone out is always in sight, because that's why a working code still fails for a particular order. Full terms and recent results are one press away.
- **Show the label, don't describe it.** Nike's code only works on styles with a label under the price, so its coupon shows a real style with that label.
- **Evidence that can be weak.** Each code says when it last worked. One with nothing recent behind it says that instead, with a different mark. The results behind the line include the times it failed.
- **Sometimes the best code is none.** VistaPrint applies codes to the full price and drops any sale discount, so a working code can raise the total. The cart comparison says so.
- **Gaps are stated.** Each code's terms include what the store hasn't published. A store with no codes says so first, then shows other ways to save.
- **It asks how it went at the right time.** Only after someone has opened the store with a code and come back, and each answer leads to a next step.

## What's in it

| Page                                                                         | Address                                                                              |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Homepage: search, featured codes, stores by category, how codes are verified | `/`                                                                                  |
| Store list, filtered by category                                             | `/stores`, `/stores?kind=Beauty`                                                     |
| Store pages                                                                  | `/store/nike.com`, `/store/vistaprint.com`, `/store/sephora.com`, `/store/crocs.com` |
| A store with no codes                                                        | `/store/apple.com`                                                                   |
| A store whose codes aren't in the prototype                                  | `/store/temu.com`, or any other in the list                                          |
| A screenshot added before choosing a store                                   | `/cart`                                                                              |

Some states are hard to reach by hand. These addresses open them:

| Address                             | Shows                                                         |
| ----------------------------------- | ------------------------------------------------------------- |
| `/store/vistaprint.com?sample=both` | A cart where a code beats the sale price                      |
| `/store/vistaprint.com?sample=mug`  | A cart where every code costs more                            |
| `/store/nike.com?noclip`            | A browser that refuses to copy                                |
| `/?motion=off`                      | No animation, the same as the device's reduced motion setting |

### Stores

| Store      | Codes                                  | Cart comparison                       |
| ---------- | -------------------------------------- | ------------------------------------- |
| Nike       | 1, for styles with a label             | No                                    |
| VistaPrint | 3 with terms, 16 more                  | Yes, for the 3 with terms             |
| Sephora    | 3, for members                         | Matches a code to what's being bought |
| Crocs      | 3                                      | Matches codes to the subtotal         |
| Apple      | None verified, with other ways to save | No                                    |

About 700 more stores can be found by search and category, without their codes.

## What works and what's simulated

**Works:** search, including pasted product links and small typos; copying; opening the store's cart; Back to the same place on the page; the cart comparison for amounts typed in; matching a code to a cart; the follow-up after a visit; everything by keyboard.

**Simulated:**

- **Reading a cart from a screenshot.** The sample carts are filled in ahead of time. A shopper's own screenshot stays in the browser as something to look at while they type the totals.
- **Answers about how a code went.** They change the page and go no further.
- **The checkout on the homepage's phone.** The store, code and amounts are made up.
- **"Add to Chrome".** It says the extension isn't part of the prototype.

## Data

Everything comes from files in `src/data`, and nothing updates on its own. The one thing loaded from another site is the photo on Nike's coupon, which comes from nike.com's image server without telling it which page asked. If it doesn't load, the coupon still shows the label.

| Data                                                                     | Source                                                                                                                                                                                                                                         |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Codes, amounts, order minimums and the dates behind the homepage's codes | Public pages on simplycodes.com, nike.com, vistaprint.com, sephora.com and crocs.com, read December 22–23, 2026                                                                                                                                |
| Amounts for VistaPrint's AFFBMSM and SAVEBIG                             | Other public coupon sites. VistaPrint doesn't publish them                                                                                                                                                                                     |
| VistaPrint's rules on sale prices, multiple products and free delivery   | vistaprint.com/offers                                                                                                                                                                                                                          |
| Store names, code counts and categories                                  | simplycodes.com. Sephora and Crocs show the number of codes on their pages here instead of SimplyCodes' own count                                                                                                                              |
| The style on Nike's coupon                                               | nike.com's sale page, read December 24, 2026                                                                                                                                                                                                   |
| Tests, receipts and stores tracked, under "How codes are verified"       | Published by SimplyCodes about itself                                                                                                                                                                                                          |
| **Example data**                                                         | Every result on a store page: what was in the cart, the amounts, who reported it and when. Also every "last reported working" and "last checked" time, most use counts, some sale amounts, and some of what Sephora's and Crocs' codes exclude |
| **Changed for the example**                                              | Crocs' COZY20 is shown as full-price styles only. SimplyCodes lists it as storewide                                                                                                                                                            |

The example data shows what the page would say with full terms and results on file. The results don't come from real checkouts, including where one says "Checkout test". **It shouldn't be read as a store's actual terms.** The codes are real, but the prototype doesn't check end dates, so codes stay listed after they expire. Some end in December 2026.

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

Unit tests cover the logic where a mistake would mislead someone: comparing codes with a sale price, when to ask how a code went, store search, and whether the offer data is complete and agrees with itself.

End-to-end tests open every kind of page directly, redeem codes, compare carts and run automated accessibility checks. They replace the stores with a blank page and Nike's photo with an empty picture, so they never touch a real site. Any console error or other outside request fails them.

It hasn't been tested on physical phones, in browsers other than Chromium, or by people who use screen readers.

## Project structure

```text
src/
  pages/        One file for each page
  components/   Coupons, header, search and other shared pieces
  cart/         Comparing a cart with the codes
  hero/         The homepage's phone: a picture first, then 3D drawn in a worker
  hooks/        Copying, the visit to a store, and coming back
  lib/          Routing, events, clipboard, focus and motion
  data/         Offers, stores and categories
  styles/       Design tokens, then shared and store page styles
tests/          End-to-end tests
public/         Logos and pictures
```

Built with React, TypeScript, Vite and three.js. Routing is about 60 lines in `src/lib/router.tsx`, so there's no router dependency. Three.js runs in a worker and loads only on the homepage.

## Measurement

The proposed primary metric is the share of eligible visitors from search who copy a verified code within ten seconds of a store page becoming usable. No one has used the prototype under test conditions, so there's no baseline and no result to report. Copying a different code later is reported separately, as a diagnostic, because it can mean the first one failed or that someone is comparing carefully.

`src/lib/events.ts` records what the metric needs, in memory only. Events aren't stored or sent, and a page reload clears them.

| Event                                            | Recorded when                                                            |
| ------------------------------------------------ | ------------------------------------------------------------------------ |
| `view`                                           | A store page opens                                                       |
| `copy_requested`, `copy_done`, `copy_blocked`    | A code is pressed, and what the browser did                              |
| `cart_opened`, `came_back`                       | The shopper leaves for the store, and returns (Nike and VistaPrint only) |
| `total_dropped`, `total_did_not_drop`, `not_yet` | They say how the code went                                               |
| `details_opened`                                 | "Terms and recent results" is opened, or "What we tried" on Apple's page |
| `cart_compared`, `store_searched`, `store_link`  | They look further                                                        |

Events carry an offer's id, and never the clipboard, cart amounts or a screenshot. A copy isn't a saving: whether a code worked is known only when someone says so. In development, each event is printed to the console at the Verbose level, and React's Strict Mode records `view` twice.

Separately, so that Back works, the browser keeps the last code used, the cart amounts typed in and the shopper's answers. They're ignored after an hour, never leave the device and don't include screenshots.

## Before production

- **Live offer data**, with full terms from each store and results that update.
- **Analytics** behind `track()`, with consent, and a way to tell which visits come from search.
- **Reading screenshots**, if that's worth building, with a privacy review.
- **Affiliate links.** Store links here are plain and earn nothing. Whether an affiliate link can open each store's cart directly, and keep credit through checkout, hasn't been verified. Private browsing, tracker blockers and checkouts on another domain are known risks.
- **Cart addresses** checked for each store and region, and on phones where a store's app opens instead.
- **Permission** for store logos and names, and for Nike's product photo or a product feed to replace it.

## Deployment

The build is a folder of static files. `vercel.json` sends every address that isn't a file to the app, which direct links such as `/store/nike.com` need. Any static host with the same rule works.

The prototype asks search engines not to index it.

## Attribution

- The SimplyCodes name, wordmark and published figures belong to SimplyCodes.
- Store names and logos belong to their owners and are used only to identify the stores. The logo files came from simplycodes.com. The product photo on Nike's coupon belongs to Nike and isn't included in this repository.
- The Chrome logo belongs to Google.
- [Figtree](https://fonts.google.com/specimen/Figtree) is licensed under the SIL Open Font License. [Phosphor Icons](https://phosphoricons.com), [React](https://react.dev) and [three.js](https://threejs.org) are under the MIT License.
