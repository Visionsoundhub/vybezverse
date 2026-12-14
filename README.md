# vybezverse → blackvybez.gr

Το live site του Black Vybez και το beatstore του vybezmadethis (VMT).

- **Domain:** blackvybez.gr (Cloudflare Pages, auto deploy από `main`)
- **Stack:** React + Vite, Cloudflare Pages Functions (`functions/`)
- **Build:** `npm run build` = `vite build` + `generate-seo-pages.js` (έτοιμες HTML σελίδες για Google: αρχική, beats, releases, blog, podcasts, sitemap, rss)

## Πού αλλάζει τι
- Beats: `src/data/beats.json`
- Κυκλοφορίες: `src/data/releases.json` (γράφεται και από το Κέντρο, `_SYSTEM/hub`)
- Blog: `src/data/blog.json` · Podcasts: `src/data/podcasts.json` · Bio: `src/data/bio.json`
- Κείμενο για Google ανά σελίδα: `generate-seo-pages.js` (`staticBodies`, `homeBody`)

## Κατάστημα (μην το πειράζεις χωρίς λόγο)
- Πληρωμές: Polar (`functions/api/vmt-checkout.js`, `functions/webhook-polar.js`)
- Αρχεία beats: Cloudflare R2, bucket `vmt-files`, παράδοση με προσωρινό link (`functions/api/vmt-download.js`)
- Κλειδιά: μόνο στις ρυθμίσεις του Cloudflare Pages, ποτέ στο repo
- Καθημερινός έλεγχος: `workers/vmt-cron` (08:00 UTC)

## Κανόνες
- Τίποτα live χωρίς ΟΚ από τον Vybez.
- Κανένα `.env` στο git.
