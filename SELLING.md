# Selling checklist

A practical list to work through before you charge for the Desk in Australia. It's general information, not legal or financial advice. For anything you're unsure about, check with a lawyer or compliance professional who works with education and financial services businesses.

## 1. Content you have the right to sell

Sell only content you created or have permission to use.

- [ ] **Third-party creators.** The current page includes material built around other people's work. A scan of `src/desk.html` found, for example: a "JeaFx study" page (about 27 mentions of that YouTube creator), a "Technical Bootcamp" section that links to a third-party YouTube playlist, and references to Al Brooks, Thomas Bulkowski, Mark Douglas and ICT concepts. Citing a book or linking to a public video for further reading is usually fine. A paid product that is presented as, or built around, another creator's course, name or branding is not. Before selling, remove these pages or rewrite them as your own original lessons, keep at most neutral "further reading" links, and don't use anyone's name, logo, thumbnails or course titles to market the Desk.
- [ ] **Company names.** Prop firms, brokers, exchanges and data providers (FTMO, Topstep, CME, TradingView and others) may be named factually to identify them. Don't use their logos, and don't imply a partnership. The disclaimer template already says the Desk is not affiliated.
- [ ] **Images and video.** Use only your own visuals or properly licensed ones. The lesson animations are drawn in code by the app.
- [ ] **Market data.** Yahoo Finance, Google News and Polymarket data are fetched from public endpoints that aren't licensed for commercial redistribution. For a paid product, either present live data as a convenience that may stop working (see the disclaimer), or move to a licensed provider with commercial terms.
- [ ] **Your own name.** The app greets new users as "trader" (set `GREETING_NAME` to change it) and is branded "Kaushal's Trading Desk". Change `PRODUCT_NAME` if you want a different brand.

## 2. General education, not personal advice (ASIC / AFSL)

- [ ] Keep everything **general**. In Australia, giving *personal* financial product advice (advice that considers someone's own objectives, financial situation or needs) requires an Australian Financial Services Licence (AFSL), or acting as an authorised representative of a licensee. Even *general* advice about financial products is a regulated financial service; there are exemptions and conditions, and education about how markets work generally sits outside "advice". Where the line falls depends on the details, so get it checked by a professional before you sell.
- [ ] Don't tell users what to buy or sell, how much to put in, or which broker or prop firm to use. Don't offer one-to-one "signals" or reviews of someone's own trades as part of the paid product without getting advice first.
- [ ] The AI coach is instructed to stay general and point people to a licensed adviser for personal questions (`netlify/functions/ai.mjs`, `SYSTEM`). Test it with tricky questions ("should I put my savings into NQ?") before launch, and keep `AI_DAILY_LIMIT` on.
- [ ] Show the general advice warning wherever it matters: the unlock screen and dialogs already link the disclaimer; consider adding it to your sales page and receipt emails too.
- [ ] Marketing: no promises of income, "passing a prop challenge", or win rates. Avoid testimonials about profits. ASIC and the ACCC both act on misleading claims and on "finfluencer" style promotion.
- [ ] Useful starting points: ASIC's information on giving general advice and on finfluencers, and Moneysmart for consumer warnings.

## 3. Legal pages

The templates in `public/legal/` are marked **"Template — review before selling"**. Before launch:

- [ ] Fill in every highlighted placeholder (business name, ABN, email, dates, refund policy, governing state).
- [ ] Have a lawyer review the **Disclaimer**, **Terms** and **Privacy policy**.
- [ ] Remove the red "Template" banner from each page once reviewed (it's the `<div class="tpl">` near the top).
- [ ] Link the three pages from your sales page and checkout.

## 4. Privacy

- [ ] The privacy template describes what the app actually does: local storage on the device, optional sync (Netlify), AI questions sent to Anthropic, licence checks with Lemon Squeezy or Gumroad, Google Fonts. Update it if you add analytics, email capture or anything else.
- [ ] Small businesses under A$3 million turnover may be exempt from the Privacy Act, but following the Australian Privacy Principles is still good practice and expected by customers.
- [ ] Decide how you'll handle "delete my data" requests for synced data (each sync space is a Netlify Blob named `sync/<id>`; you can delete it from the Netlify dashboard under Blobs).

## 5. Payments, GST and refunds

- [ ] Lemon Squeezy acts as merchant of record (it collects and remits sales taxes, including Australian GST on its sales). Gumroad also handles many sales taxes; check its current terms. Talk to your accountant about how your payouts are taxed and whether you need to register for GST.
- [ ] Write a clear **refund policy** (for example 14 days, no questions asked) and put it in the Terms and on the product page. Your policy can't limit refunds required under the Australian Consumer Law (for example for a major failure).
- [ ] Refunding in Lemon Squeezy or Gumroad disables the key; the Desk stops accepting it at the next renewal (within `LICENSE_TOKEN_DAYS`, default 14).

## 6. Support

- [ ] Set `SUPPORT_EMAIL` so it shows on the unlock screen and account dialog.
- [ ] Prepare short answers for common questions: lost licence key (the provider can resend it), moving to a new phone (turn on sync first), "live prices not loading" (data sources can be temporarily limited), "how do I install it on my iPhone" (Safari > Share > Add to Home Screen).
- [ ] Watch the Anthropic Console and Netlify usage for the first weeks after launch.

## 7. Launch checks

- [ ] `SESSION_SECRET` set (32+ random characters) and kept private.
- [ ] Test purchase with a real or test-mode key unlocks the site; a wrong key shows an error.
- [ ] Free preview shows only what you intend (`FREE_PREVIEW_LESSONS`, `FREE_PREVIEW_PAGES`).
- [ ] Coach works (or is intentionally off), and a monthly spend limit is set in the Anthropic Console.
- [ ] Open the site on an iPhone, add it to the home screen, and check sync between phone and laptop.
- [ ] Third-party content from section 1 removed or rewritten.
