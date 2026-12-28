/**
 * Renames the German defaults that are already stored (from before PGHL_LANGUAGE was set) to the content language:
 * the "Vertrieb" pipeline and its stages, the "Allgemein" project and its statuses, the team chat's "allgemein" channel,
 * community starter channels, the help desk's categories and mail texts, AI agents still named "Assistent" (or after an
 * agent template) and the assistant's name left at the German default. Only texts still exactly as they were
 * created are touched; anything someone renamed or wrote stays as it is.
 *
 *   npm run content-lang                  # rename to the language in PGHL_LANGUAGE (stop the server first, keep a backup)
 *   npm run content-lang -- --dry-run     # only list what would change
 *   npm run content-lang -- --lang=en     # a language other than PGHL_LANGUAGE
 *
 * In Docker: docker compose run --rm crm node dist-server/server/cli/content-lang.js --dry-run
 */
import { DatabaseSync } from 'node:sqlite';
import { loadConfig } from '../config.js';
import { CONTENT_EN } from '../i18n/content-en.js';
import { contentLang, ct, type ContentLang } from '../i18n/content.js';
import { AGENT_INSTRUCTIONS_EN, AGENT_TEMPLATE_TEXTS } from '../i18n/data/templates-agents.js';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const langArg = args.find((a) => a.startsWith('--lang='))?.slice(7);
const lang: ContentLang = langArg === 'en' || langArg === 'es' ? langArg : langArg === 'de' ? 'de' : contentLang();
if (lang === 'de') {
  console.log('Content language is German (set PGHL_LANGUAGE=en in .env or pass --lang=en): nothing to rename.');
  process.exit(0);
}

const cfg = loadConfig();
const db = new DatabaseSync(cfg.dbFile);
const hasTable = (t: string) => !!db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(t);
const hasColumn = (t: string, c: string) => (db.prepare(`PRAGMA table_info(${t})`).all() as { name: string }[]).some((x) => x.name === c);
/** A stored text in the new language, only when it is one of our German defaults (known to the dictionary). */
const tr = (de: unknown, only?: readonly string[]): string | null => {
  if (typeof de !== 'string' || !(de in CONTENT_EN) || (only && !only.includes(de))) return null;
  const en = ct(de, lang);
  return en !== de ? en : null;
};
const changes: string[] = [];
const run = (sql: string, ...params: (string | number)[]) => {
  if (!dryRun) db.prepare(sql).run(...params);
};
const json = (s: unknown): any => {
  try {
    return typeof s === 'string' ? JSON.parse(s) : null;
  } catch {
    return null;
  }
};

const PIPELINE = ['Vertrieb'];
const STAGES = ['Neuer Lead', 'Kontaktiert', 'Termin gebucht', 'Angebot', 'Gewonnen', 'Neu', 'In Arbeit'];
const LOST = ['Preis zu hoch', 'Kein Budget', 'Mitbewerber gewählt', 'Kein Bedarf mehr', 'Keine Rückmeldung', 'Zeitpunkt passt nicht', 'Sonstiges'];
const PM_STATUSES = ['Offen', 'In Arbeit', 'In Prüfung', 'Erledigt'];
const COMMUNITY = ['Allgemein', 'Vorstellungsrunde', 'Ankündigungen'];
const HELPDESK_CATEGORIES = ['Allgemein', 'Technik', 'Rechnung', 'Reklamation'];

db.exec('BEGIN');
try {
  // pipelines: name, stage names, own lost reasons
  if (hasTable('pipelines')) {
    const lostCol = hasColumn('pipelines', 'lost_reasons');
    for (const p of db.prepare(`SELECT id, name, stages${lostCol ? ', lost_reasons' : ''} FROM pipelines`).all() as any[]) {
      const name = tr(p.name, PIPELINE);
      const stages = json(p.stages);
      let stagesChanged = false;
      if (Array.isArray(stages))
        for (const s of stages) {
          const n = tr(s?.name, STAGES);
          if (n) (s.name = n), (stagesChanged = true);
        }
      const lost = lostCol ? json(p.lost_reasons) : null;
      let lostChanged = false;
      const lostNew = Array.isArray(lost) ? lost.map((r: unknown) => tr(r, LOST) ?? r) : lost;
      if (Array.isArray(lost)) lostChanged = lostNew.some((r: unknown, i: number) => r !== lost[i]);
      if (!name && !stagesChanged && !lostChanged) continue;
      changes.push(`pipeline "${p.name}"${name ? ` → "${name}"` : ''}${stagesChanged ? ' (stages)' : ''}${lostChanged ? ' (lost reasons)' : ''}`);
      run('UPDATE pipelines SET name = ?, stages = ? WHERE id = ?', name ?? p.name, stagesChanged ? JSON.stringify(stages) : p.stages, p.id);
      if (lostChanged) run('UPDATE pipelines SET lost_reasons = ? WHERE id = ?', JSON.stringify(lostNew), p.id);
    }
  }
  // the default project of each sub-account and every project's untouched statuses
  if (hasTable('pm_projects')) {
    for (const p of db.prepare("SELECT id, name, description FROM pm_projects WHERE is_default = 1").all() as any[]) {
      const name = tr(p.name, ['Allgemein']);
      const desc = tr(p.description, ['Aufgaben ohne eigenes Projekt']);
      if (!name && !desc) continue;
      changes.push(`project "${p.name}"${name ? ` → "${name}"` : ''}`);
      run('UPDATE pm_projects SET name = ?, description = ? WHERE id = ?', name ?? p.name, desc ?? p.description, p.id);
    }
    for (const s of db.prepare('SELECT id, name FROM pm_statuses').all() as any[]) {
      const name = tr(s.name, PM_STATUSES);
      if (!name) continue;
      changes.push(`project status "${s.name}" → "${name}"`);
      run('UPDATE pm_statuses SET name = ? WHERE id = ?', name, s.id);
    }
  }
  // team chat: the channel every sub-account starts with
  if (hasTable('teamchat_channels')) {
    for (const c of db.prepare("SELECT id, name, topic FROM teamchat_channels WHERE kind = 'public' AND name = 'allgemein'").all() as any[]) {
      changes.push(`team chat #${c.name} → #${ct('allgemein', lang)}`);
      run('UPDATE teamchat_channels SET name = ?, topic = ? WHERE id = ?', ct('allgemein', lang), tr(c.topic, ['Alles fürs Team']) ?? c.topic, c.id);
    }
  }
  // community starter channels (the slug in links stays, so shared links keep working)
  if (hasTable('community_channels')) {
    for (const c of db.prepare('SELECT id, name FROM community_channels').all() as any[]) {
      const name = tr(c.name, COMMUNITY);
      if (!name) continue;
      changes.push(`community channel "${c.name}" → "${name}"`);
      run('UPDATE community_channels SET name = ? WHERE id = ?', name, c.id);
    }
  }
  // help desk settings saved with the German defaults
  if (hasTable('helpdesk_settings')) {
    for (const r of db.prepare('SELECT location_id, data FROM helpdesk_settings').all() as any[]) {
      const d = json(r.data);
      if (!d || typeof d !== 'object') continue;
      let changed = false;
      if (Array.isArray(d.categories))
        d.categories = d.categories.map((c: unknown) => {
          const n = tr(c, HELPDESK_CATEGORIES);
          if (n) changed = true;
          return n ?? c;
        });
      for (const k of ['auto_reply', 'csat'])
        for (const f of ['subject', 'body']) {
          const n = tr(d[k]?.[f]);
          if (n) (d[k][f] = n), (changed = true);
        }
      const intro = tr(d.help_center?.intro, ['Wie können wir helfen?']);
      if (intro) (d.help_center.intro = intro), (changed = true);
      if (!changed) continue;
      changes.push(`help desk settings of sub-account ${r.location_id}`);
      run('UPDATE helpdesk_settings SET data = ? WHERE location_id = ?', JSON.stringify(d), r.location_id);
    }
  }
  // AI agents: one named after the German default assistant ("Assistent", "KI-Assistent") or created from a gallery
  // template ("Vertriebs-Assistent" …) whose name was never changed.
  const ASSISTANT = lang === 'es' ? 'Asistente' : 'Assistant';
  const agentNames: Record<string, string> = { Assistent: ASSISTANT, 'KI-Assistent': lang === 'es' ? 'Asistente de IA' : 'AI assistant', ...AGENT_TEMPLATE_TEXTS[lang] };
  if (hasTable('agents')) {
    const texts = AGENT_TEMPLATE_TEXTS[lang] as Record<string, string>;
    for (const a of db.prepare('SELECT id, name, description, instructions, starters FROM agents').all() as any[]) {
      const name = Object.hasOwn(agentNames, a.name) ? agentNames[a.name] : null;
      if (name && name !== a.name) {
        changes.push(`AI agent "${a.name}" → "${name}"`);
        run('UPDATE agents SET name = ? WHERE id = ?', name, a.id);
      }
      // a template's description and starter buttons that were never changed
      if (a.description && Object.hasOwn(texts, a.description)) {
        changes.push(`AI agent "${name ?? a.name}": description`);
        run('UPDATE agents SET description = ? WHERE id = ?', texts[a.description], a.id);
      }
      // a template's instructions never changed: the prompt in English (en and es; the model answers in the app's language)
      if (a.instructions && Object.hasOwn(AGENT_INSTRUCTIONS_EN, a.instructions)) {
        changes.push(`AI agent "${name ?? a.name}": instructions`);
        run('UPDATE agents SET instructions = ? WHERE id = ?', AGENT_INSTRUCTIONS_EN[a.instructions], a.id);
      }
      const starters = json(a.starters);
      if (Array.isArray(starters) && starters.some((x) => typeof x === 'string' && Object.hasOwn(texts, x))) {
        changes.push(`AI agent "${name ?? a.name}": starter buttons`);
        run('UPDATE agents SET starters = ? WHERE id = ?', JSON.stringify(starters.map((x) => (typeof x === 'string' && Object.hasOwn(texts, x) ? texts[x] : x))), a.id);
      }
    }
  }
  // the assistant's name kept as the German default (personal choice, sub-account and agency default) and its wake phrase
  const fixName = (d: any): boolean => {
    let changed = false;
    if (d && (d.name === 'Assistent' || d.name === 'KI-Assistent')) (d.name = ''), (changed = true);
    if (d && (d.wake_phrase === 'Hey Assistent' || d.wake_phrase === 'Hey KI-Assistent')) (d.wake_phrase = ''), (changed = true);
    return changed;
  };
  for (const [table, key] of [['companion_prefs', 'user_id'], ['companion_defaults', 'location_id']] as const) {
    if (!hasTable(table)) continue;
    for (const r of db.prepare(`SELECT rowid AS rid, ${key} AS k, data FROM ${table}`).all() as any[]) {
      const d = json(r.data);
      if (!fixName(d)) continue;
      changes.push(`assistant name "Assistent" in ${table} (${r.k}) → default (${ASSISTANT})`);
      run(`UPDATE ${table} SET data = ? WHERE rowid = ?`, JSON.stringify(d), r.rid);
    }
  }
  if (hasTable('agency_settings')) {
    for (const r of db.prepare("SELECT key, value FROM agency_settings WHERE key LIKE '%companion%' OR key LIKE '%assistant%'").all() as any[]) {
      const d = json(r.value);
      if (!fixName(d)) continue;
      changes.push(`agency default assistant name "Assistent" → default (${ASSISTANT})`);
      run('UPDATE agency_settings SET value = ? WHERE key = ?', JSON.stringify(d), r.key);
    }
  }
  if (dryRun) db.exec('ROLLBACK');
  else db.exec('COMMIT');
} catch (e) {
  db.exec('ROLLBACK');
  throw e;
}

console.log(changes.length ? changes.map((c) => `  ${c}`).join('\n') : '  nothing to rename');
console.log(dryRun ? `\n${changes.length} change(s) would be made (dry run, nothing written).` : `\n${changes.length} change(s) written.`);
