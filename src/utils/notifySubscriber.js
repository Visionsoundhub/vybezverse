// Ειδοποίηση στον Θοδωρή όταν γράφεται νέος συνδρομητής (newsletter, account, chatbot).
// Δεν σταματάει ποτέ την εγγραφή: αν αποτύχει, απλά γράφει στο log.
export async function notifyNewSubscriber(env, email, source, where = {}) {
  if (!env.RESEND_API_KEY) return;
  const when = new Date().toLocaleString('el-GR', { timeZone: 'Europe/Athens' });
  const safe = (s) => String(s || '').replace(/[<>&"]/g, '').slice(0, 120);
  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.RESEND_API_KEY}` },
      body: JSON.stringify({
        from: 'VMT Beats <beats@blackvybez.gr>',
        to: ['support@blackvybez.gr'],
        subject: `Νέος συνδρομητής: ${safe(email)}`,
        html: `<p>Νέος συνδρομητής στη λίστα email.</p><p><b>Email:</b> ${safe(email)}<br><b>Από:</b> ${safe(source)}<br><b>Χώρα:</b> ${safe(where.country) || 'άγνωστη'}<br><b>Λίστα:</b> ${where.lang === 'en' ? 'Εξωτερικό (English)' : 'Ελλάδα (ελληνικά)'}<br><b>Ώρα:</b> ${when}</p>`,
      }),
    });
  } catch (e) { console.error('notify failed', e); }
}
