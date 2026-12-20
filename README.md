# K-Saju 2027 — Korean Four Pillars & Destiny Blueprint

An English-language Korean **saju** (四柱八字 · Four Pillars of Destiny) web app for a global K-culture / astrology audience.
Enter a birth date and two-hour birth period → get a real Manseoryeok chart, Day Master archetype, Five Elements balance and a 2027 (丁未 · Fire Goat) forecast — free. Upsells a **$19.90 Full 2027 Destiny Report** and a **$39.00 Destiny + Compatibility Bundle**.

- **Live:** https://k-saju-2027.vercel.app/
- **Source:** https://github.com/Clara0325/k-saju-2027

## Features

| | |
|---|---|
| Input form | Name (optional), Birth Date (YYYY-MM-DD), Birth Time (12 two-hour 시진 + “Unknown”), Gender |
| Manseoryeok engine (client-side JS, zero dependencies) | Year pillar (changes at Lichun 立春), month pillar (12 solar-term 節 boundaries), day pillar (Julian Day sexagenary cycle), hour pillar (Five Rats rule), Ten Gods (십신), hidden stems (지장간) |
| Five Elements | Surface distribution (% bars), pentagon radar chart, weighted Day Master strength (0–100), favorable/avoid elements (용신) |
| Free result | Four Pillars chart cards — Day Master archetype (10 stems, e.g. *Yang Fire — The Radiant Pioneer*), elements summary, three 2027 key themes, one free preview month |
| Compatibility teaser | Second chart → free 0–100 compatibility score (Day Master relation + Day branch harmony + element exchange) |
| Paid upsell | $19.90 Full 2027 Destiny Report · $39.00 Destiny + Compatibility Bundle. Buttons use `CHECKOUT_URL_SINGLE` / `CHECKOUT_URL_BUNDLE`; while empty they open a clean **Email Checkout / Notify** modal |
| Design | Deep indigo / charcoal, warm gold & hanji cream, mobile-first, SEO/GEO meta + OpenGraph + Twitter card + JSON-LD (WebSite, Organization, Person, WebApplication, HowTo, BreadcrumbList, FAQPage), comparison tables & methodology guide, sitemap, robots.txt, llms.txt, llms-full.txt |

## Connect payments (1 minute)

Edit **`js/config.js`**:

```js
var CHECKOUT_URL_SINGLE = "https://your-store.lemonsqueezy.com/buy/…"; // $19.90
var CHECKOUT_URL_BUNDLE = "https://your-store.lemonsqueezy.com/buy/…"; // $39.00
var LEAD_ENDPOINT = ""; // optional: Formspree / Google Apps Script URL for notify emails
```

- Once a URL is set, its button opens that checkout link in a new tab — nothing else changes.
- While URLs are empty, visitors see the notify modal: the email is saved in their browser (`localStorage`) and, if `LEAD_ENDPOINT` is set, also POSTed there as JSON `{email, plan, planName, price, createdAt, source}`. With `LEAD_ENDPOINT` empty, nothing leaves the browser — set a form endpoint to actually receive leads.

## Project structure

```
index.html            Single-page app (SEO meta, JSON-LD, all sections, modal root)
css/style.css         Luxury indigo/gold theme, responsive, reduced-motion support
js/config.js          CHECKOUT_URL_SINGLE, CHECKOUT_URL_BUNDLE, LEAD_ENDPOINT
js/saju-engine.js     Manseoryeok calendar math + content library (archetypes, 2027 report, compatibility)
js/app.js             UI rendering, radar chart, modal/lead capture, compatibility teaser
assets/               og-image.png (1200×630), favicon.svg, apple-touch-icon.png
robots.txt · sitemap.xml · llms.txt · llms-full.txt · vercel.json
```

## Engine notes

- Birth date/time is interpreted in **Korean Standard Time (UTC+9)**, the standard saju convention.
- Solar-term instants are computed from the sun’s **apparent longitude** (Meeus low-precision method, ± minutes), so month boundaries are astronomically derived rather than hard-coded.
- Year pillar switches at **Lichun (315°)** — e.g. 2027 丁未 begins 2027-02-04 10:43 KST.
- Day pillar = `(JDN + 49) mod 60` (verified: 1949-10-01 = 甲子, 2000-01-01 = 戊午).
- Hour pillar uses the two-hour 시진 selected by the visitor (Zi hour 23:00–01:00 is read with the day’s pillar; late-Zi day rollover varies by school and is not applied).
- “Unknown” birth time simply omits the Hour pillar (6 characters, 3 pillars).
- Solar-term formula is validated for years 1900–2100.

## Deploy

Any static host works. On Vercel:

```bash
# Option A — Vercel CLI
vercel --prod --yes --token "$VERCEL_TOKEN"

# Option B — REST API (used for the current deployment)
# POST https://api.vercel.com/v13/deployments?teamId=<team>  with files[] inline (utf-8 / base64)
```

## Disclaimer

Saju is a traditional Korean practice offered for self-reflection and entertainment. Nothing on this site is financial, medical, legal or relationship advice.
