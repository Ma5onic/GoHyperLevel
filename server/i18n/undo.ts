import type { DataLang } from './data.js';
import { spokenOf } from './lang.js';
import { makeTranslator } from './translate.js';

/**
 * The change history ("Verlauf") and its undo pop-up in the reader's language. The journal (server/services/undo-*.ts)
 * stores German labels built as `<noun> „<title>“ <verb>` (e.g. „Kontakt „Anna Roy“ gelöscht“), group labels such as
 * „3 Kontakte gelöscht“ or „2 Kontakte: Tag „VIP“ hinzugefügt“, and notices. They stay German in the database and are
 * translated when they leave the server (headers of the pop-up, history list, undo answers). Titles stay as they are.
 */
/** The languages with their own words here; every other interface language reads English. */
type UndoLang = 'en' | 'es';
const wordsIn = (lang: DataLang): UndoLang => (spokenOf(lang) === 'es' ? 'es' : 'en');

type Words = { one: string; many: string };
const NOUNS: Record<string, Record<UndoLang, Words>> = {
  Aufgabe: { en: { one: 'Task', many: 'tasks' }, es: { one: 'Tarea', many: 'tareas' } },
  Kontakt: { en: { one: 'Contact', many: 'contacts' }, es: { one: 'Contacto', many: 'contactos' } },
  Notiz: { en: { one: 'Note', many: 'notes' }, es: { one: 'Nota', many: 'notas' } },
  Firma: { en: { one: 'Company', many: 'companies' }, es: { one: 'Empresa', many: 'empresas' } },
  Deal: { en: { one: 'Deal', many: 'deals' }, es: { one: 'Oportunidad', many: 'oportunidades' } },
  Pipeline: { en: { one: 'Pipeline', many: 'pipelines' }, es: { one: 'Pipeline', many: 'pipelines' } },
  Termin: { en: { one: 'Appointment', many: 'appointments' }, es: { one: 'Cita', many: 'citas' } },
  Konversation: { en: { one: 'Conversation', many: 'conversations' }, es: { one: 'Conversación', many: 'conversaciones' } },
  Entwurf: { en: { one: 'Draft', many: 'drafts' }, es: { one: 'Borrador', many: 'borradores' } },
  Ticket: { en: { one: 'Ticket', many: 'tickets' }, es: { one: 'Ticket', many: 'tickets' } },
  Produkt: { en: { one: 'Product', many: 'products' }, es: { one: 'Producto', many: 'productos' } },
  Rechnungsentwurf: { en: { one: 'Invoice draft', many: 'invoice drafts' }, es: { one: 'Borrador de factura', many: 'borradores de factura' } },
  Formular: { en: { one: 'Form', many: 'forms' }, es: { one: 'Formulario', many: 'formularios' } },
  Funnel: { en: { one: 'Funnel', many: 'funnels' }, es: { one: 'Embudo', many: 'embudos' } },
  Seite: { en: { one: 'Page', many: 'pages' }, es: { one: 'Página', many: 'páginas' } },
  Tag: { en: { one: 'Tag', many: 'tags' }, es: { one: 'Etiqueta', many: 'etiquetas' } },
  Automation: { en: { one: 'Automation', many: 'automations' }, es: { one: 'Automatización', many: 'automatizaciones' } },
  Blockierung: { en: { one: 'Block', many: 'blocks' }, es: { one: 'Bloqueo', many: 'bloqueos' } },
  'Canvas-Board': { en: { one: 'Canvas board', many: 'canvas boards' }, es: { one: 'Tablero canvas', many: 'tableros canvas' } },
  'Custom Value': { en: { one: 'Custom value', many: 'custom values' }, es: { one: 'Valor personalizado', many: 'valores personalizados' } },
  Gesprächsleitfaden: { en: { one: 'Call script', many: 'call scripts' }, es: { one: 'Guion de llamada', many: 'guiones de llamada' } },
  Kontaktfeld: { en: { one: 'Contact field', many: 'contact fields' }, es: { one: 'Campo de contacto', many: 'campos de contacto' } },
  'Tag-Kategorie': { en: { one: 'Tag category', many: 'tag categories' }, es: { one: 'Categoría de etiquetas', many: 'categorías de etiquetas' } },
  'Wiki-Seite': { en: { one: 'Wiki page', many: 'wiki pages' }, es: { one: 'Página wiki', many: 'páginas wiki' } },
};
/** Plurals as the journal writes them (entity.plural, or noun + "e"). */
const PLURALS: Record<string, string> = {
  Aufgaben: 'Aufgabe', Kontakte: 'Kontakt', Notizen: 'Notiz', Firmen: 'Firma', Deals: 'Deal', Pipelines: 'Pipeline', Termine: 'Termin',
  Konversationen: 'Konversation', Entwürfe: 'Entwurf', Tickets: 'Ticket', Produkte: 'Produkt', Rechnungsentwürfe: 'Rechnungsentwurf',
  Formulare: 'Formular', Funnels: 'Funnel', Seiten: 'Seite', Tags: 'Tag', Automationen: 'Automation', Blockierungen: 'Blockierung',
  'Canvas-Boards': 'Canvas-Board', 'Custom Values': 'Custom Value', Gesprächsleitfäden: 'Gesprächsleitfaden', Kontaktfelder: 'Kontaktfeld',
  'Tag-Kategorien': 'Tag-Kategorie', 'Wiki-Seiten': 'Wiki-Seite',
};
const RECORDS: Record<UndoLang, string> = { en: 'records', es: 'registros' };

const VERBS: Record<string, Record<UndoLang, string>> = {
  geändert: { en: 'changed', es: 'modificado' },
  gelöscht: { en: 'deleted', es: 'eliminado' },
  verschoben: { en: 'moved', es: 'movido' },
  'Status geändert': { en: 'status changed', es: 'estado cambiado' },
  'Tags geändert': { en: 'tags changed', es: 'etiquetas cambiadas' },
  zusammengeführt: { en: 'merged', es: 'fusionado' },
  erledigt: { en: 'completed', es: 'completado' },
  'wieder geöffnet': { en: 'reopened', es: 'reabierto' },
  'als gewonnen markiert': { en: 'marked as won', es: 'marcado como ganado' },
  'als verloren markiert': { en: 'marked as lost', es: 'marcado como perdido' },
  abgesagt: { en: 'canceled', es: 'cancelado' },
  'als erschienen markiert': { en: 'marked as showed up', es: 'marcado como presentado' },
  'als nicht erschienen markiert': { en: 'marked as no-show', es: 'marcado como no presentado' },
  bestätigt: { en: 'confirmed', es: 'confirmado' },
  markiert: { en: 'starred', es: 'destacado' },
  'Markierung entfernt': { en: 'unstarred', es: 'sin destacar' },
  'als ungelesen markiert': { en: 'marked as unread', es: 'marcado como no leído' },
  geschlossen: { en: 'closed', es: 'cerrado' },
  'als gelöst markiert': { en: 'marked as resolved', es: 'marcado como resuelto' },
  aktiviert: { en: 'activated', es: 'activado' },
  pausiert: { en: 'paused', es: 'pausado' },
  'auf Entwurf gesetzt': { en: 'set to draft', es: 'pasado a borrador' },
  'in den Papierkorb gelegt': { en: 'moved to the trash', es: 'movido a la papelera' },
  wiederhergestellt: { en: 'restored', es: 'restaurado' },
  bearbeitet: { en: 'edited', es: 'editado' },
  'neu zugewiesen': { en: 'reassigned', es: 'reasignado' },
  'in andere Stufe verschoben': { en: 'moved to another stage', es: 'movido a otra etapa' },
  umbenannt: { en: 'renamed', es: 'renombrado' },
  'neu gefärbt': { en: 'recolored', es: 'con nuevo color' },
  'neu einsortiert': { en: 'recategorized', es: 'reclasificado' },
  'Nicht-stören geändert': { en: '“Do not disturb” changed', es: '«No molestar» cambiado' },
  'Zuständigen entfernt': { en: 'owner removed', es: 'responsable quitado' },
};
const TAG_ADDED: Record<UndoLang, string> = { en: 'tag “{t}” added', es: 'etiqueta «{t}» añadida' };
const TAG_REMOVED: Record<UndoLang, string> = { en: 'tag “{t}” removed', es: 'etiqueta «{t}» quitada' };
const STAGE: Record<UndoLang, string> = { en: '→ stage “{t}”', es: '→ etapa «{t}»' };
const PREFIX: Record<string, Record<UndoLang, string>> = { Rückgängig: { en: 'Undone', es: 'Deshecho' }, Wiederholt: { en: 'Redone', es: 'Rehecho' } };
const MERGED: Record<string, Record<UndoLang, string>> = { Kontakte: { en: 'Contacts merged', es: 'Contactos fusionados' }, Firmen: { en: 'Companies merged', es: 'Empresas fusionadas' } };
const QUOTE: Record<UndoLang, [string, string]> = { en: ['“', '”'], es: ['«', '»'] };

/** Notices shown under the pop-up (what an undo cannot take back). */
const NOTICES: Record<UndoLang, Record<string, string>> = {
  en: {
    'Die Automation „{v0}“ kann darauf reagiert haben (z. B. E-Mail oder SMS) – bereits Gesendetes lässt sich nicht zurückholen; nur die Daten werden zurückgesetzt.':
      'The automation “{v0}” may have reacted to this (for example an email or SMS). What was already sent cannot be taken back; only the data is reset.',
    'Die Automation „{v0}“ und weitere kann darauf reagiert haben (z. B. E-Mail oder SMS) – bereits Gesendetes lässt sich nicht zurückholen; nur die Daten werden zurückgesetzt.':
      'The automation “{v0}” and others may have reacted to this (for example an email or SMS). What was already sent cannot be taken back; only the data is reset.',
    'Absage-Benachrichtigungen (E-Mail oder SMS) wurden eventuell schon gesendet – nur der Termin wird wiederhergestellt.':
      'Cancellation notices (email or SMS) may already have been sent. Only the appointment is restored.',
    'Hochgeladene Dateien werden beim Löschen entfernt – nur der Anhang-Eintrag kommt zurück.': 'Uploaded files are removed when deleted. Only the attachment entry comes back.',
  },
  es: {
    'Die Automation „{v0}“ kann darauf reagiert haben (z. B. E-Mail oder SMS) – bereits Gesendetes lässt sich nicht zurückholen; nur die Daten werden zurückgesetzt.':
      'La automatización «{v0}» puede haber reaccionado (por ejemplo, con un correo o un SMS). Lo ya enviado no se puede recuperar; solo se restablecen los datos.',
    'Die Automation „{v0}“ und weitere kann darauf reagiert haben (z. B. E-Mail oder SMS) – bereits Gesendetes lässt sich nicht zurückholen; nur die Daten werden zurückgesetzt.':
      'La automatización «{v0}» y otras pueden haber reaccionado (por ejemplo, con un correo o un SMS). Lo ya enviado no se puede recuperar; solo se restablecen los datos.',
    'Absage-Benachrichtigungen (E-Mail oder SMS) wurden eventuell schon gesendet – nur der Termin wird wiederhergestellt.':
      'Es posible que ya se hayan enviado avisos de cancelación (correo o SMS). Solo se restaura la cita.',
    'Hochgeladene Dateien werden beim Löschen entfernt – nur der Anhang-Eintrag kommt zurück.': 'Los archivos subidos se eliminan al borrar. Solo vuelve la entrada del adjunto.',
  },
};
const notices = { en: makeTranslator(NOTICES.en, { values: 'any' }), es: makeTranslator(NOTICES.es, { values: 'any' }) };

const nounRe = Object.keys(NOUNS)
  .sort((a, b) => b.length - a.length)
  .map((n) => n.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&'))
  .join('|');
// lazy first (a verb may quote a tag: „Tag „VIP“ hinzugefügt“), greedy when the title itself holds a quote
const SINGLE = [new RegExp(`^(${nounRe}) „([\\s\\S]*?)“ (.+)$`), new RegExp(`^(${nounRe}) „([\\s\\S]*)“ (.+)$`)];
const SHORT_ID = new RegExp(`^(${nounRe}) ([A-Za-z0-9_-]{6}) (.+)$`);
const groupRe = [...Object.keys(PLURALS), ...Object.keys(NOUNS), 'Datensätze']
  .sort((a, b) => b.length - a.length)
  .map((n) => n.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&'))
  .join('|');
const GROUP = new RegExp(`^(\\d+) (${groupRe})(:? )(.+)$`);

/** Spanish participles agree with a plural subject in group labels ("3 contactos eliminados"). */
const ES_PARTICIPLE = /^(modificad|eliminad|movid|fusionad|completad|reabiert|cancelad|confirmad|destacad|cerrad|activad|pausad|restaurad|editad|reasignad|renombrad|reclasificad|marcad|ganad|perdid|presentad|resuelt|leíd)o$/;
/** Spanish plurals of feminine nouns: their participles end in -as. */
const ES_FEMININE = /^(tareas|notas|empresas|oportunidades|citas|conversaciones|páginas|etiquetas|automatizaciones|categorías)/;
const esPlural = (v: string, words: string) =>
  /^(estado|etiquetas|«|sin |pasado|con )/.test(v) ? v : v.replace(/[^\s]+/g, (w) => (ES_PARTICIPLE.test(w) ? (ES_FEMININE.test(words) ? `${w.slice(0, -1)}as` : `${w}s`) : w));

function verb(v: string, lang: UndoLang): string {
  const exact = VERBS[v]?.[lang];
  if (exact) return exact;
  const stage = /^→ Stufe „([\s\S]*)“$/.exec(v);
  if (stage) return STAGE[lang].replace('{t}', stage[1]);
  // tags of a contact: „Tag „a, b“ hinzugefügt, Tag „c“ entfernt“
  const parts = v.split(/, (?=Tag „)/);
  const tags = parts.map((p) => {
    const m = /^Tag „([\s\S]*)“ (hinzugefügt|entfernt)$/.exec(p);
    return m ? (m[2] === 'hinzugefügt' ? TAG_ADDED : TAG_REMOVED)[lang].replace('{t}', m[1]) : null;
  });
  if (tags.every(Boolean)) return tags.join(', ');
  return v; // "→ <status>" of a task and unknown verbs stay as they are
}

export function undoText(text: string, wanted: DataLang | null): string {
  if (!wanted || !text) return text;
  const lang = wordsIn(wanted);
  const prefix = /^(Rückgängig|Wiederholt): ([\s\S]+)$/.exec(text);
  if (prefix) return `${PREFIX[prefix[1]][lang]}: ${undoText(prefix[2], lang)}`;
  const merged = /^(Kontakte|Firmen) zusammengeführt: ([\s\S]+)$/.exec(text);
  if (merged) return `${MERGED[merged[1]][lang]}: ${merged[2]}`;
  const [open, close] = QUOTE[lang];
  for (const re of SINGLE) {
    const one = re.exec(text);
    if (!one) continue;
    const v = verb(one[3], lang);
    if (v !== one[3] || re === SINGLE[1]) return `${NOUNS[one[1]][lang].one} ${open}${one[2]}${close} ${v}`;
  }
  const short = SHORT_ID.exec(text);
  if (short) return `${NOUNS[short[1]][lang].one} ${short[2]} ${verb(short[3], lang)}`;
  const group = GROUP.exec(text);
  if (group) {
    const base = PLURALS[group[2]] ?? (NOUNS[group[2]] ? group[2] : '');
    const words = base ? (group[1] === '1' ? NOUNS[base][lang].one.toLowerCase() : NOUNS[base][lang].many) : group[2] === 'Datensätze' ? RECORDS[lang] : '';
    if (words) {
      const v = verb(group[4], lang);
      return `${group[1]} ${words}${group[3]}${lang === 'es' && group[1] !== '1' ? esPlural(v, words) : v}`;
    }
  }
  return notices[lang](text);
}

/** Every label, group label and notice inside a journal answer (history list, preview, undo result), at any depth. */
export function undoDeep<T>(value: T, lang: DataLang | null): T {
  if (!lang) return value;
  const KEYS = new Set(['label', 'group_label', 'notice']);
  const walk = (v: unknown, key: string): unknown => {
    if (typeof v === 'string') return KEYS.has(key) || key === 'notices' ? undoText(v, lang) : v;
    if (Array.isArray(v)) return v.map((x) => walk(x, key));
    if (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, k)]));
    return v;
  };
  return walk(value, '') as T;
}
