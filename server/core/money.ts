import { contentLang, type ContentLang } from '../i18n/content.js';

/**
 * Currency and country defaults for money and number formatting. Nothing is tied to the language alone:
 *
 * - `PGHL_CURRENCY` in `.env` is the installation's default currency (ISO 4217, default EUR), e.g. CAD or USD.
 * - `PGHL_REGION` is the installation's country for formats (ISO 3166 two letters, e.g. CA, US, DE). Unset, it follows
 *   the currency: CAD → CA, USD → US, GBP → GB, CHF → CH; EUR (or anything else) → the language's own default.
 * - Each sub-account can choose both in Settings > Company (`locations.settings.currency` / `.region`).
 * - The locale is language + country: English in Canada "$1,234.56", in the US "$1,234.56" for USD and "CA$1,234.56"
 *   for CAD; German "1.234,56 €" as before.
 */

/** Locale per content language when no country is set or derived (the format used before). */
const LOCALE: Record<ContentLang, string> = { de: 'de-DE', en: 'en-GB', es: 'es-ES' };
/** The country a currency implies when none is set. */
const CURRENCY_REGION: Record<string, string> = { CAD: 'CA', USD: 'US', GBP: 'GB', CHF: 'CH', AUD: 'AU', MXN: 'MX' };

/** A valid ISO 4217 code in capitals, or '' when the value is not one the runtime knows. */
export function currencyCode(v: unknown): string {
  const c = String(v ?? '').trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(c)) return '';
  try {
    new Intl.NumberFormat('en', { style: 'currency', currency: c });
    return c;
  } catch {
    return '';
  }
}

/** The installation's default currency: PGHL_CURRENCY, else EUR (as before). */
export function installCurrency(): string {
  const g = globalThis as { process?: { env?: Record<string, string | undefined> } };
  return currencyCode(g.process?.env?.PGHL_CURRENCY) || 'EUR';
}

/** A sub-account's default currency: its own setting, else the installation's. */
export function locationCurrency(loc: { settings?: Record<string, any> | null } | null | undefined): string {
  return currencyCode(loc?.settings?.currency) || installCurrency();
}

/** A two-letter country code in capitals, or '' when the value is not one. */
export function regionCode(v: unknown): string {
  const r = String(v ?? '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(r)) return '';
  try {
    return new Intl.Locale('en', { region: r }).region === r ? r : '';
  } catch {
    return '';
  }
}

/** The installation's country for formats: PGHL_REGION, else the one its currency implies, else '' (the language decides). */
export function installRegion(): string {
  const g = globalThis as { process?: { env?: Record<string, string | undefined> } };
  return regionCode(g.process?.env?.PGHL_REGION) || CURRENCY_REGION[installCurrency()] || '';
}

/** A sub-account's country for formats: its own setting, else PGHL_REGION, else the one its currency implies. */
export function locationRegion(loc: { settings?: Record<string, any> | null } | null | undefined): string {
  const g = globalThis as { process?: { env?: Record<string, string | undefined> } };
  return regionCode(loc?.settings?.region) || regionCode(g.process?.env?.PGHL_REGION) || CURRENCY_REGION[locationCurrency(loc)] || '';
}

/** The Intl locale for money: the content language in the installation's country ("en-CA", "en-US", "de-DE" …). */
export function moneyLocale(lang: ContentLang = contentLang(), region: string = installRegion()): string {
  return region ? `${lang}-${region}` : (LOCALE[lang] ?? 'de-DE');
}
