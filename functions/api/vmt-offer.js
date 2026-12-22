// GET /api/vmt-offer?k=…  → ισχύει το link της προσφοράς συνδρομητών; Το site δείχνει την τιμή, ο server την ξαναελέγχει στο checkout.
import { SUBSCRIBER_OFFER, subscriberOfferActive } from '../../src/data/vmtPricing';
import { validOffer } from '../../src/utils/offerServer';
import { json } from '../../src/utils/vmtServer';

export async function onRequestGet({ request, env }) {
  const ok = await validOffer(env, new URL(request.url).searchParams.get('k') || '');
  return json({ ok: ok && subscriberOfferActive(), soon: ok && new Date() < new Date(SUBSCRIBER_OFFER.start) });
}
