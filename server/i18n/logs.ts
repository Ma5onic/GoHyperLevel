import { contentLang } from './content.js';
import { LOGS_EN } from './logs-en.js';
import { makeTranslator } from './translate.js';

/**
 * Bilingual server logs: with PGHL_LANGUAGE=en (or es) every German log line the server knows keeps its German text and
 * gets the English after it ("HyperLevel läuft auf … / HyperLevel is running at …"); a multi-line text gets the English
 * as its own block. German installs log as before. Only the first argument (the message) is translated.
 */
const toEn = makeTranslator(LOGS_EN, { values: 'any' });

export function bilingual(text: string): string {
  const en = toEn(text);
  if (en === text) return text;
  return text.includes('\n') ? `${text}\n--- EN ---\n${en.replace(/^\n+/, '')}` : `${text} / ${en}`;
}

let installed = false;
/** Wraps console.log/info/warn/error once (server start and the command-line tools). */
export function installBilingualLogs(): void {
  if (installed || contentLang() === 'de') return;
  installed = true;
  for (const level of ['log', 'info', 'warn', 'error'] as const) {
    const orig = console[level].bind(console);
    console[level] = (...args: unknown[]) => orig(...(typeof args[0] === 'string' ? [bilingual(args[0]), ...args.slice(1)] : args));
  }
}
