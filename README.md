# SimplyCodes: The Ten-Second Checkout Moment

**Harlie Katz**, December 2026

A shopper reaches checkout, sees "Do you have a promo code?" and leaves to search for one. They have about ten seconds to work out which code is worth using, whether it applies to their order and how to get back to their cart.

**Objective:** increase conversion and shopper trust by reducing the uncertainty and effort between search and checkout.

| [**Live prototype**](https://simplycodes-harliekatz.netlify.app) | [**Executive memo**](docs/executive-memo.pdf) | [**Measurement dashboard**](https://simplycodes-harliekatz-dashboard.netlify.app) | [**Supporting research**](#supporting-research) |
| :--------------------------------------------------------------: | :-------------------------------------------: | :-------------------------------------------------------------------------------: | :---------------------------------------------: |
|                Interactive, on desktop and phone                 |             Two pages, start here             |                             Sample data, not results                              |         Journey, competitors and study          |

[![The redesigned VistaPrint page on desktop and phone](docs/images/preview.png)](https://simplycodes-harliekatz.netlify.app/store/vistaprint.com)

This is an independent design prototype. It isn't an official SimplyCodes product, and some of its codes and results are [illustrative](#data-sources-and-prototype-limitations).

## Explore the prototype

| Page                                                                              | What it demonstrates                                                                   | Where its offers come from                                             |
| --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| [**VistaPrint**](https://simplycodes-harliekatz.netlify.app/store/vistaprint.com) | Each discount tier with its minimum and who qualifies, stated before the code is shown | All 7 codes are sourced                                                |
| [**Nike**](https://simplycodes-harliekatz.netlify.app/store/nike.com)             | Redemption: show the code, then one press copies it and opens Nike's bag               | The top pick, `FINISH`, is sourced. The other 5 codes are illustrative |
| [**Apple**](https://simplycodes-harliekatz.netlify.app/store/apple.com)           | A store with no working codes: the page says so and offers other ways to save          | It has no codes. Its other offers are sourced                          |

Reviews, star ratings and nearly all usage counts are illustrative. [Data sources](#data-sources-and-prototype-limitations) lists every illustrative code.

**Scenarios you might otherwise miss**

| Try this                                                                                                 | What happens                                                                                        |
| -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| [Personalize with a cart](https://simplycodes-harliekatz.netlify.app/store/vistaprint.com?sample=both)   | A sample cart is read from its picture in a few seconds, and the codes are ranked by what they save |
| [A cart where no code helps](https://simplycodes-harliekatz.netlify.app/store/vistaprint.com?sample=mug) | Every code would raise the total, so the page says to keep the sale price                           |
| [Filter by eligibility](https://simplycodes-harliekatz.netlify.app/store/doordash.com)                   | Under **New customer**, choose **No**. The 40% code for new customers disappears                    |
| [Report a code that didn't work](https://simplycodes-harliekatz.netlify.app/store/nike.com)              | Copy a code, come back, answer **No** and suggest the label it was missing                          |
| [The browser blocks the copy](https://simplycodes-harliekatz.netlify.app/store/nike.com?noclip)          | Show a code and press it. Nothing opens, and the code is selected to copy by hand                   |

## Supporting research

| Document                                                                          | What it covers                                                                                                                                                                                                                                                                    |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [**Current vs. Redesigned Customer Journey**](docs/customer-journey.pdf)          | Seven steps from search to checkout, side by side                                                                                                                                                                                                                                 |
| [**Competitive Analysis**](docs/competitive-analysis.pdf)                         | SimplyCodes compared with five other coupon sites                                                                                                                                                                                                                                 |
| [**Usability Study**](https://short-shopping-study.netlify.app/?practice)         | A practice version. Participants make simulated purchases with a rebuild of the current page and both redesigns, in counterbalanced order. It measures whether they choose the right code first, and can't show conversion or revenue. [Study plan](docs/usability-study-plan.md) |
| [**Measurement Dashboard**](https://simplycodes-harliekatz-dashboard.netlify.app) | How I would compare the three versions in a live experiment, shown with sample data                                                                                                                                                                                               |
| **Research Results**                                                              | Not available yet, because no one has taken part. They'll appear in the dashboard's User study tab                                                                                                                                                                                |

## Product decisions

1. **Transparency and eligibility.** Minimums and who qualifies appear beside the discount. Shoppers can filter by their order, add their cart or flag a restriction that's missing.
2. **Information hierarchy and clarity.** The page is organized around choosing and redeeming a code. Everything else is under "See details" or further down.
3. **Checkout continuity and redemption.** One press copies the code and opens the cart, so shoppers return directly to checkout.

The [memo](docs/executive-memo.pdf) explains the reasoning, metrics and launch criteria.

## What's real, simulated and proposed

| Implemented                                            | Simulated                                                                | Proposed for production                            |
| ------------------------------------------------------ | ------------------------------------------------------------------------ | -------------------------------------------------- |
| Search, eligibility filters and direct links to stores | 26 of the 43 codes, plus reviews, ratings and usage counts               | Live offer data with full terms                    |
| Copying a code and opening the store's cart            | Reports on codes stay in the browser. No team receives them              | A server for reports, with a review step           |
| Reading a cart from a picture and ranking codes for it | The checkout on the homepage's phone, and the receipts on the About page | Cart reading tested on many more stores            |
| Recording events in memory                             | Every number in the dashboard                                            | Analytics, and orders matched to the version seen  |
|                                                        |                                                                          | Affiliate links that open the cart and keep credit |

## Technical documentation

<details>
<summary><strong>Technology stack</strong></summary>

<br>

React 19, TypeScript and Vite. Tests use Vitest, Playwright and axe.

- **Cart reading:** [Tesseract](https://github.com/naptha/tesseract.js) reads the picture in the browser, and the picture is never sent anywhere. Its files, about 7 MB, load the first time someone adds a picture.
- **Homepage phone:** three.js, drawn in a worker. A still picture shows first, and stays if motion is reduced.
- **Routing:** about 60 lines in [`src/lib/router.tsx`](src/lib/router.tsx), so there's no router dependency.
- **Hosting:** a folder of static files on Netlify. [`netlify.toml`](netlify.toml) sends every address that isn't a file to the app, which direct links need. [`vercel.json`](vercel.json) has the same rules for Vercel.

There's no backend, account, API key or environment variable, and no AI model: carts are read with text recognition and matched with written rules. The prototype asks search engines not to index it.

</details>

<details>
<summary><strong>Installation and local development</strong></summary>

<br>

Needs Node 22.12 or later.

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

</details>

<details>
<summary><strong>Project structure</strong></summary>

<br>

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
docs/           The memo, research documents and preview
public/         Logos and pictures the website uses
```

</details>

<details>
<summary><strong>Testing and accessibility</strong></summary>

<br>

**Unit tests** cover the logic where a mistake would mislead someone: which code suits a cart, reading totals out of a picture, filters, store search, recording reports, and whether the offer data agrees with itself.

**End-to-end tests** open every kind of page directly at widths from 320 to 1440 pixels, redeem codes, upload carts and report on codes. They replace the stores with a blank page, so they never touch a real site. Any console error or other outside request fails them.

**Accessibility:** the end-to-end tests include automated checks with axe. Everything can be done by keyboard, and animation follows the device's reduced motion setting.

**Not tested**

- Copying a code was tried once on an iPhone. Nothing else has been tested on a physical phone.
- Desktop browsers other than Chromium, and use by people who rely on screen readers.
- Sharing a tab was checked once in Chromium, with the tab chosen automatically, and isn't in the automated tests.
- Reading carts was tested on a small set of pictures, so there's no accuracy figure to give.

</details>

<a id="data-sources-and-prototype-limitations"></a>

<details>
<summary><strong>Data sources and prototype limitations</strong></summary>

<br>

Everything comes from files in [`src/data`](src/data). Nothing updates on its own, and nothing loads from another site. The pages are written as they would be in production, and most don't say what's an example, so this section is the record.

**Codes by store**

| Store                                                                         | Codes | Illustrative                                                |
| ----------------------------------------------------------------------------- | ----- | ----------------------------------------------------------- |
| [VistaPrint](https://simplycodes-harliekatz.netlify.app/store/vistaprint.com) | 7     | None                                                        |
| [Nike](https://simplycodes-harliekatz.netlify.app/store/nike.com)             | 6     | 5: `CREW20`, `MILES25`, `STARTER15`, `FLEECE20`, `LITTLE10` |
| [Apple](https://simplycodes-harliekatz.netlify.app/store/apple.com)           | 0     | None                                                        |
| [DoorDash](https://simplycodes-harliekatz.netlify.app/store/doordash.com)     | 6     | 3: `MIDDAY7`, `PANTRY20`, `PASS15`                          |
| [Sephora](https://simplycodes-harliekatz.netlify.app/store/sephora.com)       | 6     | 3: `GLOW15`, `MINI5`, `HELLOBI10`                           |
| [Crocs](https://simplycodes-harliekatz.netlify.app/store/crocs.com)           | 7     | 4: `CLUB10`, `NEWSTEP15`, `CHARM5`, `TINY15`                |
| [adidas](https://simplycodes-harliekatz.netlify.app/store/adidas.com)         | 11    | All 11                                                      |

Illustrative codes are made up. They won't work at the stores, and "Verified" beside one is part of the example. In [`offers.json`](src/data/offers.json), each is marked `"example": true`. About 700 more stores can be found by search and category, without their codes.

**Other illustrative data**

- How often codes have been used, on every store page. Two of DoorDash's counts, for `HAIR10` and `YOURDP30`, came from SimplyCodes.
- Some conditions on real codes. `COZY20` is shown as full-price styles only, and SimplyCodes lists it as storewide. Gift cards being excluded at Crocs is also an example.
- Reviews and star ratings on store pages, and receipts and report counts on the About page.

**Sourced data**

| Data                                                              | Source                                                                               |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| The other 17 codes, with their amounts, minimums and dates        | Public pages on simplycodes.com and the stores' own sites, read December 21–24, 2026 |
| Amounts for VistaPrint's `AFFBMSM` and `SAVEBIG`                  | Other public coupon sites. VistaPrint doesn't publish them                           |
| VistaPrint's rules on sale prices, multiple products and delivery | vistaprint.com/offers                                                                |
| Best deals                                                        | Each store's own site. The prices and terms may have changed since                   |
| Store names, categories and other stores' code counts             | simplycodes.com                                                                      |
| Tests, receipts and stores tracked, on the homepage and `/about`  | Published by SimplyCodes about itself                                                |

**Limitations**

- None of this should be read as a store's actual terms. Where a condition isn't published, the page says "not listed" or "may". Real codes stay on the page after they expire, and some end in December 2026.
- Store links are plain and earn nothing. Whether an affiliate link can open each store's cart directly, and keep credit through checkout, hasn't been verified.
- DoorDash has no address for its cart, so its homepage opens. Other cart addresses haven't been checked for each region, or on phones where a store's app opens instead.
- "Add to Chrome" links to the real SimplyCodes extension, which isn't part of this project.
- Store logos and names would need permission.

</details>

<details>
<summary><strong>Measurement and instrumentation</strong></summary>

<br>

The metrics are the memo's. [`src/lib/events.ts`](src/lib/events.ts) records what the page itself can contribute.

| Metric in the memo                     | Recorded in the prototype           | Still needed in production                                            |
| -------------------------------------- | ----------------------------------- | --------------------------------------------------------------------- |
| **Successful checkout rate** (primary) | Nothing. A page can't see the order | Orders matched to the version seen, using an ID in the affiliate link |
| Time to cart                           | `view`, then `cart_opened`          | Stored events, and which visits came from search                      |
| Repeat copying                         | `copy_done`, with the code's name   | Stored events for each shopper                                        |
| Reported success (guardrail)           | `code_worked` and `code_failed`     | A server for reports                                                  |
| Reporting rate                         | Those two, against `copy_done`      | A server for reports                                                  |
| Commission per visitor (guardrail)     | Nothing                             | The affiliate networks' order reports                                 |

It also records `copy_requested`, `copy_blocked`, `store_link`, `details_opened`, `cart_compared` and `store_searched`.

- Events are kept in memory only. They aren't stored or sent, and a page reload clears them. There's no baseline or result to report.
- They carry the name of a code or store, and never the clipboard, cart amounts, a picture or a suggested label.
- `cart_opened` is recorded when the code is copied and the cart is about to open. Undoing a report isn't recorded.
- In development, each event is printed to the console at the Verbose level, and React's Strict Mode records `view` twice.

Separately, the browser keeps some things so the page is as someone left it. Codes shown and copied and filter answers last until the tab closes, and cart amounts for up to an hour. Reports on codes stay until they're undone or the browser's storage is cleared. None of it leaves the device, and pictures aren't kept.

</details>

<details>
<summary><strong>AI-assisted development</strong></summary>

<br>

I led the research, product strategy, design decisions and evaluation. I used [Claude Code](https://claude.com/product/claude-code) to implement the prototype, develop automated tests and support iterative design and documentation.

</details>

<details>
<summary><strong>Attribution</strong></summary>

<br>

- The SimplyCodes name, wordmark and published figures belong to SimplyCodes.
- Store names and logos belong to their owners and are used only to identify the stores. The logo files came from simplycodes.com. The Chrome logo belongs to Google.
- Screenshots in the memo and research documents belong to the companies shown, and are included for analysis.
- [Figtree](https://fonts.google.com/specimen/Figtree) is licensed under the SIL Open Font License. [Phosphor Icons](https://phosphoricons.com), [React](https://react.dev), [three.js](https://threejs.org) and Tesseract's English [language data](https://github.com/naptha/tessdata) package are under the MIT License. [Tesseract.js](https://github.com/naptha/tesseract.js) is under the Apache License 2.0.

</details>
