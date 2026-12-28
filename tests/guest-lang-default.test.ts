import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// Defaults are read when modules load, so the environment is set before the imports.
vi.hoisted(() => {
  process.env.PGHL_LANGUAGE = 'en';
  process.env.PGHL_CURRENCY = 'CAD';
  process.env.PGHL_REGION = 'CA';
});

import { centsToMoney } from '../server/core/util.js';
import { messagePage, publicPage } from '../server/core/page.js';
import { formatInTz } from '../server/core/time.js';
import { acceptGuestLang, guestLangOf, guestT } from '../server/i18n/guest.js';
import { startTestApp } from './helpers.js';

/** Customer pages (settings.guest_lang) on an installation with PGHL_LANGUAGE=en in Canada. */
let t: Awaited<ReturnType<typeof startTestApp>>;
beforeAll(async () => {
  t = await startTestApp();
  await t.setup();
});
afterAll(async () => {
  await t.close();
  for (const k of ['PGHL_LANGUAGE', 'PGHL_CURRENCY', 'PGHL_REGION']) delete process.env[k];
});

describe('customer pages follow PGHL_LANGUAGE until a language is chosen', () => {
  it('uses English when the sub-account has not chosen, and the choice when it has', async () => {
    expect(guestLangOf(t.app, t.api.location)).toBe('en');
    expect((await t.api.get('/api/location')).data.guest_lang).toBe('en');
    await t.api.patch('/api/location', { settings: { guest_lang: 'de' } });
    expect(guestLangOf(t.app, t.api.location)).toBe('de');
  });
  it('falls back to English for a browser that asks for none of the languages', () => {
    expect(acceptGuestLang('fr-CA')).toBe('en');
    expect(acceptGuestLang('de-DE')).toBe('de');
  });
  it('writes dates and amounts the Canadian way', () => {
    const g = guestT('en');
    expect(g.intl).toBe('en-CA');
    expect(centsToMoney(123456, 'CAD', g.intl)).toBe('$1,234.56');
    expect(formatInTz('2026-04-03T18:30:00Z', 'America/Toronto', {}, g.intl)).toMatch(/Apr 3, 2026/);
  });
  it('leaves a page with its own language alone and translates the others', () => {
    expect(publicPage({ lang: 'de', title: 'Nicht gefunden', body: '<p>Nicht gefunden</p>' })).toContain('<p>Nicht gefunden</p>');
    expect(messagePage('Nicht gefunden', 'Diese Seite gibt es nicht.')).toContain('<html lang="en">');
    expect(messagePage('Nicht gefunden', 'Diese Seite gibt es nicht.')).not.toContain('Nicht gefunden');
  });
});
