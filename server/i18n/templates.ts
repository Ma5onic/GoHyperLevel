import type { IncomingMessage } from 'node:http';
import { CONTENT_EN } from './content-en.js';
import { contentLang, type ContentLang } from './content.js';
import { EMAIL_STARTERS_EN, TEMPLATES_EN } from './templates-en.js';
import { spokenOf } from './lang.js';
import { makeTranslator } from './translate.js';

/**
 * Template contents (website and funnel templates, the forms they create …) in the language of the person using them:
 * the web app's language (header x-pghl-lang), else the content language (PGHL_LANGUAGE). German stays as written.
 */
export function templateLang(req: IncomingMessage | undefined): ContentLang {
  // a language without its own texts here (French, Italian …) reads English, never German
  return spokenOf(req?.headers['x-pghl-lang']) ?? contentLang();
}

const toEn = makeTranslator({ ...CONTENT_EN, ...TEMPLATES_EN }, { values: 'any' });
const toEnEmail = makeTranslator({ ...CONTENT_EN, ...TEMPLATES_EN, ...EMAIL_STARTERS_EN }, { values: 'any' });

/** Every string inside a template (object, array or string) translated; keys and unknown texts stay as they are. */
export function ctTpl<T>(value: T, lang: ContentLang, scope: 'site' | 'email' = 'site'): T {
  if (lang === 'de') return value;
  const tr = scope === 'email' ? toEnEmail : toEn;
  const walk = (v: unknown): unknown => {
    if (typeof v === 'string') return tr(v);
    if (Array.isArray(v)) return v.map(walk);
    if (v instanceof Map) return new Map([...v].map(([k, x]) => [k, walk(x)]));
    if (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    return v;
  };
  return walk(value) as T;
}

/** Keys of a form field or form settings that hold names, ids or formulas (other fields refer to them), never shown text. */
const FORM_IDS = new Set(['id', 'name', 'key', 'field', 'goto', 'var', 'formula', 'tag', 'tags', 'type', 'op', 'redirect_url', 'product_id', 'preset']);

/**
 * A form template's fields or settings in the given language. Options are translated, and so are the answers that point at
 * them (jump and show_if values, the keys of a points map), so scoring and branching keep working; field names stay.
 */
export function ctForm<T>(value: T, lang: ContentLang): T {
  if (lang === 'de') return value;
  const walk = (v: unknown, key = ''): unknown => {
    if (FORM_IDS.has(key)) return v;
    if (typeof v === 'string') return toEn(v);
    if (Array.isArray(v)) return v.map((x) => walk(x));
    if (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) {
      return Object.fromEntries(Object.entries(v).map(([k, x]) => (key === 'points' ? [toEn(k), x] : [k, walk(x, k)])));
    }
    return v;
  };
  return walk(value) as T;
}
