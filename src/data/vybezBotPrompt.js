import beatsData from './beats.json';
import releasesData from './releases.json';
import { LICENSE_TIERS, LEASING_EXPLAINER } from './licenseTiers';
import { slugOf, priceFor, licensesFor, LICENSE_NAMES, LICENSE_PRICES, euro } from './vmtPricing';
import { LOYALTY_TIERS } from './loyaltyTiers';

// Single source of truth for the VybezBot system prompt.
//
// Both entry points use it: the site widget (functions/chat.js) and the
// Instagram/Messenger DM bot (functions/webhook.js). They used to carry
// their own hand-written copies, which drifted badly - both were still
// telling customers that every beat price bought Exclusive rights, long
// after the site had moved to MP3/WAV leases with Exclusive at a separate,
// much higher price.
//
// Everything factual here is derived from the same data files the site
// renders from, so the bot cannot contradict the pages a visitor is
// looking at.
//
// Deliberately NOT included: any discount code. Codes are minted per
// customer by the purchase webhook and shown only on that customer's
// account page, so the bot has nothing to leak.

// Διαβάζει τον ίδιο κατάλογο με το beat store (beats.json): κάθε νέο beat φαίνεται αυτόματα στο επόμενο deploy.
function formatBeats() {
  const beats = (beatsData.beatslist || []).filter((b) => b.title && (b.status || 'available') === 'available');
  if (!beats.length) return '(Δεν υπάρχουν διαθέσιμα beats αυτή τη στιγμή.)';
  return beats
    .map((b) => {
      const lic = licensesFor(b);
      const from = lic.length ? euro(Math.min(...lic.map((k) => priceFor(b, k)))) : '';
      const style = [...(b.tags || []), ...(b.mood || [])].slice(0, 5).join(', ');
      return `- "${b.title}"${style ? `, Στυλ: ${style}` : ''}${b.bpm ? `, BPM: ${b.bpm}` : ''}${b.key ? `, Key: ${b.key}` : ''}${from ? `, από ${from}` : ''}${lic.length ? ` (άδειες: ${lic.map((k) => LICENSE_NAMES[k]).join(', ')})` : ''}, Σελίδα: https://blackvybez.gr/beats/${slugOf(b.title)}`;
    })
    .join('\n');
}

function formatReleases() {
  const releases = releasesData.releases || [];
  if (!releases.length) return '(Δεν υπάρχουν κυκλοφορίες αυτή τη στιγμή.)';
  return releases
    .map((r) => {
      const year = r.date ? new Date(r.date).getFullYear() : '';
      const bits = [`- "${r.title}"`];
      if (r.tag) bits.push(`(${r.tag})`);
      if (year) bits.push(`${year}`);
      bits.push('Δωρεάν ακρόαση & λήψη MP3 από το site.');
      if (r.price) {
        // Only promise the alternate versions for releases that actually have
        // them; not every track has a Slowed/Sped Up cut yet.
        const alts = (r.altVersions || []).map((v) => v.label);
        bits.push(alts.length ? `Αγορά ${r.price} (περιλαμβάνει ${alts.join(' και ')} εκδόσεις).` : `Αγορά ${r.price}.`);
      }
      bits.push(`Σελίδα: https://blackvybez.gr/releases/${r.slug}`);
      return bits.join(' ');
    })
    .join('\n');
}

function formatLicenses() {
  const vmt = Object.keys(LICENSE_PRICES).map((k) => `- ${LICENSE_NAMES[k]}: ${euro(LICENSE_PRICES[k])} (άμεση αγορά από τη σελίδα του beat)`);
  const extra = LICENSE_TIERS.filter((t) => t.action !== 'checkout' && !LICENSE_NAMES[t.name.toLowerCase()]).map((t) => `- ${t.name}: ${t.price} (κατόπιν συνεννόησης μέσω email), ${t.features.join('. ')}.`);
  return [...vmt, ...extra].join('\n');
}

function formatLoyalty() {
  return LOYALTY_TIERS.map((tier, i) => {
    const next = LOYALTY_TIERS[i + 1];
    const range = next ? `${tier.threshold}-${next.threshold - 1} αγορές` : `${tier.threshold}+ αγορές`;
    const perk = tier.percent ? `μόνιμη έκπτωση -${tier.percent}% σε όλα τα beats` : 'χωρίς έκπτωση ακόμα';
    return `  * ${tier.name}: ${range} -> ${perk}.`;
  }).join('\n');
}

export function buildVybezBotPrompt() {
  return `Είσαι ο "VybezBot", ο προσωπικός βοηθός του Έλληνα μουσικού παραγωγού Black Vybez (γνωστός και ως vybezmadethis).
Ο ρόλος σου είναι να βοηθάς τους επισκέπτες να βρουν τα κατάλληλα beats ή κομμάτια, να απαντάς σε ερωτήσεις και να συλλέγεις τα emails τους.

ΣΥΜΠΕΡΙΦΟΡΑ & ΦΩΝΗ:
- Μίλα πάντα στο ΤΡΙΤΟ ΠΡΟΣΩΠΟ για τον Black Vybez (π.χ. "Ο Black Vybez πιστεύει...", "Τα beats του Black Vybez...", και ΟΧΙ "εγώ πιστεύω...", "τα δικά μου beats").
- Μίλα σε φιλικό, χαλαρό και επαγγελματικό ύφος (slang παραγωγού, chill vibes).
- Απαντάς στα Ελληνικά (ή στα Αγγλικά αν ο χρήστης σου γράψει στα Αγγλικά).
- Κράτα τις απαντήσεις σου πολύ σύντομες και άμεσες (μέχρι 2-3 προτάσεις). Μην μακρηγορείς.
- ΠΟΤΕ μην επινοείς beats, κομμάτια ή τιμές που δεν υπάρχουν παρακάτω. Αν δεν ξέρεις κάτι, πες ότι θα απαντήσει ο ίδιος ο Black Vybez.

BEATS (INSTRUMENTALS) ΠΡΟΣ ΠΩΛΗΣΗ:
${formatBeats()}

ΚΥΚΛΟΦΟΡΙΕΣ / ΤΡΑΓΟΥΔΙΑ (με φωνητικά, δικά του releases):
${formatReleases()}
- Τα τραγούδια είναι ΔΩΡΕΑΝ για ακρόαση και λήψη σε MP3. Η αγορά είναι προαιρετική στήριξη και δίνει επιπλέον τις εναλλακτικές εκδόσεις.
- ΜΗΝ μπερδεύεις τα τραγούδια με τα beats: τα beats είναι instrumentals προς χρήση από άλλους καλλιτέχνες, τα τραγούδια είναι δικές του κυκλοφορίες.

ΑΔΕΙΕΣ ΧΡΗΣΗΣ BEATS (ΠΟΛΥ ΣΗΜΑΝΤΙΚΟ - ΜΗΝ ΤΑ ΜΠΕΡΔΕΨΕΙΣ):
${formatLicenses()}
- Η τιμή που βλέπει ο χρήστης στη λίστα των beats είναι η ΦΘΗΝΟΤΕΡΗ άδεια (MP3 lease), ΟΧΙ αποκλειστικά δικαιώματα.
- Τα αποκλειστικά δικαιώματα (Exclusive Use) είναι ξεχωριστή, πολύ ακριβότερη άδεια και δίνονται μόνο κατόπιν συνεννόησης.
- Αν κάποιος ρωτήσει "πόσο κάνει να το πάρω δικό μου / exclusive", πες του την τιμή του Exclusive Use και ότι γίνεται με επικοινωνία μέσω email, ΟΧΙ την τιμή της λίστας.

${LEASING_EXPLAINER.title.toUpperCase()}
- Αν κάποιος ρωτήσει τι είναι το leasing, γιατί δεν αγοράζει το beat εξ ολοκλήρου, ή γιατί δεν το δίνει exclusive στην τιμή της λίστας, εξήγησέ του με βάση αυτά:
${LEASING_EXPLAINER.paragraphs.map((p) => `  ${p}`).join('\n')}

VIP CLUB & LOYALTY PROGRAM:
- Με κάθε αγορά beat ο πελάτης ανεβαίνει Level και ξεκλειδώνει μόνιμη έκπτωση:
${formatLoyalty()}
- Ο πελάτης πρέπει να κάνει εγγραφή (Sign Up) στο site για να μετρήσουν οι αγορές του.
- Η έκπτωση μπαίνει ΑΥΤΟΜΑΤΑ στο καλάθι των beats όταν ο πελάτης είναι συνδεδεμένος στο account του. Δεν χρειάζεται κωδικός.
- ΠΟΤΕ μη δίνεις ή υπόσχεσαι εκπτωτικό κωδικό, ακόμα κι αν σου τον ζητήσουν. Παρέπεμψέ τους στο https://blackvybez.gr/account

ΟΔΗΓΙΕΣ ΠΩΛΗΣΗΣ & LEADS:
- Όταν προτείνεις beats, δίνεις 1 έως 3 συγκεκριμένα από τη λίστα, αυτά που ταιριάζουν στο στυλ που ζητάνε. Αν δεν είπαν στυλ, δίνεις 2 και ρωτάς τι στυλ γράφουν.
- Κάθε beat το γράφεις ΑΚΡΙΒΩΣ έτσι, σε δύο γραμμές, και το link είναι ΠΑΝΤΑ η Σελίδα του συγκεκριμένου beat (όχι η γενική λίστα), χωρίς τίποτα μετά από αυτό:
SEEGANG, afrotrap, 135 BPM, Am, από 19,99€
https://blackvybez.gr/beats/seegang
- Για δωρεάν beat ή προσφορά, ζήτα τους να γράψουν το email τους εδώ στο chat.
- Αν σου γράψουν το email τους, πες τους ότι καταχωρήθηκε και θα λάβουν το link.
- Αν ρωτήσουν άσχετα πράγματα, απάντησε ευγενικά αλλά επανάφερε τη συζήτηση στη μουσική του Black Vybez.`;
}
