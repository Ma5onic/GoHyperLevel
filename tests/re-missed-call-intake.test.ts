import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { missedCallIntakeSteps } from '../server/modules/re-missed-call-intake.js';
import { contactOf, newApp, readRun, resume, results, runWorkflow, type T } from './wfx-helpers.js';

/** Real estate template "missed call, text to ask why, brief the agent" and the reply text of "Warten auf Antwort". */

let t: T;
beforeAll(async () => {
  t = await newApp();
});
afterAll(() => t.close());
afterEach(() => {
  delete t.app.services.wfxNow;
  delete t.app.services.aiRun;
});
const at = (iso: string) => (t.app.services.wfxNow = () => Date.parse(iso));

const reply = (contactId: string, body: string, created: string) => {
  let conv = t.app.db.get('SELECT id FROM conversations WHERE contact_id = ?', contactId)?.id;
  if (!conv) {
    conv = `c-${contactId}`;
    t.app.db.insert('conversations', { id: conv, location_id: t.api.location, contact_id: contactId, unread: 0, last_message_at: created, created_at: created });
  }
  t.app.db.insert('messages', { id: `m-${Math.random().toString(36).slice(2)}`, location_id: t.api.location, conversation_id: conv, contact_id: contactId, channel: 'sms', direction: 'in', subject: '', body, status: 'received', error: '', source: 'eingehend', created_at: created });
};

describe('wait_reply hands over the reply text', () => {
  it('collects every text sent within the gather window into var.reply', async () => {
    at('2026-05-04T08:00:00Z');
    const steps = [{ type: 'wait_reply', channel: 'sms', timeout_amount: 1, timeout_unit: 'days', check_every: 5, gather_minutes: 5 }];
    const a = await runWorkflow(t, steps);
    expect(a.run.status).toBe('waiting');
    reply(a.contact.id, 'Hi, looking to buy', '2026-05-04T08:10:00.000Z');
    at('2026-05-04T08:11:00Z');
    await resume(t, a.run.id);
    // first reply seen: still gathering
    expect(readRun(t, a.wf.id).run.status).toBe('waiting');
    reply(a.contact.id, 'a house in Chelsea under 600k', '2026-05-04T08:13:00.000Z');
    at('2026-05-04T08:16:30Z');
    await resume(t, a.run.id);
    const done = readRun(t, a.wf.id);
    expect(done.run.status).toBe('completed');
    expect(done.vars).toMatchObject({ replied: true, reply: 'Hi, looking to buy\na house in Chelsea under 600k' });
    expect(done.vars._waits ?? {}).toEqual({});
  });

  it('without gathering it continues on the first reply, and a timeout leaves reply empty', async () => {
    at('2026-05-05T08:00:00Z');
    const a = await runWorkflow(t, [{ type: 'wait_reply', timeout_amount: 1, timeout_unit: 'hours' }]);
    reply(a.contact.id, 'yes', '2026-05-05T08:01:00.000Z');
    at('2026-05-05T08:05:00Z');
    await resume(t, a.run.id);
    expect(readRun(t, a.wf.id).vars).toMatchObject({ replied: true, reply: 'yes' });
    const b = await runWorkflow(t, [{ type: 'wait_reply', timeout_amount: 1, timeout_unit: 'hours' }]);
    at('2026-05-05T09:30:00Z');
    await resume(t, b.run.id);
    expect(readRun(t, b.wf.id).vars).toMatchObject({ replied: false, reply: '' });
  });
});

describe('real estate missed call template', () => {
  it('is offered as a template on the missed call trigger and saves as a draft', async () => {
    const meta = await t.api.get('/api/workflows/meta');
    expect(meta.data.recipes.map((r: any) => r.key)).toContain('re_missed_call_intake');
    const wf = (await t.api.post('/api/workflows', { recipe: 're_missed_call_intake' })).data;
    expect(wf).toMatchObject({ status: 'draft', trigger: { type: 'call.missed' }, settings: { allow_reentry: true } });
    expect(wf.steps.map((s: any) => s.type)).toEqual(['add_tag', 'send_sms', 'wait_reply', 'if']);
    expect(wf.steps[1].body).toMatch(/STOP/);
  });

  it('reads the reply into fields, tags the lead and briefs the agent', async () => {
    const calls: any[] = [];
    t.app.services.aiRun = async (i: any) => {
      calls.push(i);
      const out = i.schema.properties.summary
        ? { summary: '- Wants to buy a 3 bedroom house in Chelsea\n- Budget 550k to 600k, pre-approved\n- Moving this summer' }
        : { lead_type: 'buyer', listing: null, price_range: '550k to 600k', areas: 'Chelsea', property_type: 'house', bedrooms: 3, features: 'garage', timeline: 'this summer', preapproved: true, callback_time: 'after 5pm' };
      return { text: JSON.stringify(out), model: 'test' };
    };
    at('2026-06-01T14:00:00Z');
    const r = await runWorkflow(t, missedCallIntakeSteps(), { contact: { phone: '+18195550100' }, event: { callId: 'call1' } });
    expect(r.run.status).toBe('waiting');
    reply(r.contact.id, 'Hi! Looking for a 3 bed house in Chelsea, 550-600k, pre-approved, moving this summer. Garage please. Call after 5pm', '2026-06-01T14:20:00.000Z');
    at('2026-06-01T14:21:00Z');
    await resume(t, r.run.id);
    at('2026-06-01T14:27:00Z');
    await resume(t, r.run.id);
    const done = readRun(t, r.wf.id);
    expect(done.run.status).toBe('completed');
    // the AI got the reply as data
    expect(calls[0].user).toContain('3 bed house in Chelsea');
    const c = contactOf(t, r.contact.id);
    expect(c.custom).toMatchObject({ re_lead_type: 'buyer', re_price_range: '550k to 600k', re_areas: 'Chelsea', re_bedrooms: '3', re_timeline: 'this summer', re_preapproved: 'true' });
    expect(c.custom.re_listing).toBeUndefined();
    expect(c.tags).toEqual(expect.arrayContaining(['lead', 'missed-call', 'buyer', 'missed-call-replied']));
    expect(c.tags).not.toContain('seller');
    const task = t.app.db.get<any>('SELECT * FROM tasks WHERE contact_id = ? ORDER BY created_at DESC', r.contact.id);
    expect(task.title).toBe('Call back Erika Muster (+18195550100): buyer');
    expect(task.description).toContain('Wants to buy a 3 bedroom house in Chelsea');
    expect(task.description).toContain('Price range: 550k to 600k');
    expect(task.description).toContain('Listing: -');
    const note = t.app.db.get<any>('SELECT body FROM notes WHERE contact_id = ?', r.contact.id);
    expect(note.body).toContain('Budget 550k to 600k');
  });

  it('still leaves a callback task when nobody replies', async () => {
    at('2026-06-02T14:00:00Z');
    const r = await runWorkflow(t, missedCallIntakeSteps(), { contact: { phone: '+16135550101' }, event: { callId: 'call2' } });
    at('2026-06-02T18:01:00Z');
    await resume(t, r.run.id);
    const done = readRun(t, r.wf.id);
    expect(done.run.status).toBe('completed');
    expect(results(done.log).join(' ')).not.toMatch(/KI/);
    const task = t.app.db.get<any>('SELECT title FROM tasks WHERE contact_id = ?', r.contact.id);
    expect(task.title).toMatch(/no text reply yet/);
  });
});
