import type { Translator } from './translate.js';

/**
 * Translates a finished public HTML page (booking page, form, unsubscribe page …) that the server wrote in German:
 * text between tags, the visitor-facing attributes (placeholder, title, alt, aria-label) and the string literals of
 * inline scripts (status texts, HTML snippets, the 'de-DE' locale of dates). Texts the dictionary does not know stay as
 * they are, so a visitor's own data, a calendar's name or a form's custom labels are never touched.
 */

/** Untranslated German texts seen while `pageMissLog.on` is set (a dev aid for filling the dictionary; off in normal use). */
export const pageMisses = new Set<string>();
export const pageMissLog = { on: false };
const GERMAN = /[äöüÄÖÜß]|\b(der|die|das|und|oder|nicht|ist|für|von|mit|zum|zur|bei|kein|keine|dein|deine|Sie|Ihr|du|wir|bitte|Bitte|jetzt|hier|Termin|Uhr|Minuten)\b/;
const record = (s: string) => {
  if (pageMissLog.on && GERMAN.test(s)) pageMisses.add(s);
};

const ATTRS = /\b(placeholder|title|alt|aria-label|data-confirm)="([^"]*)"/g;

/** One text node: the words translated, the whitespace around them kept. */
function text(t: Translator, s: string): string {
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s)!;
  if (!m[2] || !/[A-Za-zÄÖÜäöüß]/.test(m[2])) return s;
  const en = t(m[2]);
  if (en === m[2]) record(m[2]);
  return en === m[2] ? s : m[1] + en + m[3];
}

/** HTML without scripts: text nodes and attributes. */
function fragment(t: Translator, html: string): string {
  return html
    .split(/(<[^>]*>)/)
    .map((part) => (part.startsWith('<') ? part.replace(ATTRS, (all, name: string, v: string) => `${name}="${text(t, v)}"`) : text(t, part)))
    .join('');
}

/** A string literal of an inline script: a known text, or an HTML snippet whose texts are known. */
function literal(t: Translator, body: string, intl: string): string {
  if (body === 'de-DE') return intl;
  if (body === ' Uhr') return '';
  if (/<[a-z/]/i.test(body)) {
    const whole = t(body.trim());
    return whole !== body.trim() ? body.replace(body.trim(), whole) : fragment(t, body);
  }
  return text(t, body);
}

/** The string literals of a script, found with a small tokenizer (comments, regular expressions and templates skipped correctly). */
export function translateScript(t: Translator, js: string, intl: string): string {
  let out = '';
  let i = 0;
  let prev = '';
  while (i < js.length) {
    const c = js[i];
    const n = js[i + 1];
    if (c === '/' && n === '/') {
      const end = js.indexOf('\n', i);
      const j = end < 0 ? js.length : end;
      out += js.slice(i, j);
      i = j;
      continue;
    }
    if (c === '/' && n === '*') {
      const end = js.indexOf('*/', i + 2);
      const j = end < 0 ? js.length : end + 2;
      out += js.slice(i, j);
      i = j;
      continue;
    }
    if (c === '/' && (prev === '' || /[(,=:[!&|?{};+\-*%<>~^]/.test(prev))) {
      // a regular expression literal
      let j = i + 1;
      let inClass = false;
      while (j < js.length && js[j] !== '\n') {
        if (js[j] === '\\') j += 2;
        else {
          if (js[j] === '[') inClass = true;
          else if (js[j] === ']') inClass = false;
          else if (js[j] === '/' && !inClass) break;
          j++;
        }
      }
      out += js.slice(i, j + 1);
      i = j + 1;
      prev = '/';
      continue;
    }
    if (c === "'" || c === '"' || c === '`') {
      let j = i + 1;
      let interpolated = false;
      while (j < js.length && js[j] !== c) {
        if (js[j] === '\\') j++;
        else if (c === '`' && js[j] === '$' && js[j + 1] === '{') interpolated = true;
        j++;
      }
      const body = js.slice(i + 1, j);
      out += c + (interpolated ? body : literal(t, body, intl)) + c;
      i = j + 1;
      prev = c;
      continue;
    }
    out += c;
    if (!/\s/.test(c)) prev = c;
    i++;
  }
  return out;
}

export function translatePage(html: string, t: Translator, o: { lang: string; intl: string }): string {
  return html
    .split(/(<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>)/i)
    .map((part) => {
      if (/^<style/i.test(part)) return part;
      const m = /^(<script\b[^>]*>)([\s\S]*?)(<\/script>)$/i.exec(part);
      if (m) return /type="application\/(ld\+)?json"/i.test(m[1]) ? part : m[1] + translateScript(t, m[2], o.intl) + m[3];
      return fragment(t, part).replace(/<html lang="de"/i, `<html lang="${o.lang}"`);
    })
    .join('');
}
