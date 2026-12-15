# Έλεγχος blackvybez.gr, 15/12/2026

Λίστες: SITE_CHECKLIST.md + CHECKLIST_ELEGXOS_SITE.md (Drive). ✅ ok · ⚠️ θέλει διόρθωση · ➖ δεν αφορά

## Google / SEO
- ✅ Τίτλος + description + canonical σε κάθε σελίδα (έλεγχος dist)
- ✅ Ένα H1 ανά σελίδα. Διορθώθηκε: /kathe-stream-metraei δεν είχε H1 στο στατικό HTML
- ✅ lang="el", max-image-preview:large
- ✅ sitemap.xml από κώδικα σε κάθε build, με lastmod, και τα 3 νέα άρθρα μέσα
- ✅ robots.txt δείχνει sitemap.xml + sitemap-blogs.xml
- ✅ Περιεχόμενο χωρίς JavaScript (static body)
- ✅ Σελίδα 404 (React + status 404 από middleware)
- ✅ OG εικόνα, JSON-LD, BreadcrumbList στα άρθρα
- ✅ RSS feed
- ⚠️ /store είναι ακόμα στο sitemap ενώ βγήκε από το μενού (coming soon). Να μείνει ή να βγει;

## Ταχύτητα / εμφάνιση
- ✅ Καμία σύνδεση σε fonts.googleapis / gstatic
- ✅ Alt σε όλες τις εικόνες (13 σελίδες)
- ✅ Κινητό 375px: καμία σελίδα δεν ξεχειλώνει
- ✅ Διορθώθηκε: links footer σε κινητό 19px → 43px ύψος (πατιούνται)
- ✅ Μενού χωράει σε 1280px, hamburger σε κινητό
- ➖ Lighthouse δεν έτρεξε (χρειάζεται live URL)

## Ασφάλεια (live)
- ✅ HTTPS, http → https, www → χωρίς www (301)
- ✅ HSTS, nosniff, referrer-policy, X-Frame-Options
- ⚠️ CSP μόνο σε report-only (δεν μπλοκάρει ακόμα)
- ⚠️ npm audit: ευπάθειες σε εξαρτήσεις (react-router, dompurify, ws, websocket-driver, grpc/protobuf από firebase). Δεν πειράχτηκαν: αγγίζουν το beatstore/login
- ✅ Lockfile υπάρχει

## Εκκρεμεί
- Ήχος: R2 μπλοκαρισμένο σε αυτό το PC, δοκιμή στο κινητό
