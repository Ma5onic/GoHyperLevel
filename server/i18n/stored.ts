import type { IncomingMessage } from 'node:http';
import { ACTIVITY_EN } from './activity-en.js';
import { CONTENT_EN } from './content-en.js';
import { ERRORS_EN } from './errors-en.js';
import { MESSAGES_EN } from './messages-en.js';
import { STORED_EN } from './stored-en.js';
import { templateLang } from './templates.js';
import { makeTranslator } from './translate.js';
import { dataText, localizeErrors, type DataLang } from './data.js';
import { CALLS_TEXTS } from './data/calls.js';
import { UI_INTL } from './lang.js';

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

// --- upstream (PR 70): dates and server messages inside stored texts ---
/**
 * What the texts stored in German have in common – a workflow's run log (workflow-log.ts) and a contact's history (activity-log.ts):
 * the dates and the messages of the server inside them.
 */

const DAYS = '(?:Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag)';
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
/** "Donnerstag, 5. November 2026 um 19:00 MEZ" (whenText, services/webinar-store.ts) */
const LONG = new RegExp(`${DAYS}, (\\d{1,2})\\. (${MONTHS.join('|')}) (\\d{4}) um (\\d{2}:\\d{2}) (\\S+)$`);
/** "Do., 05.11.2026, 19:00" (formatInTz, core/time.ts), "05.11.2026" (deDate, services/creator-kit.ts) */
const SHORT = /(?:(?:Mo|Di|Mi|Do|Fr|Sa|So)\.?, )?\b(\d{2})\.(\d{2})\.(\d{4})(?:, (\d{2}:\d{2}))?$/;
const ZONES: Record<string, string> = { MEZ: 'CET', MESZ: 'CEST', WEZ: 'WET', WESZ: 'WEST', OEZ: 'EET', OESZ: 'EEST' };

function dayText(lang: DataLang, [year, month, day]: number[], style: 'long' | 'short', weekday: boolean): string {
  return new Intl.DateTimeFormat(UI_INTL[lang], { timeZone: 'UTC', ...(weekday ? { weekday: style } : {}), day: 'numeric', month: style, year: 'numeric' }).format(Date.UTC(year, month - 1, day));
}

/** The date at the end of a text, as the app's language writes it. */
export function dateText(text: string, lang: DataLang): string {
  return text
    .replace(LONG, (_, d: string, m: string, y: string, time: string, zone: string) => `${dayText(lang, [Number(y), MONTHS.indexOf(m) + 1, Number(d)], 'long', true)}, ${time} ${ZONES[zone] ?? zone}`)
    .replace(SHORT, (all: string, d: string, m: string, y: string, time?: string) => `${dayText(lang, [Number(y), Number(m), Number(d)], 'short', !/^\d/.test(all))}${time ? `, ${time}` : ''}`);
}

/** Why something did not work: a message of the server (the error dictionaries, the rules for calls), or the text of another service as it is. */
export function messageText(text: string, lang: DataLang): string {
  const known = localizeErrors({ error: text }, lang).error;
  return known === text ? dataText(text, lang, CALLS_TEXTS) : known;
}
