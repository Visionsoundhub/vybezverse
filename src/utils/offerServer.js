// Προσφορά συνδρομητών, πλευρά server. Το κλειδί βγαίνει από secret του server και ΔΕΝ γράφεται στον κώδικα (το repo είναι δημόσιο).
// Μπαίνει στα links των email (?offer=…) και το δίνει το /subscribe σε όποιον γραφτεί όσο ισχύει η προσφορά.
import { SUBSCRIBER_OFFER } from '../data/vmtPricing';
import { sign } from './vmtServer';

export const offerKey = async (env) => (await sign(env.VMT_DOWNLOAD_SECRET, `offer|${SUBSCRIBER_OFFER.id}`)).slice(0, 16);

export async function validOffer(env, key) {
  if (typeof key !== 'string' || key.length !== 16) return false;
  const good = await offerKey(env);
  let diff = 0;
  for (let i = 0; i < 16; i++) diff |= good.charCodeAt(i) ^ key.charCodeAt(i);
  return diff === 0;
}
