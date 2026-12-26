import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 1. Βασικές Ρυθμίσεις
const DIST_DIR = path.resolve(__dirname, 'dist');
const INDEX_HTML_PATH = path.join(DIST_DIR, 'index.html');
const BLOG_JSON_PATH = path.resolve(__dirname, 'src/data/blog.json');
const RELEASES_JSON_PATH = path.resolve(__dirname, 'src/data/releases.json');
const PODCASTS_JSON_PATH = path.resolve(__dirname, 'src/data/podcasts.json');
const SITEMAP_PATH = path.join(DIST_DIR, 'sitemap.xml');
const SITE_URL = 'https://blackvybez.gr';
const DEFAULT_IMAGE = '/assets/uploads/og-default.jpg'; // 1200x630
const abs = (u) => (!u ? u : /^https?:/.test(u) ? u : `${SITE_URL}${u.startsWith('/') ? '' : '/'}${u}`);

// BreadcrumbList για σελίδες με ιεραρχία (π.χ. /blog/x)
function breadcrumb(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE_URL}${url}` }))
  };
}

// 2. Στατικές σελίδες και τα SEO στοιχεία τους
const staticRoutes = [
  {
    path: 'beats',
    title: 'Beats για rap και trap | vybezmadethis',
    description: 'Beats από τον παραγωγό vybezmadethis. Άκου, γράψε τη φωνή σου πάνω τους και πάρ\' τα από 19,99€ με άμεση λήψη. MP3, WAV και stems.',
    schema: 'beats'
  },
  {
    path: 'beats/oroi',
    title: 'Όροι, άδειες και απόρρητο | vybezmadethis',
    description: 'Οι όροι πώλησης, οι άδειες χρήσης των beats, η υπαναχώρηση και το απόρρητο του vybezmadethis.'
  },
  {
    path: 'beats/links',
    title: 'Παίξε τα beats | vybezmadethis',
    description: 'Παίξε με το beat πριν το πάρεις. Άνοιξε και κλείσε τα κανάλια του, δωρεάν, από το κινητό σου.'
  },
  {
    path: 'releases',
    title: 'Releases | Black Vybez',
    description: 'Ακούστε όλες τις επίσημες κυκλοφορίες του Black Vybez. Singles, EPs και το άλμπουμ ΠΑΛΙΡΡΟΙΑ.'
  },
  {
    path: 'podcasts',
    title: 'Podcasts | Black Vybez',
    description: 'Ακούστε τις συνεντεύξεις και τα podcasts του Black Vybez, κατευθείαν από το Spotify.'
  },
  {
    path: 'press',
    title: 'Press & Media | Black Vybez',
    description: 'Τηλεοπτικές εμφανίσεις, συνεντεύξεις, και το κοινωνικό αποτύπωμα του Black Vybez στα media.'
  },
  {
    path: 'bio',
    title: 'Βιογραφία | Black Vybez (Θοδωρής Παρασχάκης)',
    description: 'Η ιστορία πίσω από τον Black Vybez: Μουσικός παραγωγός που ζει στην Αθήνα, beats, podcasts και η φωνή του για τη νευροδιαφορετικότητα (ΔΕΠΥ).'
  },
  {
    path: 'store',
    title: 'Store | Black Vybez',
    description: 'Επίσημο merchandise και προϊόντα Black Vybez. Coming soon.'
  },
  {
    path: 'links',
    title: 'Links | Black Vybez',
    description: 'Όλα τα επίσημα links, social media και μουσικές πλατφόρμες του Black Vybez.'
  },
  {
    path: 'blog',
    title: 'Blog | Black Vybez',
    description: 'Σκέψεις για τη μουσική, τη νευροδιαφορετικότητα και τη ζωή πίσω από τα beats. Το ημερολόγιο ενός producer.'
  },
  {
    path: 'kathe-stream-metraei',
    title: 'Κάθε stream μετράει | Black Vybez',
    description: 'Όλα τα έσοδα από τα streams του Black Vybez στο Spotify πάνε σε φιλανθρωπικό σκοπό. Πώς λειτουργεί, τα νούμερα και κάθε δωρεά με απόδειξη.'
  }
];

// Helpers για static body (ώστε bots χωρίς JS — AI crawlers, NotebookLM κλπ — να βλέπουν κείμενο)
function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Ίδιοι markdown-lite κανόνες με το BlogPost.jsx renderer
function inlineMd(text) {
  let out = esc(text);
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => `<a href="${href}">${label}</a>`);
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  return out;
}

function mdToHtml(content) {
  return String(content || '').split(/\n\n+/).map((block) => {
    if (block.startsWith('### ')) return `<h3>${inlineMd(block.slice(4))}</h3>`;
    if (block.startsWith('## ')) return `<h2>${inlineMd(block.slice(3))}</h2>`;
    const lines = block.split('\n').filter(Boolean);
    if (lines.length && lines.every((l) => l.startsWith('> ')))
      return `<blockquote>${lines.map((l) => `<p>${inlineMd(l.slice(2))}</p>`).join('')}</blockquote>`;
    if (lines.length && lines.every((l) => /^-\s/.test(l)))
      return `<ul>${lines.map((l) => `<li>${inlineMd(l.replace(/^-\s/, ''))}</li>`).join('')}</ul>`;
    if (lines.length && lines.every((l) => /^\d+\.\s/.test(l)))
      return `<ol>${lines.map((l) => `<li>${inlineMd(l.replace(/^\d+\.\s/, ''))}</li>`).join('')}</ol>`;
    return `<p>${inlineMd(block)}</p>`;
  }).join('\n');
}

// Βάζει πραγματικό κείμενο μέσα στο #root. Το React createRoot().render()
// αντικαθιστά το περιεχόμενο στο mount, οπότε οι χρήστες βλέπουν το κανονικό app.
function injectStaticBody(html, bodyHtml) {
  if (!bodyHtml) return html;
  return html.replace('<div id="root"></div>', `<div id="root"><main>\n${bodyHtml}\n</main></div>`);
}

// hreflang: η ελληνική (/beats/...) και η αγγλική (/en/beats/...) σελίδα δείχνουν η μία την άλλη.
function hreflang(html, elPath) {
  return html.replace('</head>', `  <link rel="alternate" hreflang="el" href="${SITE_URL}/${elPath}" />
  <link rel="alternate" hreflang="en" href="${SITE_URL}/en/${elPath}" />
  <link rel="alternate" hreflang="x-default" href="${SITE_URL}/${elPath}" />
</head>`);
}
// Πώς φαίνονται οι διαθέσεις του beats.json στα αγγλικά (ίδιο με src/data/vmtI18n.jsx).
const MOOD_EN = { 'σκοτεινό': 'dark', 'συναισθηματικό': 'emotional', 'επιθετικό': 'aggressive', 'καλοκαιρινό': 'summer', 'για χορό': 'dance' };

// 3. Helper συνάρτηση για να αντικαθιστά τα Meta Tags
function injectMetaTags(htmlTemplate, { title, description, urlPath, imageUrl, postData, releaseData, podcastData }) {
  let html = htmlTemplate;

  // Αντικατάσταση Title
  html = html.replace(/<title>.*?<\/title>/, `<title>${title}</title>`);
  html = html.replace(/<meta property="og:title" content=".*?" \/>/, `<meta property="og:title" content="${title}" />`);
  html = html.replace(/<meta name="twitter:title" content=".*?" \/>/, `<meta name="twitter:title" content="${title}" />`);

  // Αντικατάσταση Description
  html = html.replace(/<meta name="description" content=".*?" \/>/, `<meta name="description" content="${description}" />`);
  html = html.replace(/<meta property="og:description" content=".*?" \/>/, `<meta property="og:description" content="${description}" />`);
  html = html.replace(/<meta name="twitter:description" content=".*?" \/>/, `<meta name="twitter:description" content="${description}" />`);

  // Αντικατάσταση Image (Αν έχει συγκεκριμένο το post, αλλιώς default)
  const finalImage = abs(imageUrl || DEFAULT_IMAGE);
  // Οι διαστάσεις 1200x630 ισχύουν μόνο για την default εικόνα
  if (imageUrl && imageUrl !== DEFAULT_IMAGE) html = html.replace(/\s*<meta property="og:image:(width|height)" content="\d+" \/>/g, '');
  html = html.replace(/<meta property="og:image" content=".*?" \/>/, `<meta property="og:image" content="${finalImage}" />`);
  html = html.replace(/<meta name="twitter:image" content=".*?" \/>/, `<meta name="twitter:image" content="${finalImage}" />`);

  // Προσθήκη Canonical / URL στο Open Graph (προαιρετικό αλλά καλό για SEO)
  const fullUrl = `${SITE_URL}/${urlPath}`;
  if (!html.includes('<meta property="og:url"')) {
      html = html.replace('</head>', `  <meta property="og:url" content="${fullUrl}" />\n  </head>`);
  }
  if (!html.includes('rel="canonical"')) {
      html = html.replace('</head>', `  <link rel="canonical" href="${fullUrl}" />\n  </head>`);
  }

  // Breadcrumb σε κάθε σελίδα δεύτερου επιπέδου
  const parts = String(urlPath || '').split('/').filter(Boolean);
  if (parts.length === 2 && parts[0] !== 'en') {
    const SECTION = { blog: 'Journal', releases: 'Releases', podcasts: 'Podcast' };
    const bc = breadcrumb([['Αρχική', '/'], [SECTION[parts[0]] || parts[0], `/${parts[0]}`], [title.split(' | ')[0].split(' - ')[0], `/${urlPath}`]]);
    html = html.replace('</head>', `  <script type="application/ld+json">${JSON.stringify(bc)}</script>\n</head>`);
  }

  // Αν πρόκειται για Blog Post, προσθέτουμε Article JSON-LD Schema
  if (postData) {
    const articleSchema = {
      "@context": "https://schema.org",
      "@type": "Article",
      "headline": postData.title,
      "image": [imageUrl || DEFAULT_IMAGE],
      "datePublished": postData.date,
      "author": [{
        "@type": "Person",
        "name": postData.author || "Black Vybez",
        "url": "https://blackvybez.gr"
      }]
    };
    html = html.replace('</head>', `  <script type="application/ld+json">\n${JSON.stringify(articleSchema, null, 2)}\n  </script>\n</head>`);
  }

  // Αν πρόκειται για Release, προσθέτουμε MusicAlbum JSON-LD Schema
  if (releaseData) {
    const musicSchema = {
      "@context": "https://schema.org",
      "@type": releaseData.type === 'Single' ? "MusicRelease" : "MusicAlbum",
      "name": releaseData.title,
      "image": imageUrl || DEFAULT_IMAGE,
      "byArtist": {
        "@type": "MusicGroup",
        "name": "Black Vybez"
      },
      "datePublished": releaseData.date || "2026",
      "url": fullUrl
    };
    html = html.replace('</head>', `  <script type="application/ld+json">\n${JSON.stringify(musicSchema, null, 2)}\n  </script>\n</head>`);
  }

  // Αν πρόκειται για Podcast, προσθέτουμε PodcastEpisode JSON-LD Schema
  if (podcastData) {
    const podcastSchema = {
      "@context": "https://schema.org",
      "@type": "PodcastEpisode",
      "name": podcastData.title,
      "description": podcastData.description,
      "datePublished": podcastData.date,
      "episodeNumber": podcastData.episode,
      "partOfSeries": {
        "@type": "PodcastSeries",
        "name": "Μπαμπάς των 2 & Rapper",
        "url": "https://blackvybez.gr/podcasts"
      },
      "creator": {
        "@type": "Person",
        "name": "Black Vybez (Θοδωρής Παρασχάκης)",
        "url": "https://blackvybez.gr/bio"
      }
    };
    html = html.replace('</head>', `  <script type="application/ld+json">\n${JSON.stringify(podcastSchema, null, 2)}\n  </script>\n</head>`);
  }

  return html;
}

async function generatePages() {
  console.log('Ξεκινάει η δημιουργία SEO HTML σελίδων (SSG)...');

  if (!fs.existsSync(INDEX_HTML_PATH)) {
    console.error('Δεν βρέθηκε το dist/index.html. Έτρεξες `npm run build` πρώτα;');
    process.exit(1);
  }

  const baseHtml = fs.readFileSync(INDEX_HTML_PATH, 'utf-8');

  // Φόρτωση όλων των data για τα static bodies
  const readJson = (p) => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf-8')) : null);
  const blogData = readJson(BLOG_JSON_PATH) || { posts: [] };
  const releasesFile = readJson(RELEASES_JSON_PATH) || { releases: [], upcoming: [] };
  const podcastsFile = readJson(PODCASTS_JSON_PATH) || { podcasts: [] };
  const bioData = readJson(path.resolve(__dirname, 'src/data/bio.json'));
  const beatsFile = readJson(path.resolve(__dirname, 'src/data/beats.json')) || { beatslist: [] };
  const pressFile = readJson(path.resolve(__dirname, 'src/data/press.json')) || { articles: [] };
  const liveReleases = releasesFile.releases || [];

  const releaseListHtml = liveReleases
    .map((r) => `<li><a href="/releases/${r.slug}">${esc(r.title)}</a>${r.tag ? `, ${esc(r.tag)}` : ''}</li>`)
    .join('\n');
  const blogListHtml = blogData.posts
    .map((p) => `<li><a href="/blog/${p.slug}">${esc(p.title)}</a>, ${esc(p.excerpt || '')}</li>`)
    .join('\n');
  const podcastListHtml = (podcastsFile.podcasts || [])
    .map((p) => `<li><a href="/podcasts/${p.slug}">${esc(p.title)}</a></li>`)
    .join('\n');

  // Static body ανά route (πραγματικό κείμενο για no-JS crawlers)
  const staticBodies = {
    beats: `<h1>VMT Beats | vybezmadethis</h1>
<p>Beats από τον παραγωγό vybezmadethis, The Robe Producer, για ελληνικό rap, trap και drill. Άδειες MP3 19,99€, WAV 24,99€, Stems 49,99€, με άμεση λήψη χωρίς tag.</p>
<ul>${beatsFile.beatslist.map((b) => { const t = [...(b.tags || []), ...(b.mood || [])]; return `<li><strong>${esc(b.title)}</strong>${b.bpm ? `, ${esc(b.bpm)} BPM` : ''}${b.key ? `, ${esc(b.key)}` : ''}${t.length ? `, ${t.map(esc).join(', ')} beat` : ''}</li>`; }).join('\n')}</ul>
<p><a href="/beats/oroi">Όροι, άδειες και απόρρητο</a></p>`,
    releases: `<h1>Releases | Black Vybez</h1>
<p>Όλες οι επίσημες κυκλοφορίες του Black Vybez. Singles και το επερχόμενο album ΠΑΛΙΡΡΟΙΑ.</p>
<ul>${releaseListHtml}</ul>`,
    podcasts: `<h1>Podcast, Μπαμπάς των 2 &amp; Rapper</h1>
<p>Το podcast του Black Vybez για τη ΔΕΠΥ, την πατρότητα και τη μουσική.</p>
<ul>${podcastListHtml}</ul>`,
    press: `<h1>Press &amp; Media | Black Vybez</h1>
<ul>${pressFile.articles.map((a) => `<li>${esc(a.title)} (${esc(a.source)})</li>`).join('\n')}</ul>`,
    bio: `<h1>${esc(bioData?.title || 'Βιογραφία, Black Vybez')}</h1>
${mdToHtml(bioData?.content || '')}`,
    store: `<h1>Store | Black Vybez</h1><p>Επίσημο merchandise Black Vybez. Coming soon.</p>`,
    links: `<h1>Black Vybez Links</h1>
<ul>
<li><a href="https://open.spotify.com/artist/6I1CYhPF8JMoaCh2zIeGe3">Spotify</a></li>
<li><a href="https://music.apple.com/gr/artist/black-vybez/1510069891">Apple Music</a></li>
<li><a href="https://www.youtube.com/@BlackVybezwiththeflow">YouTube</a></li>
<li><a href="/releases">Κυκλοφορίες</a></li>
<li><a href="/beats">Beats</a></li>
</ul>`,
    blog: `<h1>Journal | Black Vybez</h1>
<p>Σκέψεις για τη μουσική, τη νευροδιαφορετικότητα και τη ζωή πίσω από τα beats.</p>
<ul>${blogListHtml}</ul>`,
    'kathe-stream-metraei': `<h1>Κάθε stream μετράει</h1>
<p>Όλα τα έσοδα από τα streams του Black Vybez στο Spotify πάνε σε φιλανθρωπικό σκοπό. Εσύ ακούς μουσική όπως πάντα, κάποιος άλλος παίρνει βοήθεια.</p>
<ul>
<li><a href="https://open.spotify.com/artist/6I1CYhPF8JMoaCh2zIeGe3">Άκου στο Spotify</a></li>
<li><a href="/releases">Όλες οι κυκλοφορίες</a></li>
<li><a href="/blog/kathe-stream-metraei">Γιατί το κάνω</a></li>
</ul>`
  };

  const homeBody = `<h1>Black Vybez, Vybezmadethis</h1>
<p>Ο Black Vybez (Θοδωρής Παρασχάκης) είναι Έλληνας rapper, μουσικός παραγωγός και τραγουδοποιός που ζει στην Αθήνα. Δημιουργεί beats, κυκλοφορεί μουσική και μιλάει για τη νευροδιαφορετικότητα (ΔΕΠΥ) μέσα από το podcast «Μπαμπάς των 2 &amp; Rapper». Μουσική για κάθε διαφορετικό μυαλό.</p>
<ul>
<li><a href="/releases">Releases</a></li>
<li><a href="/beats">Beats store</a></li>
<li><a href="/blog">Journal</a></li>
<li><a href="/podcasts">Podcast</a></li>
<li><a href="/bio">Βιογραφία</a></li>
</ul>
<h2>Τελευταίες κυκλοφορίες</h2>
<ul>${[...liveReleases].sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))).slice(0, 4).map((r) => `<li><a href="/releases/${r.slug}">${esc(r.title)}</a>${r.artists ? `, ${esc(Array.isArray(r.artists) ? r.artists.join(', ') : r.artists)}` : ''}</li>`).join('\n')}</ul>
<h2>Beats για ελληνικό rap και trap</h2>
<p>Beats από τον vybezmadethis για Έλληνες rappers: trap, drill, afro και dancehall. MP3 19,99€, WAV 24,99€, stems 49,99€, με άμεση λήψη χωρίς tag.</p>
<ul>${beatsFile.beatslist.slice(0, 6).map((b) => `<li><a href="/beats">${esc(b.title)}</a>${b.bpm ? `, ${esc(b.bpm)} BPM` : ''}${b.key ? `, ${esc(b.key)}` : ''}</li>`).join('\n')}</ul>
<h2>Από το Journal</h2>
<ul>${blogData.posts.slice(0, 3).map((p) => `<li><a href="/blog/${p.slug}">${esc(p.title)}</a></li>`).join('\n')}</ul>`;

  // Ομάδα: canonical/og:url + static body στην ίδια την αρχική σελίδα
  const homeHtml = injectStaticBody(injectMetaTags(baseHtml, {
    title: 'Black Vybez | Beats, Releases & Vybezverse',
    description: 'Black Vybez (Vybezmadethis), producer που ζει στην Αθήνα. Άκου beats, releases, podcasts και γίνε μέλος του Vybezverse. Μουσική για κάθε διαφορετικό μυαλό.',
    urlPath: ''
  }), homeBody);
  fs.writeFileSync(INDEX_HTML_PATH, homeHtml);
  console.log('✅ Ενημερώθηκε: / (canonical + static body)');

  // Α. Στατικές Σελίδες
  for (const route of staticRoutes) {
    // Generate e.g. dist/blog.html instead of dist/blog/index.html
    const filePath = path.join(DIST_DIR, `${route.path}.html`);
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    let htmlContent = injectStaticBody(injectMetaTags(baseHtml, {
      title: route.title,
      description: route.description,
      urlPath: route.path
    }), staticBodies[route.path]);
    if (route.schema === 'beats') {
      const list = {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        itemListElement: beatsFile.beatslist.filter((b) => b.status !== 'sold').map((b, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          item: {
            '@type': 'Product',
            name: `${b.title} (beat)`,
            image: abs(b.cover),
            description: `${[...(b.tags || []), ...(b.mood || [])].join(', ')} beat ${b.bpm || ''} BPM ${b.key || ''} από τον παραγωγό vybezmadethis.`.replace(/\s+/g, ' ').trim(),
            keywords: [...(b.tags || []), ...(b.mood || []), 'beat', 'instrumental', `${b.bpm} bpm`].join(', '),
            category: (b.tags || [])[0] || 'beat',
            brand: { '@type': 'Brand', name: 'vybezmadethis' },
            offers: { '@type': 'AggregateOffer', priceCurrency: 'EUR', lowPrice: '19.99', highPrice: '49.99', offerCount: 3, availability: 'https://schema.org/InStock', url: `${SITE_URL}/beats` }
          }
        }))
      };
      htmlContent = htmlContent.replace('</head>', `  <script type="application/ld+json">${JSON.stringify(list)}</script>\n</head>`);
      htmlContent = hreflang(htmlContent, 'beats');
    }
    if (route.path === 'beats/links') htmlContent = hreflang(htmlContent, route.path);
    fs.writeFileSync(filePath, htmlContent);
    console.log(`✅ Δημιουργήθηκε: /${route.path}`);
  }

  // Α2. Μία σελίδα ανά beat: /beats/<slug>
  const beatSlug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  for (const b of beatsFile.beatslist.filter((x) => x.status !== 'sold')) {
    const slug = beatSlug(b.title);
    const t = [...(b.tags || []), ...(b.mood || [])];
    const style = b.category || (b.tags || [])[0] || 'beat';
    const title = `${b.title}, ${style} beat ${b.bpm} BPM | vybezmadethis`;
    const description = `${b.title}: ${t.join(', ')} beat στα ${b.bpm} BPM σε ${b.key}, από τον παραγωγό vybezmadethis. Άκου το, γράψε πάνω του και πάρ' το από ${b.tier === 'archive' ? '14,99' : '19,99'}€ με άμεση λήψη.`;
    let html = injectStaticBody(injectMetaTags(baseHtml, { title, description, urlPath: `beats/${slug}`, imageUrl: b.cover }),
      `<h1>${esc(b.title)}</h1>
<p>${esc(t.join(', '))} beat, ${esc(b.bpm)} BPM, ${esc(b.key)}. Παραγωγή vybezmadethis.</p>
<p>Άδειες: ${b.tier === 'archive' ? 'MP3 14,99€, WAV 17,99€' : `MP3 19,99€, WAV 24,99€${b.files?.stems ? ', Stems 49,99€' : ''}`}. Άμεση λήψη χωρίς tag.</p>
<p><a href="/beats">Όλα τα beats</a> · <a href="/beats/oroi">Όροι και άδειες</a></p>`);
    const product = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: `${b.title} (beat)`,
      image: abs(b.cover),
      description,
      keywords: [...t, 'beat', 'instrumental', `${b.bpm} bpm`].join(', '),
      category: style,
      brand: { '@type': 'Brand', name: 'vybezmadethis' },
      offers: { '@type': 'AggregateOffer', priceCurrency: 'EUR', lowPrice: b.tier === 'archive' ? '14.99' : '19.99', highPrice: b.tier === 'archive' ? '17.99' : (b.files?.stems ? '49.99' : '24.99'), offerCount: b.files?.stems ? 3 : 2, availability: 'https://schema.org/InStock', url: `${SITE_URL}/beats/${slug}` },
    };
    html = html.replace('</head>', `  <script type="application/ld+json">${JSON.stringify(product)}</script>\n</head>`);
    html = hreflang(html, `beats/${slug}`);
    const fp = path.join(DIST_DIR, 'beats', `${slug}.html`);
    fs.mkdirSync(path.dirname(fp), { recursive: true });
    fs.writeFileSync(fp, html);
    console.log(`✅ Δημιουργήθηκε: /beats/${slug}`);
  }

  // Α3. Αγγλικό beat store: /en/beats και /en/beats/<slug>
  const toEn = (h) => h.replace('<html lang="el">', '<html lang="en">').replace('content="el_GR"', 'content="en_US"');
  const moodsEn = (b) => [...(b.tags || []), ...(b.mood || []).map((m) => MOOD_EN[m] || m)];
  {
    let html = toEn(injectStaticBody(injectMetaTags(baseHtml, {
      title: 'Rap and trap beats | vybezmadethis',
      description: 'Beats by producer vybezmadethis. Listen, record your voice over them and get them from €19.99 with instant download. MP3, WAV and stems.',
      urlPath: 'en/beats'
    }), `<h1>VMT Beats | vybezmadethis</h1>
<p>Beats by producer vybezmadethis, The Robe Producer. Licenses: MP3 €19.99, WAV €24.99, Stems €49.99, instant untagged download.</p>
<ul>${beatsFile.beatslist.map((b) => { const t = moodsEn(b); return `<li><a href="/en/beats/${beatSlug(b.title)}">${esc(b.title)}</a>${b.bpm ? `, ${esc(b.bpm)} BPM` : ''}${b.key ? `, ${esc(b.key)}` : ''}${t.length ? `, ${t.map(esc).join(', ')} beat` : ''}</li>`; }).join('\n')}</ul>
<p><a href="/beats">Ελληνικά</a> · <a href="/beats/oroi">Terms and licenses (in Greek)</a></p>`));
    html = hreflang(html, 'beats');
    const fp = path.join(DIST_DIR, 'en', 'beats.html');
    fs.mkdirSync(path.dirname(fp), { recursive: true });
    fs.writeFileSync(fp, html);
    console.log('✅ Δημιουργήθηκε: /en/beats');
    // Η σελίδα για το link στο bio, στα αγγλικά
    const links = hreflang(toEn(injectMetaTags(baseHtml, {
      title: 'Play the beats | vybezmadethis',
      description: 'Play with the beat before you get it. Turn its channels on and off, free, on your phone.',
      urlPath: 'en/beats/links'
    })), 'beats/links');
    fs.mkdirSync(path.join(DIST_DIR, 'en', 'beats'), { recursive: true });
    fs.writeFileSync(path.join(DIST_DIR, 'en', 'beats', 'links.html'), links);
    console.log('✅ Δημιουργήθηκε: /en/beats/links');
  }
  for (const b of beatsFile.beatslist.filter((x) => x.status !== 'sold')) {
    const slug = beatSlug(b.title);
    const t = moodsEn(b);
    const style = b.category || (b.tags || [])[0] || 'beat';
    const archive = b.tier === 'archive';
    const title = `${b.title}, ${style} type beat ${b.bpm} BPM | vybezmadethis`;
    const description = `${b.title}: ${t.join(', ')} beat at ${b.bpm} BPM in ${b.key}, by producer vybezmadethis. Listen, record over it and get it from €${archive ? '14.99' : '19.99'} with instant download.`;
    let html = toEn(injectStaticBody(injectMetaTags(baseHtml, { title, description, urlPath: `en/beats/${slug}`, imageUrl: b.cover }),
      `<h1>${esc(b.title)}</h1>
<p>${esc(t.join(', '))} beat, ${esc(b.bpm)} BPM, ${esc(b.key)}. Produced by vybezmadethis.</p>
<p>Licenses: ${archive ? 'MP3 €14.99, WAV €17.99' : `MP3 €19.99, WAV €24.99${b.files?.stems ? ', Stems €49.99' : ''}`}. Instant untagged download.</p>
<p><a href="/en/beats">All beats</a> · <a href="/beats/${slug}">Ελληνικά</a> · <a href="/beats/oroi">Terms and licenses (in Greek)</a></p>`));
    const product = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: `${b.title} (beat)`,
      image: abs(b.cover),
      description,
      keywords: [...t, 'beat', 'type beat', 'instrumental', `${b.bpm} bpm`].join(', '),
      category: style,
      brand: { '@type': 'Brand', name: 'vybezmadethis' },
      offers: { '@type': 'AggregateOffer', priceCurrency: 'EUR', lowPrice: archive ? '14.99' : '19.99', highPrice: archive ? '17.99' : (b.files?.stems ? '49.99' : '24.99'), offerCount: b.files?.stems ? 3 : 2, availability: 'https://schema.org/InStock', url: `${SITE_URL}/en/beats/${slug}` },
    };
    html = html.replace('</head>', `  <script type="application/ld+json">${JSON.stringify(product)}</script>\n</head>`);
    html = hreflang(html, `beats/${slug}`);
    const fp = path.join(DIST_DIR, 'en', 'beats', `${slug}.html`);
    fs.mkdirSync(path.dirname(fp), { recursive: true });
    fs.writeFileSync(fp, html);
    console.log(`✅ Δημιουργήθηκε: /en/beats/${slug}`);
  }

  // Β. Δυναμικές Σελίδες (Blog Posts)
  for (const post of blogData.posts) {
    if (!post.slug) continue;

    const filePath = path.join(DIST_DIR, 'blog', `${post.slug}.html`);
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    // Καθαρισμός HTML tags από το excerpt (αν υπάρχουν) για το meta description
    const cleanExcerpt = post.excerpt ? post.excerpt.replace(/<[^>]+>/g, '').substring(0, 155) : 'Διαβάστε το νέο άρθρο στο blog του Black Vybez.';

    const postBody = `<article><h1>${esc(post.title)}</h1>
<p>${esc(post.date)}${post.tag ? ` · ${esc(post.tag)}` : ''}${post.author ? ` · ${esc(post.author)}` : ''}</p>
${mdToHtml(post.content)}</article>`;

    const htmlContent = injectStaticBody(injectMetaTags(baseHtml, {
      title: `${post.title} | Black Vybez Blog`,
      description: cleanExcerpt,
      urlPath: `blog/${post.slug}`,
      imageUrl: post.cover || DEFAULT_IMAGE,
      postData: post
    }), postBody);
    fs.writeFileSync(filePath, htmlContent);
    console.log(`✅ Δημιουργήθηκε: /blog/${post.slug}`);
  }

  // Γ. Δυναμικές Σελίδες (Releases)
  {
    const allReleases = [...liveReleases, ...(releasesFile.upcoming || [])];

    for (const release of allReleases) {
      if (!release.slug) continue;

      const filePath = path.join(DIST_DIR, 'releases', `${release.slug}.html`);
      const dir = path.dirname(filePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

      const relLinks = [
        release.spotify ? `<li><a href="${release.spotify}">Spotify</a></li>` : '',
        release.apple ? `<li><a href="${release.apple}">Apple Music</a></li>` : '',
        release.youtube ? `<li><a href="${release.youtube}">YouTube</a></li>` : ''
      ].filter(Boolean).join('\n');
      const releaseBody = `<article><h1>${esc(release.title)}, Black Vybez</h1>
<p>${esc(release.type || 'Single')}${release.tag ? ` · ${esc(release.tag)}` : ''}${release.date ? ` · ${esc(release.date)}` : ''}</p>
<p>${esc(release.description || '')}</p>
${relLinks ? `<ul>${relLinks}</ul>` : ''}
${release.comingSoon ? '<p>Έρχεται σύντομα.</p>' : `<p><a href="/releases">Αγόρασε το στη σελίδα Releases${release.price ? ` (${esc(release.price)})` : ''}</a></p>`}</article>`;

      const htmlContent = injectStaticBody(injectMetaTags(baseHtml, {
        title: `${release.title} - Black Vybez | Release`,
        description: release.description || `Ακούστε το ${release.title} από τον Black Vybez.`,
        urlPath: `releases/${release.slug}`,
        imageUrl: release.cover || DEFAULT_IMAGE,
        releaseData: release
      }), releaseBody);
      fs.writeFileSync(filePath, htmlContent);
      console.log(`✅ Δημιουργήθηκε: /releases/${release.slug}`);
    }
  }

  // Δ. Δυναμικές Σελίδες (Podcasts)
  if (fs.existsSync(PODCASTS_JSON_PATH)) {
    const podcastsFile = JSON.parse(fs.readFileSync(PODCASTS_JSON_PATH, 'utf-8'));
    
    for (const podcast of podcastsFile.podcasts || []) {
      if (!podcast.slug) continue;
      
      const filePath = path.join(DIST_DIR, 'podcasts', `${podcast.slug}.html`);
      const dir = path.dirname(filePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

      // We'll create a minimal podcastData object to trigger JSON-LD in injectMetaTags
      const podcastDataObj = {
        title: podcast.title,
        description: podcast.description,
        date: podcast.date,
        episode: podcast.episode,
        season: podcast.season
      };

      const podcastBody = `<article><h1>${esc(podcast.title)}, Μπαμπάς των 2 &amp; Rapper</h1>
<p>${esc(podcast.date || '')}${podcast.episode ? ` · Επεισόδιο ${esc(podcast.episode)}` : ''}</p>
<p>${esc(podcast.description || '')}</p>
<p><a href="/podcasts">Όλα τα επεισόδια</a></p></article>`;

      const htmlContent = injectStaticBody(injectMetaTags(baseHtml, {
        title: `${podcast.title} | Black Vybez Podcast`,
        description: podcast.description || `Ακούστε το επεισόδιο ${podcast.title} από το podcast του Black Vybez.`,
        urlPath: `podcasts/${podcast.slug}`,
        imageUrl: DEFAULT_IMAGE,
        podcastData: podcastDataObj
      }), podcastBody);
      fs.writeFileSync(filePath, htmlContent);
      console.log(`✅ Δημιουργήθηκε: /podcasts/${podcast.slug}`);
    }
  }

  generateSitemap();
  generateRss(blogData.posts || []);

  console.log('✨ Η παραγωγή SEO σελίδων ολοκληρώθηκε!');
}

function generateSitemap() {
  const today = new Date().toISOString().slice(0, 10);
  const urls = [{ loc: `${SITE_URL}/`, priority: '1.0' }];

  const priorities = { beats: '0.9', releases: '0.9', blog: '0.7' };
  for (const route of staticRoutes) {
    urls.push({ loc: `${SITE_URL}/${route.path}`, priority: priorities[route.path] || '0.6' });
  }
  const beatsForMap = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'src/data/beats.json'), 'utf-8'));
  for (const b of beatsForMap.beatslist.filter((x) => x.status !== 'sold')) {
    urls.push({ loc: `${SITE_URL}/beats/${b.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}`, priority: '0.8' });
  }
  // Αγγλικό beat store
  urls.push({ loc: `${SITE_URL}/en/beats`, priority: '0.8' });
  urls.push({ loc: `${SITE_URL}/en/beats/links`, priority: '0.6' });
  for (const b of beatsForMap.beatslist.filter((x) => x.status !== 'sold')) {
    urls.push({ loc: `${SITE_URL}/en/beats/${b.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}`, priority: '0.7' });
  }

  if (fs.existsSync(BLOG_JSON_PATH)) {
    const blogData = JSON.parse(fs.readFileSync(BLOG_JSON_PATH, 'utf-8'));
    for (const post of blogData.posts || []) {
      if (!post.slug) continue;
      urls.push({ loc: `${SITE_URL}/blog/${post.slug}`, lastmod: post.date, priority: '0.6' });
    }
  }

  if (fs.existsSync(RELEASES_JSON_PATH)) {
    const releasesFile = JSON.parse(fs.readFileSync(RELEASES_JSON_PATH, 'utf-8'));
    const allReleases = [...(releasesFile.releases || []), ...(releasesFile.upcoming || [])];
    for (const release of allReleases) {
      if (!release.slug) continue;
      urls.push({ loc: `${SITE_URL}/releases/${release.slug}`, lastmod: release.date, priority: '0.8' });
    }
  }

  if (fs.existsSync(PODCASTS_JSON_PATH)) {
    const podcastsFile = JSON.parse(fs.readFileSync(PODCASTS_JSON_PATH, 'utf-8'));
    for (const podcast of podcastsFile.podcasts || []) {
      if (!podcast.slug) continue;
      urls.push({ loc: `${SITE_URL}/podcasts/${podcast.slug}`, lastmod: podcast.date, priority: '0.5' });
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map(
      (u) => `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${u.lastmod || today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
    )
    .join('\n')}\n</urlset>\n`;

  fs.writeFileSync(SITEMAP_PATH, xml);
  console.log(`✅ sitemap.xml ενημερώθηκε (${urls.length} URLs)`);
}

// RSS του Journal, φτιάχνεται σε κάθε build
function generateRss(posts) {
  const items = posts.filter((p) => p.slug).map((p) => {
    const d = new Date(p.date);
    return `  <item>
    <title>${esc(p.title)}</title>
    <link>${SITE_URL}/blog/${p.slug}</link>
    <guid>${SITE_URL}/blog/${p.slug}</guid>
    ${isNaN(d) ? '' : `<pubDate>${d.toUTCString()}</pubDate>`}
    <description>${esc(String(p.excerpt || '').replace(/<[^>]+>/g, ''))}</description>
  </item>`;
  }).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>Black Vybez Journal</title>
  <link>${SITE_URL}/blog</link>
  <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
  <description>Σκέψεις για τη μουσική, τη νευροδιαφορετικότητα και τη ζωή πίσω από τα beats.</description>
  <language>el</language>
${items}
</channel>
</rss>
`;
  fs.writeFileSync(path.join(DIST_DIR, 'rss.xml'), xml);
  console.log(`✅ rss.xml (${posts.length} άρθρα)`);
}

generatePages().catch(console.error);
