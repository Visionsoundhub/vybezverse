// Τρέχει πριν από κάθε σελίδα:
// 1. www.blackvybez.gr -> blackvybez.gr (301)
// 2. Beat store: όποιος μπαίνει από το εξωτερικό βλέπει αγγλικά (κανόνες στο src/utils/storeLang.js)
// 3. Άγνωστες διαδρομές παίρνουν status 404 (το React δείχνει τη σελίδα «δεν βρέθηκε»)
import { RENAMED } from '../src/data/vmtPricing';
import { storeTarget, isForeign, readCookie } from '../src/utils/storeLang';

const KNOWN = /^\/(?:|beats|store|gallery|podcasts|press|account|bio|links|releases|blog|privacy|kathe-stream-metraei)\/?$|^\/free(?:\/seegang)?\/?$|^(?:\/en)?\/beats\/[a-z0-9-]+\/?$|^\/en\/(?:beats|account)\/?$|^\/(?:podcasts|releases|blog|blogs)\/[^/]+\/?$|^\/(?:api|admin|auth)(?:\/|$)/;

export async function onRequest(ctx) {
  const url = new URL(ctx.request.url);
  if (url.hostname.startsWith('www.')) {
    url.hostname = url.hostname.slice(4);
    return Response.redirect(url.toString(), 301);
  }
  // Beat που άλλαξε όνομα (π.χ. ginzu → ginsu): τα παλιά links πάνε στο νέο, μαζί με τα ?from= τους
  const old = url.pathname.match(/^((?:\/en)?\/beats\/)([a-z0-9-]+)\/?$/);
  if (old && RENAMED[old[2]]) {
    url.pathname = old[1] + RENAMED[old[2]];
    return Response.redirect(url.toString(), 301);
  }
  const get = (h) => ctx.request.headers.get(h) || '';
  const page = ctx.request.method === 'GET' || ctx.request.method === 'HEAD';
  const foreign = page && isForeign({ country: ctx.request.cf?.country, languages: get('accept-language'), agent: get('user-agent') });
  const to = page && storeTarget({ path: url.pathname, search: url.search, choice: readCookie(get('cookie'), 'vmt_lang'), foreign });
  if (to) return new Response(null, { status: 302, headers: { Location: to + url.search, 'Cache-Control': 'private, no-store' } });
  let res = await ctx.next();
  // Μέσα στο site οι σελίδες αλλάζουν χωρίς τον server: το cookie λέει στο React τι δείχνει η χώρα.
  const auto = readCookie(get('cookie'), 'vmt_auto') === 'en';
  const isPage = res.status === 304 ? !/\.[a-z0-9]+$/i.test(url.pathname) : res.status === 200 && (res.headers.get('content-type') || '').includes('text/html');
  if (page && isPage && !/^\/(?:api|auth)\//.test(url.pathname) && foreign !== auto) {
    res = new Response(res.body, res);
    res.headers.append('Set-Cookie', `vmt_auto=${foreign ? 'en' : ''}; Path=/; SameSite=Lax; Secure${foreign ? '' : '; Max-Age=0'}`);
    res.headers.set('Cache-Control', 'private, no-cache');
  }
  const p = url.pathname;
  // Την ώρα που ανεβαίνει νέα έκδοση, ένα js/css μπορεί να μην έχει φτάσει ακόμα παντού και το Pages δίνει στη θέση του την αρχική (html, 200).
  // Αυτό έμενε στον browser σαν κανονικό αρχείο για έναν χρόνο. Τώρα παίρνει 404 χωρίς cache και η σελίδα ξαναδοκιμάζει μόνη της (index.html).
  if (p.startsWith('/assets/') && (res.headers.get('content-type') || '').includes('text/html')) {
    return new Response('not found', { status: 404, headers: { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' } });
  }
  if (res.status === 200 && !/\.[a-z0-9]+$/i.test(p) && !KNOWN.test(p) && (res.headers.get('content-type') || '').includes('text/html')) {
    return new Response(res.body, { status: 404, headers: res.headers });
  }
  return res;
}
