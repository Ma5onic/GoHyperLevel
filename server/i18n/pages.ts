import { CONTENT_EN } from './content-en.js';
import { contentLang, type ContentLang } from './content.js';
import { ERRORS_EN } from './errors-en.js';
import { translatePage, translateScript } from './page-translate.js';
import { PAGES_EN } from './pages-en.js';
import { makeTranslator } from './translate.js';

/** Server only (needs the error dictionary for field names): public pages in the content language. */
const pagesEn = makeTranslator({ ...ERRORS_EN, ...CONTENT_EN, ...PAGES_EN }, { values: 'any' });
/** Date and number locale of public pages in each content language (Canada first for English). */
const INTL: Record<ContentLang, string> = { de: 'de-DE', en: 'en-CA', es: 'es-ES' };

/** A finished public page (HTML) in the content language: see page-translate.ts. */
export function ctPage(html: string, lang: ContentLang = contentLang()): string {
  return lang === 'de' ? html : translatePage(html, pagesEn, { lang, intl: INTL[lang] });
}

/** A script served on its own (the live chat bubble on a customer's website) in the content language. */
export function ctScript(js: string, lang: ContentLang = contentLang()): string {
  return lang === 'de' ? js : translateScript(pagesEn, js, INTL[lang]);
}
