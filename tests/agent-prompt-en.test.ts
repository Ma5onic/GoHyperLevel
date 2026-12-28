import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { startTestApp } from './helpers.js';
import { toolCatalog } from '../server/services/agent-tools.js';
import { offeredTools, systemPrompt } from '../server/services/agent-runtime.js';
import { safetyRules } from '../server/services/agent-safety.js';
import { bizdevPrompt, BIZDEV_AREAS, BIZDEV_AREAS_EN } from '../server/services/growth-review.js';
import { AGENT_TOOLS_PROMPT_EN } from '../server/i18n/agent-tools-prompt-en.js';
import { AGENT_INSTRUCTIONS_EN } from '../server/i18n/data/templates-agents.js';
import { TEMPLATES } from '../server/services/agent-templates.js';
import { promptEnglish, toolPromptSchema, toolPromptText } from '../server/i18n/agent-prompt.js';

/**
 * The AI agents' prompt in English when the app runs in English (PGHL_LANGUAGE en or es): a weaker or local model is not confused
 * by German instructions. A German installation (the default) keeps the German prompt word for word.
 */

const before = process.env.PGHL_LANGUAGE;
const setLang = (l: string | undefined) => (l === undefined ? delete process.env.PGHL_LANGUAGE : (process.env.PGHL_LANGUAGE = l));
afterEach(() => setLang(before));

const descriptions = (schema: any, out: string[] = []): string[] => {
  if (Array.isArray(schema)) schema.forEach((x) => descriptions(x, out));
  else if (schema && typeof schema === 'object')
    for (const [k, v] of Object.entries(schema)) {
      if (k === 'description' && typeof v === 'string') out.push(v);
      else descriptions(v, out);
    }
  return out;
};

const promptInput = (agent: Partial<{ instructions: string; description: string; mode: string }> = {}) =>
  ({
    brand: 'HyperLevel',
    agent: { name: 'Max', description: '', instructions: '', mode: 'ask', ...agent } as any,
    user: { name: 'Chef', role: 'admin' } as any,
    locationName: 'Demo',
    locationId: 'loc1',
    today: '2026-12-28',
    automatic: false,
    memory: [],
    knowledge: '',
  }) as Parameters<typeof systemPrompt>[0];

describe('tool catalog', () => {
  let t: Awaited<ReturnType<typeof startTestApp>>;
  let tools: any[];
  beforeAll(async () => {
    t = await startTestApp();
    await t.setup();
    const user = t.app.db.get<any>(`SELECT * FROM users WHERE role = 'admin' LIMIT 1`);
    tools = await toolCatalog(t.app, user, { webFetch: true } as any);
  }, 120_000);
  afterAll(() => t.close());

  it('has an English text for every tool description and parameter hint', () => {
    const missing = new Set<string>();
    for (const tool of tools) for (const d of [tool.description, ...descriptions(tool.inputSchema)]) if (d && !Object.hasOwn(AGENT_TOOLS_PROMPT_EN, d)) missing.add(`${tool.name}: ${d}`);
    expect([...missing]).toEqual([]);
  });

  it('offers the tools in English only outside German', () => {
    const env = { tools: tools.slice(0, 40), agent: { mode: 'ask' } as any, connection: { provider: 'openai' } as any };
    setLang(undefined);
    const de = offeredTools(env);
    expect(de.map((d) => d.description)).toEqual(env.tools.map((x) => (x.klass === 'sensitive' ? `${x.description} [Braucht Bestätigung durch den Nutzer]` : x.description)));
    setLang('en');
    const en = offeredTools(env);
    for (const d of en) expect(d.description).not.toMatch(/[äöüÄÖÜß„]|Braucht Bestätigung/);
    expect(en.some((d) => d.description.endsWith('[Needs confirmation by the user]'))).toBe(true);
    setLang('es');
    expect(offeredTools(env).map((d) => d.description)).toEqual(en.map((d) => d.description));
  });
});

describe('translations', () => {
  it('keep tool names, placeholders and have no em dash', () => {
    for (const [de, en] of Object.entries(AGENT_TOOLS_PROMPT_EN)) {
      expect(en, de).not.toMatch(/—/);
      for (const name of de.match(/\b(?:ghl|wf|pm)_[a-z_]+\b/g) ?? []) expect(en, de).toContain(name);
    }
  });

  it('leave unknown text and the German prompt as they are', () => {
    expect(toolPromptText('Ein ganz neuer Text', 'en')).toBe('Ein ganz neuer Text');
    const de = Object.keys(AGENT_TOOLS_PROMPT_EN)[0];
    expect(toolPromptText(de, 'de')).toBe(de);
    expect(toolPromptText(de, 'en')).toBe(AGENT_TOOLS_PROMPT_EN[de]);
    const schema = { type: 'object', properties: { description: { type: 'string', description: de } } };
    expect(toolPromptSchema(schema, 'de')).toBe(schema);
    expect(toolPromptSchema(schema, 'en')).toEqual({ type: 'object', properties: { description: { type: 'string', description: AGENT_TOOLS_PROMPT_EN[de] } } });
    expect(promptEnglish('de')).toBe(false);
    expect(promptEnglish('es')).toBe(true);
  });

  it('cover every gallery template instruction', () => {
    for (const tpl of TEMPLATES) expect(Object.hasOwn(AGENT_INSTRUCTIONS_EN, tpl.instructions), tpl.key).toBe(true);
  });
});

describe('system prompt', () => {
  it('stays German by default', () => {
    setLang(undefined);
    const p = systemPrompt(promptInput({ instructions: 'Sei nett.' }));
    expect(p).toContain('Du bist „Max“, ein KI-Agent in HyperLevel');
    expect(p).toContain('# Sicherheitsregeln');
    expect(p).toContain('# Anweisungen des Teams\nSei nett.');
    expect(p).toContain('Antworte auf Deutsch');
    expect(safetyRules('read', { automatic: true })).toContain('Modus „Nur lesen“');
  });

  it('is English for an English or Spanish app, with the team text as written', () => {
    setLang('en');
    const p = systemPrompt(promptInput({ instructions: 'Sei nett.', mode: 'read' }));
    expect(p).toContain('You are "Max", an AI agent in HyperLevel');
    expect(p).toContain('# Safety rules');
    expect(p).toContain('Mode "Read only"');
    expect(p).toContain('# Instructions from the team\nSei nett.');
    expect(p).toContain('Answer in English');
    expect(p.replace('Sei nett.', '')).not.toMatch(/[äöüÄÖÜß„]/);
    setLang('es');
    expect(systemPrompt(promptInput())).toContain('Answer in Spanish');
  });

  it('gives the Business Developer role in the prompt language', () => {
    setLang(undefined);
    const de = bizdevPrompt({ name: 'Jarvis', goals: '', recent: [], lang: 'de' });
    for (const a of BIZDEV_AREAS) expect(de).toContain(a);
    setLang('en');
    const en = bizdevPrompt({ name: 'Jarvis', goals: '', recent: ['3 overdue invoices'], lang: 'en' });
    for (const a of BIZDEV_AREAS_EN) expect(en).toContain(a);
    expect(en).toContain('# Your role: Business Developer');
    expect(en).not.toMatch(/[äöüÄÖÜß„]/);
  });
});

describe('agents from a template and account names', () => {
  let t: Awaited<ReturnType<typeof startTestApp>>;
  beforeAll(async () => {
    t = await startTestApp();
    await t.setup();
  });
  afterAll(() => t.close());

  it('gets English instructions in an English app and German ones in a German app', async () => {
    const tpl = TEMPLATES[0];
    setLang(undefined);
    const de = (await t.api.post('/api/agents', { template: tpl.key })).data;
    expect(de.instructions).toBe(tpl.instructions);
    setLang('en');
    const en = (await t.api.post('/api/agents', { template: tpl.key }, { 'x-pghl-lang': 'en' })).data;
    expect(en.instructions).toBe(AGENT_INSTRUCTIONS_EN[tpl.instructions]);
  });

  it('shows the chart of accounts in English while the database keeps German', async () => {
    expect((await t.api.post('/api/accounting/setup', { standard: 'skr03' })).status).toBe(200);
    const en = (await t.api.get('/api/accounting/accounts?q=8400', { 'x-pghl-lang': 'en' })).data as any[];
    expect(en[0]).toMatchObject({ number: '8400', name: 'Revenue 19% VAT' });
    const de = (await t.api.get('/api/accounting/accounts?q=8400')).data as any[];
    expect(de[0]).toMatchObject({ number: '8400', name: 'Erlöse 19 % USt' });
    expect(t.app.db.get<any>(`SELECT name FROM acc_accounts WHERE number = '8400'`)?.name).toBe('Erlöse 19 % USt');
  });
});
