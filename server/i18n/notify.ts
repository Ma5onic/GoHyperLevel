import type { App } from '../core/app.js';
import { ACTIVITY_EN } from './activity-en.js';
import { contentLang, type ContentLang } from './content.js';
import { CONTENT_EN } from './content-en.js';
import { NOTIFY_EN } from './notify-en.js';
import { makeTranslator } from './translate.js';

/** A team member's app language (users.lang, else the language their app runs in), else the content language. */
export function langOfUser(app: App, userId: string | null | undefined): ContentLang {
  const l = userId ? (app.db.get<{ lang: string | null }>('SELECT lang FROM users WHERE id = ?', userId)?.lang ?? (app.services.uiLang as ((id: string) => string | null) | undefined)?.(userId)) : null;
  return l === 'en' || l === 'es' || l === 'de' ? l : contentLang();
}

const toEn = makeTranslator({ ...CONTENT_EN, ...ACTIVITY_EN, ...NOTIFY_EN });

/** A notification text (built in German) in the given language, else the content language (PGHL_LANGUAGE). */
export function notifyText(text: string, lang: ContentLang | string | null | undefined = contentLang()): string {
  const l = lang === 'en' || lang === 'es' || lang === 'de' ? lang : contentLang();
  return l === 'de' || typeof text !== 'string' ? text : toEn(text);
}
