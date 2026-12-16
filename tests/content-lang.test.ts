import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestApp } from './helpers.js';
import { CONTENT_EN } from '../server/i18n/content-en.js';
import { contentLang, ct, ctDeep, ctf } from '../server/i18n/content.js';

/** PGHL_LANGUAGE: the language of the defaults and customer-facing texts the server writes (German unless set). */

const placeholders = (s: string) => [...s.matchAll(/\{\{\s*([\w.]+)/g)].map((m) => m[1]).sort();
const slots = (s: string) => [...s.matchAll(/(?<!\{)\{(\w+)\}(?!\})/g)].map((m) => m[1]).sort();

describe('content dictionary', () => {
  it('keeps every merge field and slot, and has no German or em dash left', () => {
    for (const [de, en] of Object.entries(CONTENT_EN)) {
      expect(placeholders(en), de).toEqual(placeholders(de));
      expect(slots(en), de).toEqual(slots(de));
      expect(en, de).not.toMatch(/[äöüÄÖÜß„—]/);
    }
  });

  it('translates only outside German', () => {
    expect(ct('Vertrieb', 'de')).toBe('Vertrieb');
    expect(ct('Vertrieb', 'en')).toBe('Sales');
    expect(ct('Kanal {v0}'.replace('{v0}', '3'), 'en')).toBe('Channel 3');
    expect(ct('Unbekannter Text', 'en')).toBe('Unbekannter Text');
    expect(ctf('Deine Kopie: {title}', { title: 'Kaufvertrag für die Wohnung' }, 'en')).toBe('Your copy: Kaufvertrag für die Wohnung');
    expect(ctDeep({ a: ['Offen', 'Erledigt'], n: 3, key: 'active' }, 'en')).toEqual({ a: ['Open', 'Done'], n: 3, key: 'active' });
  });
});

describe('PGHL_LANGUAGE=en', () => {
  let t: Awaited<ReturnType<typeof startTestApp>>;
  const before = process.env.PGHL_LANGUAGE;
  beforeAll(async () => {
    process.env.PGHL_LANGUAGE = 'en';
    t = await startTestApp();
    await t.setup();
  });
  afterAll(async () => {
    await t.close();
    if (before === undefined) delete process.env.PGHL_LANGUAGE;
    else process.env.PGHL_LANGUAGE = before;
  });

  it('a new sub-account starts with English defaults', async () => {
    expect(contentLang()).toBe('en');
    const [p] = (await t.api.get('/api/pipelines')).data;
    expect(p.name).toBe('Sales');
    expect(p.stages.map((s: { name: string }) => s.name)).toEqual(['New lead', 'Contacted', 'Appointment booked', 'Quote', 'Won']);
    const hd = (await t.api.get('/api/helpdesk/settings')).data.settings;
    expect(hd.categories).toEqual(['General', 'Technical', 'Billing', 'Complaint']);
    expect(hd.auto_reply.body).toMatch(/^Hi \{\{contact\.first_name\|\}\},/);
    const projects = (await t.api.get('/api/pm/projects')).data;
    expect(JSON.stringify(projects)).toContain('"General"');
  });

  it('the pages clients open are English: booking page, unsubscribe page, an error answer', async () => {
    const cal = (await t.api.post('/api/calendars', { name: 'Showing', duration: 30, min_notice: 0, availability: Object.fromEntries(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((d) => [d, [['00:00', '23:59']]])) })).data;
    const page = await (await t.api.raw(`/book/${cal.slug}`)).text();
    expect(page).toContain('<html lang="en"');
    expect(page).toContain('Book appointment');
    expect(page).toContain('⏱ 30 minutes');
    expect(page).toContain("toLocaleDateString('en-CA'");
    expect(page).not.toMatch(/Termin buchen|Lade freie Termine|'de-DE'/);
    const c = (await t.api.post('/api/contacts', { email: 'k@kunde.example' })).data;
    const wrong = await (await t.api.raw(`/u/${c.id}/wrong`)).text();
    expect(wrong).toContain('This unsubscribe link is not valid.');
    const err = await fetch(t.base + `/api/public/calendars/${cal.slug}/book`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
    expect((await err.json()).error).not.toMatch(/[äöüß]|fehlt/);
  });

  it('a website template comes out in English: pages, menu and the form it creates', async () => {
    const site = (await t.api.post('/api/site-templates/immobilien/apply', { name: 'Ottawa Homes', legal: false })).data;
    expect(site.pages.map((p: { name: string }) => p.name)).toContain('Listings');
    expect(JSON.stringify(site.settings)).toContain('Free home evaluation');
    const home = t.app.db.get<{ blocks: string }>('SELECT blocks FROM funnel_pages WHERE funnel_id = ? AND slug = ?', site.id, 'home')!;
    expect(home.blocks).toContain('Sell with peace of mind');
    expect(home.blocks).not.toMatch(/Verkaufen mit gutem Gefühl|Immobilie bewerten/);
    const form = (await t.api.get(`/api/forms/${site.wiring.form_id}`)).data;
    expect(JSON.stringify(form.fields)).toContain('First name');
    expect(JSON.stringify(form.fields)).not.toContain('Vorname');
  });

  it('every form template opens in English, and scoring and branching follow the translated answers', async () => {
    const { TEMPLATES } = await import('../server/services/form-templates.js');
    for (const tpl of TEMPLATES) {
      const body = tpl.needs_product ? { product_id: (await t.api.post('/api/products', { name: 'Consultation', price: 1000 })).data.id } : {};
      const made = (await t.api.post(`/api/forms/templates/${tpl.id}/use`, body)).data;
      const form = (await t.api.get(`/api/forms/${made.id}`)).data;
      const text = JSON.stringify([form.name, form.fields.map((f: { label?: string; options?: unknown; placeholder?: string; help?: string; points?: unknown; jumps?: unknown }) => [f.label, f.options, f.placeholder, f.help, f.points, f.jumps]), form.settings]);
      expect(text, tpl.id).not.toMatch(/[äöüßÄÖÜ„]|\b(und|oder|mit|nicht|bitte|deine?|wir|uns)\b/);
    }
    const lead = (await t.api.post('/api/forms/templates/lead-qualifizierung/use', {})).data;
    const fields = (await t.api.get(`/api/forms/${lead.id}`)).data.fields;
    const budget = fields.find((f: { label: string }) => f.label === 'What is your budget for this project?');
    expect(budget.points).toEqual({ 'Up to $1,000': 1, '$1,000 to $5,000': 2, 'More than $5,000': 3 });
    expect(budget.jumps[0].value).toBe('No budget');
  });

  it('the email starters are English', async () => {
    const starters = (await t.api.get('/api/email-builder/starters')).data;
    expect(starters.find((s: { key: string }) => s.key === 'offer').name).toBe('Promotion');
    expect(JSON.stringify(starters)).not.toMatch(/[äöüß]|Hallo|Viele Grüße/);
  });

  it('the AI phone agent speaks and listens in English, and the AI answers in English', async () => {
    const v = await import('../server/services/voice-ai.js');
    const d = v.defaultVoiceSettings();
    expect(v.voiceLang(d.voice)).toBe('en');
    expect(d.language).toBe('en-CA');
    expect(d.greeting).toBe('Hello, you have reached the digital assistant of {{location.name}}. How can I help you?');
    const g = v.gatherTwiml({ say: 'Hi', voice: d.voice, action: '/x' });
    expect(g).toContain('language="en-CA"');
    expect(g).toContain('language="en-US"');
    expect(v.spoken('Ich habe Ihren Termin eingetragen: Monday, October 5, at 10:30 a.m.. Kann ich sonst noch etwas für Sie tun?', d.voice)).toBe('I have booked your appointment for Monday, October 5, at 10:30 a.m.. Is there anything else I can do for you?');
    expect(v.spoken('Ihr Termin bei Ottawa Homes: Mon, Oct 5, 2026, 10:30 a.m. (Showing). Verwalten oder absagen: https://x.example/book/manage/abc', d.voice)).toBe('Your appointment at Ottawa Homes: Mon, Oct 5, 2026, 10:30 a.m. (Showing). Manage or cancel: https://x.example/book/manage/abc');
    expect(v.spoken('Einen Moment bitte.', 'Polly.Vicki-Neural')).toBe('Einen Moment bitte.');
    expect(v.spokenWhen('2026-10-05T14:30:00Z', 'America/Toronto', 'en')).toBe('Monday, October 5, at 10:30 a.m.');
    expect(v.voiceTask({ persona: '', instructions: '' }, 'Ottawa Homes', ['none', 'end_call'], 'en')).toContain('Speak English');
    expect(v.outcomeLabel('booked')).toBe('Appointment booked');
    // an older German voice keeps German; the language always follows the voice
    expect(v.withVoiceDefaults({ voice: 'Polly.Vicki-Neural', language: 'de-DE' }).language).toBe('de-DE');
    expect(v.withVoiceDefaults({ voice: 'Polly.Joanna-Neural', language: 'de-DE' }).language).toBe('en-CA');
    const { buildSystem } = await import('../server/services/ai-context.js');
    expect(buildSystem('')[0].text).toContain('Antworte auf Englisch.');
  });

  it('timelines stay German in the database and read in the reader\'s language', async () => {
    const { logActivity } = await import('../server/services/contacts.js');
    const c = (await t.api.post('/api/contacts', { email: 'timeline@kunde.example' })).data;
    const loc = t.app.db.get<{ location_id: string }>('SELECT location_id FROM contacts WHERE id = ?', c.id)!.location_id;
    logActivity(t.app, loc, c.id, 'call.completed', 'Eingehender Anruf (01:20)');
    logActivity(t.app, loc, c.id, 'opportunity.status_changed', '„Maison Chelsea“ ist jetzt lost (Grund: Preis zu hoch)');
    logActivity(t.app, loc, c.id, 'x', 'Etwas ganz Eigenes, das niemand übersetzt hat');
    const stored = t.app.db.all<{ summary: string }>('SELECT summary FROM activities WHERE contact_id = ?', c.id).map((r) => r.summary);
    expect(stored).toContain('Eingehender Anruf (01:20)');
    const en = (await t.api.get(`/api/contacts/${c.id}`, { 'x-pghl-lang': 'en' })).data.activities.map((a: { summary: string }) => a.summary);
    expect(en).toContain('Incoming call (01:20)');
    expect(en).toContain('“Maison Chelsea” is now lost (reason: Price too high)');
    expect(en).toContain('Etwas ganz Eigenes, das niemand übersetzt hat');
    const de = (await t.api.get(`/api/contacts/${c.id}`, { 'x-pghl-lang': 'de' })).data.activities.map((a: { summary: string }) => a.summary);
    expect(de).toContain('Eingehender Anruf (01:20)');
    const feed = (await t.api.get('/api/activities', { 'x-pghl-lang': 'en' })).data.map((a: { summary: string }) => a.summary);
    expect(feed).toContain('Incoming call (01:20)');
  });

  it('team notifications, the inbox timeline and assistant names are English', async () => {
    const { notifyText } = await import('../server/i18n/notify.js');
    expect(notifyText('Neue E-Mail von Anna Roy · Ottawa Homes')).toBe('New email from Anna Roy · Ottawa Homes');
    expect(notifyText('Neue Aufgabe für dich: Call Mrs. Tremblay')).toBe('New task for you: Call Mrs. Tremblay');
    expect(notifyText('Max hat dich erwähnt: Showing Saturday', 'de')).toBe('Max hat dich erwähnt: Showing Saturday');
    const { storedText } = await import('../server/i18n/stored.js');
    const req = { headers: { 'x-pghl-lang': 'en' } } as any;
    expect(storedText('Antwort → dev@example.com · hat geantwortet', req)).toBe('Reply → dev@example.com · replied');
    expect(storedText('Status: Offen → Erledigt', req)).toBe('Status: Open → Done');
    const { ownName } = await import('../server/services/companion-prefs.js');
    expect(ownName('Assistent')).toBe('');
    expect(ownName('Jarvis')).toBe('Jarvis');
    const { withDefaults } = await import('../server/services/ai-context.js');
    expect(withDefaults({ assistant_name: 'KI-Assistent' }).assistant_name).toBe('AI assistant');
    expect(withDefaults({ assistant_name: 'Chloé' }).assistant_name).toBe('Chloé');
    const { bilingual } = await import('../server/i18n/logs.js');
    expect(bilingual('HyperLevel läuft auf http://x (lauscht auf 0.0.0.0:4711, Daten in /data)')).toBe('HyperLevel läuft auf http://x (lauscht auf 0.0.0.0:4711, Daten in /data) / HyperLevel is running at http://x (listening on 0.0.0.0:4711, data in /data)');
  });

  it('call entries and system notes in Conversations are read in English, the stored German stays', async () => {
    const { storedMessages, storedPreview } = await import('../server/i18n/stored.js');
    const req = { headers: { 'x-pghl-lang': 'en' } } as any;
    const rows = [
      { channel: 'call', status: 'completed', subject: 'Ausgehender Anruf (0:09)', body: 'Anruf an Émilie Côté · aufgezeichnet', error: '' },
      { channel: 'call', status: 'voicemail', subject: 'Voicemail (0:22)', body: 'Voicemail von +16135017854', error: '' },
      { channel: 'call', status: 'voicemail', subject: 'Voicemail (0:31)', body: 'Bitte rufen Sie mich zurück wegen dem Haus', error: '' },
      { channel: 'call', status: 'failed', subject: 'Anruf fehlgeschlagen', body: 'Anruf an +6135017854 fehlgeschlagen', error: '' },
      { channel: 'call', status: 'missed', subject: 'Verpasster Anruf', body: 'Verpasster Anruf von unbekannter Nummer (außerhalb der Geschäftszeiten)', error: '' },
      { channel: 'sms', status: 'failed', subject: '', body: 'Besetzt', error: 'Kontakt hat keine Telefonnummer' },
      { channel: 'chat', status: 'received', subject: 'Webinar-Frage: Erstkäufer', body: 'Wie hoch ist die Anzahlung?', error: '' },
    ];
    const en = storedMessages(rows, req);
    expect(en.map((m) => [m.subject, m.body])).toEqual([
      ['Outgoing call (0:09)', 'Call to Émilie Côté · recorded'],
      ['Voicemail (0:22)', 'Voicemail from +16135017854'],
      ['Voicemail (0:31)', 'Bitte rufen Sie mich zurück wegen dem Haus'],
      ['Call failed', 'Call to +6135017854 failed'],
      ['Missed call', 'Missed call from unknown number (outside business hours)'],
      ['', 'Besetzt'],
      ['Webinar question: Erstkäufer', 'Wie hoch ist die Anzahlung?'],
    ]);
    expect(en[5].error).toBe('The contact has no phone number');
    expect(storedMessages(rows, { headers: { 'x-pghl-lang': 'de' } } as any)).toBe(rows);
    expect(storedPreview([{ last_channel: 'call', last_message: 'Verpasster Anruf' }, { last_channel: 'sms', last_message: 'Besetzt' }], req).map((r) => r.last_message)).toEqual(['Missed call', 'Besetzt']);
  });

  it('the undo pop-up and the history read in English, the journal stays German', async () => {
    const c = (await t.api.post('/api/contacts', { first_name: 'Anna', last_name: 'Roy', email: 'anna.roy@example.com' })).data;
    const r = await t.api.del(`/api/contacts/${c.id}`, { 'x-pghl-lang': 'en' });
    expect(decodeURIComponent(r.headers.get('x-undo-label') ?? '')).toBe('Contact “Anna Roy” deleted');
    const list = (await t.api.get('/api/undo', { 'x-pghl-lang': 'en' })).data;
    expect(JSON.stringify(list)).toContain('Contact “Anna Roy” deleted');
    expect(JSON.stringify((await t.api.get('/api/undo', { 'x-pghl-lang': 'de' })).data)).toContain('Kontakt „Anna Roy“ gelöscht');
    const { undoText } = await import('../server/i18n/undo.js');
    expect(undoText('3 Kontakte: Tag „VIP“ hinzugefügt', 'en')).toBe('3 contacts: tag “VIP” added');
    expect(undoText('Deal „Maison Chelsea“ → Stufe „Offer“', 'en')).toBe('Deal “Maison Chelsea” → stage “Offer”');
    expect(undoText('Rückgängig: Termin „Showing“ abgesagt', 'en')).toBe('Undone: Appointment “Showing” canceled');
    expect(undoText('Kontakt „A“ Tag „x, y“ hinzugefügt, Tag „z“ entfernt', 'en')).toBe('Contact “A” tag “x, y” added, tag “z” removed');
    expect(undoText('2 Kontakte gelöscht', 'es')).toBe('2 contactos eliminados');
    expect(undoText('4 Deals als gewonnen markiert', 'es')).toBe('4 oportunidades marcadas como ganadas');
  });

  it('a browser asking for no language we have gets English', async () => {
    const r = await fetch(t.base + '/api/language', { headers: { 'x-pghl': '1', 'accept-language': 'fr-CA' } });
    expect((await r.json()).lang).toBe('en');
  });
});

describe('German server, app running in English (no language saved)', () => {
  let t: Awaited<ReturnType<typeof startTestApp>>;
  const before = process.env.PGHL_LANGUAGE;
  beforeAll(async () => {
    delete process.env.PGHL_LANGUAGE;
    t = await startTestApp();
    await t.setup();
  });
  afterAll(async () => {
    await t.close();
    if (before !== undefined) process.env.PGHL_LANGUAGE = before;
  });

  it('the assistant is "Assistant" in the Focus tab, the agent chat and the AI agents list', async () => {
    expect((await t.api.get('/api/companion/prefs')).data.name).toBe('Assistent');
    // The app starts with /api/me in the browser's language: from then on the default name follows it.
    await t.api.get('/api/me', { 'x-pghl-lang': 'en' });
    expect((await t.api.get('/api/companion/prefs', { 'x-pghl-lang': 'en' })).data.name).toBe('Assistant');
    expect((await t.api.get('/api/agent/bootstrap', { 'x-pghl-lang': 'en' })).data.default_agent.name).toBe('Assistant');
    // A language the person picked wins.
    await t.api.put('/api/me/language', { lang: 'es' });
    expect((await t.api.get('/api/agent/bootstrap')).data.default_agent.name).toBe('Asistente');
  });
});
