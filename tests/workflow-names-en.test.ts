import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestApp } from './helpers.js';

/** A workflow made from a recipe, or with no name, is named in the language of the app (the name is stored as made). */

let t: Awaited<ReturnType<typeof startTestApp>>;
beforeAll(async () => {
  t = await startTestApp();
  await t.setup();
}, 60_000);
afterAll(async () => t?.close());

describe('names of new workflows', () => {
  it('follow the app language', async () => {
    const en = await t.api.post('/api/workflows', { recipe: 'ticket_breach' }, { 'x-pghl-lang': 'en' });
    expect(en.status).toBe(200);
    expect(en.data.name).toBe('SLA breached: high priority + inform the team');
    const blank = await t.api.post('/api/workflows', {}, { 'x-pghl-lang': 'en' });
    expect(blank.data.name).toBe('New workflow');
    const de = await t.api.post('/api/workflows', { recipe: 'ticket_breach' }, { 'x-pghl-lang': 'de' });
    expect(de.data.name).toBe('SLA überschritten: Priorität hoch + Team informieren');
  });
});
