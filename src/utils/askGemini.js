// Κοινή κλήση στο Gemini για τα bots (chat του site + Messenger/Instagram).
// Όταν η Google καταργεί μοντέλο, αλλάζει ΜΟΝΟ αυτή η λίστα. Το τελευταίο είναι alias: δείχνει πάντα το τρέχον Flash.
// Μοντέλα: https://ai.google.dev/gemini-api/docs/models
export const GEMINI_MODELS = ['gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-flash-latest'];

// Επιστρέφει { text, errors }. text = '' αν δεν απάντησε κανένα μοντέλο.
export async function askGemini(apiKey, { system, contents, timeoutMs = 15000 }) {
  const errors = [];
  for (const model of GEMINI_MODELS) {
    // Δίχως timeout, ένα κολλημένο upstream αφήνει το bot μόνιμα σε "typing".
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents,
          // Το όριο μετράει και τη «σκέψη» του μοντέλου, γι' αυτό είναι μεγαλύτερο από την απάντηση που θέλουμε.
          generationConfig: { maxOutputTokens: 4000, temperature: 0.7 },
        }),
        signal: controller.signal,
      });
      const data = await res.json();
      const text = (data.candidates?.[0]?.content?.parts || []).filter((p) => p.text && !p.thought).map((p) => p.text).join('').trim();
      if (res.ok && text) return { text, model, errors };
      errors.push(`${model}: ${res.ok ? `κενό (${data.candidates?.[0]?.finishReason || '?'})` : `${res.status} ${data.error?.status || ''}`}`);
    } catch (e) {
      errors.push(`${model}: ${e.name}`);
    } finally {
      clearTimeout(timer);
    }
  }
  console.error('Gemini failed:', errors.join(' | '));
  return { text: '', errors };
}
