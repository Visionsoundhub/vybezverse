// Τρέχει πριν από κάθε σελίδα:
// 1. www.blackvybez.gr -> blackvybez.gr (301)
// 2. Άγνωστες διαδρομές παίρνουν status 404 (το React δείχνει τη σελίδα «δεν βρέθηκε»)
import { RENAMED } from '../src/data/vmtPricing';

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
  const res = await ctx.next();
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
