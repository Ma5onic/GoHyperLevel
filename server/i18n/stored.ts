import type { IncomingMessage } from 'node:http';
import { ACTIVITY_EN } from './activity-en.js';
import { CONTENT_EN } from './content-en.js';
import { ERRORS_EN } from './errors-en.js';
import { MESSAGES_EN } from './messages-en.js';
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

/**
 * Conversation messages for the reader. Only what the server wrote itself is translated: a call entry's subject and
 * body (channel "call"), the known system notes and the stored delivery error. What a contact or a team member wrote,
 * and what was sent to a contact, stays exactly as it was. Names and numbers inside are kept as they are.
 */
const toEnMsg = makeTranslator(MESSAGES_EN, { values: 'any' });
const toEnError = makeTranslator({ ...ERRORS_EN, ...MESSAGES_EN });
/** System notes the server writes into chats: the only non-call texts translated. */
const SYSTEM_NOTE = /^(Webinar-Frage: |Termin gewählt: )/;

export function storedMessages<T extends Record<string, any>>(rows: T[], req: IncomingMessage | undefined): T[] {
  if (templateLang(req) === 'de') return rows;
  return rows.map((r) => {
    const out: Record<string, any> = { ...r };
    const call = r.channel === 'call';
    for (const f of ['subject', 'body'] as const) {
      const v = out[f];
      if (typeof v !== 'string' || !v || !(call || SYSTEM_NOTE.test(v))) continue;
      // A failed call's body is the error; a transcription (the caller's own words) matches nothing and stays.
      const en = toEnMsg(v);
      out[f] = en !== v ? en : call && r.status === 'failed' ? toEnError(v) : v;
    }
    if (typeof out.error === 'string' && out.error) out.error = toEnError(out.error);
    return out as T;
  });
}

/** One preview line whose entry is a call (the server's own text). */
export const storedCallText = (text: string, req: IncomingMessage | undefined) => (typeof text === 'string' && text && templateLang(req) !== 'de' ? toEnMsg(text) : text);

/** The preview line of a conversation list row: translated when the last entry is one the server wrote (a call). */
export function storedPreview<T extends Record<string, any>>(rows: T[], req: IncomingMessage | undefined): T[] {
  if (templateLang(req) === 'de') return rows;
  return rows.map((r) => (r.last_channel === 'call' && typeof r.last_message === 'string' ? { ...r, last_message: toEnMsg(r.last_message) } : r));
}
