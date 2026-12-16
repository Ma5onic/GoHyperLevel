import type { IncomingMessage } from 'node:http';
import { ACTIVITY_EN } from './activity-en.js';
import { CONTENT_EN } from './content-en.js';
import { STORED_EN } from './stored-en.js';
import { templateLang } from './templates.js';
import { makeTranslator } from './translate.js';

/**
 * Texts the server stored in German (contact timeline, team inbox timeline) in the language of whoever reads them: the
 * web app's language (x-pghl-lang), else PGHL_LANGUAGE. The database keeps the German text; unknown texts stay as they are.
 */
const toEn = makeTranslator({ ...CONTENT_EN, ...ACTIVITY_EN, ...STORED_EN });

export function storedText(text: string, req: IncomingMessage | undefined): string {
  return typeof text === 'string' && templateLang(req) !== 'de' ? toEn(text) : text;
}

/** The given fields of each row (e.g. summary, body, name) for the reader; other fields untouched. */
export function storedRows<T extends Record<string, any>>(rows: T[], req: IncomingMessage | undefined, fields: (keyof T)[]): T[] {
  if (templateLang(req) === 'de') return rows;
  return rows.map((r) => {
    const out: Record<string, any> = { ...r };
    for (const f of fields) if (typeof out[f as string] === 'string') out[f as string] = toEn(out[f as string]);
    return out as T;
  });
}
