import { spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestApp } from './helpers.js';

/** AI agent templates in English: the gallery, an agent made from a template, and npm run content-lang for agents made in German. */

let t: Awaited<ReturnType<typeof startTestApp>>;
const dir = mkdtempSync(join(tmpdir(), 'pghl-agent-tpl-'));
beforeAll(async () => {
  // The database where npm run content-lang looks for it (PGHL_DATA_DIR/pghl.db).
  t = await startTestApp({ dataDir: dir, dbFile: join(dir, 'pghl.db') });
  await t.setup();
}, 60_000);
afterAll(async () => t?.close());

describe('agent templates in English', () => {
  it('an agent made from a template in English gets English name, description and starters', async () => {
    const en = await t.api.post('/api/agents', { template: 'sales' }, { 'x-pghl-lang': 'en' });
    expect(en.status).toBe(200);
    expect(en.data.name).toBe('Sales assistant');
    expect(en.data.starters[0]).toBe('Which deals should I work on today?');
    // the instructions follow the server's prompt language (German here, PGHL_LANGUAGE unset), not the browser's
    expect(en.data.instructions).toMatch(/^Du unterstützt/);
    const gallery = await t.api.get('/api/agents/templates', { 'x-pghl-lang': 'en' });
    expect(gallery.data.find((x: any) => x.key === 'support').starters[0]).toBe('Which tickets are urgent?');
    // Made in German, then renamed by npm run content-lang.
    const de = await t.api.post('/api/agents', { template: 'support' }, { 'x-pghl-lang': 'de' });
    expect(de.data.starters[0]).toBe('Welche Tickets sind dringend?');
    const r = spawnSync(process.execPath, ['--import', 'tsx', 'server/cli/content-lang.ts', '--lang=en'], { env: { ...process.env, PGHL_DATA_DIR: dir, PGHL_SECRET: 'test-secret' }, encoding: 'utf8' });
    expect(r.status, r.stderr).toBe(0);
    const after = await t.api.get(`/api/agents/${de.data.id}`);
    expect(after.data).toMatchObject({ name: 'Support agent', starters: ['Which tickets are urgent?', 'Answer the open request I am looking at', "Summarize this week's complaints"] });
    expect(after.data.description).toMatch(/^Answers customer/);
    expect(after.data.instructions).toMatch(/^You help with customer enquiries/);
  }, 60_000);
});
