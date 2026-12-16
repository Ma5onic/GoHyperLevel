import { CONTENT_EN } from './content-en.js';
import { makeTranslator } from './translate.js';

/**
 * The language of content the server writes itself: the defaults a new sub-account starts with (pipeline, project,
 * help desk categories, team chat channel …) and the texts customers see until someone changes them (voicemail
 * greeting, live chat greeting, system mails, confirmation mails …).
 *
 * Set by `PGHL_LANGUAGE` in `.env` (de | en | es, default de). It is read when a default is used, so a restart picks
 * up a change; content already stored keeps its language (see `npm run content-lang` to rename untouched defaults).
 * Spanish has no own dictionary yet and falls back to English, which is closer than German for most readers.
 */
export type ContentLang = 'de' | 'en' | 'es';

export function contentLang(): ContentLang {
  // Also bundled into the web app (email-render.ts is shared): there the app's language (<html lang>) decides.
  const g = globalThis as { process?: { env?: Record<string, string | undefined> }; document?: { documentElement?: { lang?: string } } };
  const raw = g.process?.env ? g.process.env.PGHL_LANGUAGE : g.document?.documentElement?.lang;
  const v = String(raw ?? '').trim().toLowerCase().slice(0, 2);
  return v === 'en' || v === 'es' ? v : 'de';
}

const toEn = makeTranslator(CONTENT_EN);

/** A German default text in the content language (unknown texts stay as they are). */
export function ct(de: string, lang: ContentLang = contentLang()): string {
  return lang === 'de' ? de : toEn(de);
}

/** Every string inside a default value (object, array or string) in the content language. Keys stay as they are. */
export function ctDeep<T>(value: T, lang: ContentLang = contentLang()): T {
  if (lang === 'de') return value;
  const walk = (v: unknown): unknown => {
    if (typeof v === 'string') return toEn(v);
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    return v;
  };
  return walk(value) as T;
}

/**
 * A German default text with `{name}` slots in the content language, then the slots filled. For texts built with
 * values that may be German themselves (a contract's title, a person's name): the values never decide the language.
 */
export function ctf(de: string, vars: Record<string, string | number>, lang: ContentLang = contentLang()): string {
  return ct(de, lang).replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/**
 * The content language as a German word, for the AI prompts (they are written in German, the answer follows this):
 * "Antworte auf ${aiLang()}" → "Antworte auf Englisch" when PGHL_LANGUAGE=en.
 */
export function aiLang(lang: ContentLang = contentLang()): string {
  return lang === 'en' ? 'Englisch' : lang === 'es' ? 'Spanisch' : 'Deutsch';
}
