import { useEffect, useState } from 'react';
import { subscriberOfferActive } from '../data/vmtPricing';

const KEY = 'vmt-offer';
export const readOffer = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } };
// Το κλειδί έρχεται από το link του email ή από το /subscribe μόλις γραφτεί κάποιος.
export const saveOffer = (k) => {
  if (!k) return;
  try { localStorage.setItem(KEY, k); } catch { /* ιδιωτική περιήγηση */ }
  window.dispatchEvent(new Event(KEY));
};

// { on, key }: on = ο επισκέπτης έχει έγκυρο κλειδί και η προσφορά τρέχει τώρα.
export default function useSubscriberOffer() {
  const [state, setState] = useState({ on: false, key: '' });
  useEffect(() => {
    if (!subscriberOfferActive()) return undefined;
    let dead = false;
    const check = async () => {
      const url = new URLSearchParams(window.location.search).get('offer') || '';
      const key = url || readOffer();
      if (!key) return;
      try {
        const d = await (await fetch(`/api/vmt-offer?k=${encodeURIComponent(key)}`)).json();
        if (dead || !d.ok) return;
        if (url) { try { localStorage.setItem(KEY, url); } catch { /* ιδιωτική περιήγηση */ } }
        setState({ on: true, key });
      } catch { /* χωρίς σύνδεση μένουν οι κανονικές τιμές */ }
    };
    check();
    window.addEventListener(KEY, check);
    return () => { dead = true; window.removeEventListener(KEY, check); };
  }, []);
  return state;
}
