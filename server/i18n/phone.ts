import { contentLang } from './content.js';

/**
 * The languages a phone line speaks to callers: the voicemail greeting, the recording notice and the few fixed lines
 * Twilio reads out. A sub-account picks one or more of them in the telephony settings (Canada: English + French,
 * US: English + Spanish); every text is then read once per language, in the order chosen, each with its own voice.
 *
 * Kept separate from the content language (PGHL_LANGUAGE): French is spoken here even though the web app has no
 * French catalogs yet, and a phone line may need two languages where the app uses one.
 */
export type PhoneLang = 'de' | 'en' | 'fr' | 'es';
export const PHONE_LANGS: PhoneLang[] = ['en', 'fr', 'es', 'de'];
export const isPhoneLang = (v: unknown): v is PhoneLang => typeof v === 'string' && (PHONE_LANGS as string[]).includes(v);

/**
 * Twilio <Say> voices (Amazon Polly standard voices, the same price tier for every language). French is Canadian
 * French, Spanish is US Spanish, which callers in North America understand best.
 */
export const PHONE_VOICES: Record<PhoneLang, { voice: string; language: string }> = {
  de: { voice: 'Polly.Vicki', language: 'de-DE' },
  en: { voice: 'Polly.Joanna', language: 'en-US' },
  fr: { voice: 'Polly.Chantal', language: 'fr-CA' },
  es: { voice: 'Polly.Lupe', language: 'es-US' },
};

/** The phone language when nothing is set: the server's content language. */
export const defaultPhoneLang = (): PhoneLang => contentLang();

/** The fixed texts read to callers, German as written in the code, with every phone language. */
const TEXTS: Record<string, Record<Exclude<PhoneLang, 'de'>, string>> = {
  'Hallo, Sie haben {{location.name}} erreicht. Gerade ist leider niemand erreichbar. Bitte hinterlassen Sie nach dem Signalton Ihren Namen und Ihre Nummer – wir rufen zurück.': {
    en: 'Hello, you have reached {{location.name}}. Unfortunately no one is available right now. Please leave your name and number after the tone and we will call you back.',
    fr: 'Bonjour, vous avez joint {{location.name}}. Personne n’est disponible pour le moment. Veuillez laisser votre nom et votre numéro de téléphone après le signal sonore, et nous vous rappellerons.',
    es: 'Hola, se ha comunicado con {{location.name}}. En este momento no hay nadie disponible. Por favor, deje su nombre y su número después del tono y le devolveremos la llamada.',
  },
  'Dieses Gespräch wird zur Qualitätssicherung aufgezeichnet. Wenn Sie damit nicht einverstanden sind, beenden Sie bitte jetzt das Gespräch.': {
    en: 'This call is recorded for quality assurance. If you do not agree, please end the call now.',
    fr: 'Cet appel est enregistré à des fins d’assurance qualité. Si vous n’y consentez pas, veuillez raccrocher maintenant.',
    es: 'Esta llamada se graba para garantizar la calidad del servicio. Si no está de acuerdo, por favor finalice la llamada ahora.',
  },
  'Bitte hinterlassen Sie nach dem Signalton Ihren Namen, Ihre Nummer und Ihr Anliegen – wir rufen zurück.': {
    en: 'Please leave your name, your number and the reason for your call after the tone, and we will call you back.',
    fr: 'Veuillez laisser votre nom, votre numéro de téléphone et l’objet de votre appel après le signal sonore, et nous vous rappellerons.',
    es: 'Por favor, deje su nombre, su número y el motivo de su llamada después del tono, y le devolveremos la llamada.',
  },
  'Wir haben keine Nachricht erhalten. Auf Wiederhören.': {
    en: 'We did not receive a message. Goodbye.',
    fr: 'Nous n’avons reçu aucun message. Au revoir.',
    es: 'No hemos recibido ningún mensaje. Adiós.',
  },
  'Diese Eingabe kenne ich nicht.': {
    en: 'Sorry, that is not a valid choice.',
    fr: 'Désolé, ce choix n’est pas valide.',
    es: 'Lo siento, esa opción no es válida.',
  },
  'Verbinde mit {name}.': {
    en: 'Connecting you to {name}.',
    fr: 'Connexion avec {name}.',
    es: 'Conectando con {name}.',
  },
  'Leider ist gerade niemand erreichbar. Bitte hinterlassen Sie nach dem Signalton eine Nachricht – wir rufen zurück.': {
    en: 'Unfortunately no one is available right now. Please leave a message after the tone and we will call you back.',
    fr: 'Personne n’est disponible pour le moment. Veuillez laisser un message après le signal sonore, et nous vous rappellerons.',
    es: 'En este momento no hay nadie disponible. Por favor, deje un mensaje después del tono y le devolveremos la llamada.',
  },
  'Sie sind der nächste Anrufer. Bitte bleiben Sie in der Leitung.': {
    en: 'You are next in line. Please stay on the line.',
    fr: 'Vous êtes le prochain appelant. Veuillez rester en ligne.',
    es: 'Usted es el siguiente en la fila. Por favor, permanezca en la línea.',
  },
  'Sie sind der {n}. Anrufer in der Warteschlange. Bitte bleiben Sie in der Leitung.': {
    en: 'You are number {n} in the queue. Please stay on the line.',
    fr: 'Vous êtes le {n}e appelant dans la file d’attente. Veuillez rester en ligne.',
    es: 'Usted es el número {n} en la fila. Por favor, permanezca en la línea.',
  },
  'Übergabe eines Anrufs von {who}.': {
    en: 'Transferred call from {who}.',
    fr: 'Transfert d’un appel de {who}.',
    es: 'Transferencia de una llamada de {who}.',
  },
  'Übergabe eines Anrufs an {who}.': {
    en: 'Transferred call to {who}.',
    fr: 'Transfert d’un appel à {who}.',
    es: 'Transferencia de una llamada a {who}.',
  },
  'einer unbekannten Nummer': {
    en: 'an unknown number',
    fr: 'un numéro inconnu',
    es: 'un número desconocido',
  },
  'Drücken Sie die 1, um das Gespräch anzunehmen.': {
    en: 'Press 1 to accept the call.',
    fr: 'Appuyez sur 1 pour prendre l’appel.',
    es: 'Pulse 1 para aceptar la llamada.',
  },
  'Es wurde keine Taste gedrückt. Auf Wiederhören.': {
    en: 'No key was pressed. Goodbye.',
    fr: 'Aucune touche n’a été enfoncée. Au revoir.',
    es: 'No se pulsó ninguna tecla. Adiós.',
  },
};

/** A fixed German phone text in one phone language (unknown texts stay as they are). `{name}` slots are filled. */
export function phoneText(de: string, lang: PhoneLang, vars: Record<string, string> = {}): string {
  const out = lang === 'de' ? de : (TEXTS[de]?.[lang] ?? de);
  return out.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? vars[k] : m));
}

/** The default text of every phone language, for the settings page (placeholders per language). */
export const phoneDefaults = (de: string): Record<PhoneLang, string> =>
  Object.fromEntries(PHONE_LANGS.map((l) => [l, phoneText(de, l)])) as Record<PhoneLang, string>;

/** A clean, de-duplicated language list (at most four); empty means "the default language". */
export function phoneLangList(v: unknown): PhoneLang[] {
  const raw = Array.isArray(v) ? v : String(v ?? '').split(/[,;\s]+/);
  const out: PhoneLang[] = [];
  for (const x of raw) {
    const l = String(x).trim().toLowerCase();
    if (isPhoneLang(l) && !out.includes(l)) out.push(l);
  }
  return out.slice(0, PHONE_LANGS.length);
}
