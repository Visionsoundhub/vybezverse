import { isNewContact, sendListWelcome } from '../src/utils/welcomeMail.js';
import { whereFrom, placeContact } from '../src/utils/resendContact.js';
import { subscriberOfferActive } from '../src/data/vmtPricing';
import { offerKey } from '../src/utils/offerServer.js';
import { notifyNewSubscriber } from '../src/utils/notifySubscriber.js';
export async function onRequestPost(context) {
  try {
    const { env, request } = context;
    const resendApiKey = env.RESEND_API_KEY; // set as a Cloudflare Pages secret; no hardcoded fallback
    const audienceId = env.RESEND_AUDIENCE_ID || '66d1140c-d7df-4411-aae7-345d9d1432a1';

    // 1. Verify API key is configured
    if (!resendApiKey) {
      console.error('Resend API Key is missing.');
      return new Response(
        JSON.stringify({ error: 'Resend integration not configured on server.' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 2. Parse request body
    let body;
    try {
      body = await request.json();
    } catch (e) {
      return new Response(
        JSON.stringify({ error: 'Invalid JSON request body.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const { email, preference, source } = body;
    if (!email || !email.includes('@')) {
      return new Response(
        JSON.stringify({ error: 'A valid email address is required.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 3. Prepare Resend request
    const resendPayload = {
      email: email.trim(),
      audience_id: audienceId,
      first_name: preference || 'beats_and_songs',
      last_name: source || 'website',
      unsubscribed: false
    };

    // 4. Send to Resend Contacts API
    const fresh = await isNewContact(env, email.trim());
    const resRes = await fetch(`https://api.resend.com/audiences/${audienceId}/contacts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${resendApiKey}`,
      },
      body: JSON.stringify(resendPayload),
    });

    const resData = await resRes.json();

    if (!resRes.ok) {
      console.error('Resend API Error:', resData);
      return new Response(
        JSON.stringify({ error: resData.message || 'Error subscribing to Resend.' }),
        { status: resRes.status, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 4b. Ειδοποίηση στο support (μόνο για καινούριες εγγραφές, όχι δοκιμές)
    const where = whereFrom(request, body.lang);
    const placed = await placeContact(env, email.trim(), where);
    if (fresh) await sendListWelcome(env, email.trim(), where.lang, resData.id);
    if (source !== 'claude_test') await notifyNewSubscriber(env, email.trim(), source || 'website', where);

    // 5. Success response
    return new Response(
      JSON.stringify({ success: true, subscriber: resData, placed, offer: subscriberOfferActive() ? await offerKey(env) : undefined }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Unhandled subscribe function error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

// Έλεγχος υγείας για το Κέντρο (δεν γράφει τίποτα): υπάρχει κλειδί;
export async function onRequestGet({ env }) {
  return new Response(JSON.stringify({ ok: true, key: Boolean(env.RESEND_API_KEY) }), { headers: { 'Content-Type': 'application/json' } });
}
