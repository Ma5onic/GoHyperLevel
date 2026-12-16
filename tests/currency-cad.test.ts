import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { startTestApp } from './helpers.js';
import { centsToMoney } from '../server/core/util.js';
import { currencyCode, installCurrency, installRegion, locationCurrency, locationRegion, regionCode } from '../server/core/money.js';

/**
 * Canadian dollars: the installation default (PGHL_CURRENCY / PGHL_REGION), a default currency and country per
 * sub-account (Settings > Company) that new deals start with, and amounts written in the country's format.
 */

const env = { lang: process.env.PGHL_LANGUAGE, cur: process.env.PGHL_CURRENCY, region: process.env.PGHL_REGION };
afterEach(() => {
  if (env.lang === undefined) delete process.env.PGHL_LANGUAGE;
  else process.env.PGHL_LANGUAGE = env.lang;
  if (env.cur === undefined) delete process.env.PGHL_CURRENCY;
  else process.env.PGHL_CURRENCY = env.cur;
  if (env.region === undefined) delete process.env.PGHL_REGION;
  else process.env.PGHL_REGION = env.region;
});

describe('money helpers', () => {
  it('checks codes and falls back to the installation currency', () => {
    expect(currencyCode('cad')).toBe('CAD');
    expect(currencyCode('dollars')).toBe('');
    delete process.env.PGHL_CURRENCY;
    expect(installCurrency()).toBe('EUR');
    process.env.PGHL_CURRENCY = 'CAD';
    expect(installCurrency()).toBe('CAD');
    expect(locationCurrency({ settings: {} })).toBe('CAD');
    expect(locationCurrency({ settings: { currency: 'USD' } })).toBe('USD');
    process.env.PGHL_CURRENCY = 'nonsense';
    expect(installCurrency()).toBe('EUR');
  });

  it('takes the country from PGHL_REGION, else from the currency, never from the language alone', () => {
    delete process.env.PGHL_REGION;
    expect(regionCode('ca')).toBe('CA');
    expect(regionCode('Canada')).toBe('');
    process.env.PGHL_CURRENCY = 'CAD';
    expect(installRegion()).toBe('CA');
    process.env.PGHL_CURRENCY = 'USD';
    expect(installRegion()).toBe('US');
    process.env.PGHL_CURRENCY = 'EUR';
    expect(installRegion()).toBe('');
    process.env.PGHL_REGION = 'ca';
    expect(installRegion()).toBe('CA');
    expect(locationRegion({ settings: { region: 'US' } })).toBe('US');
    delete process.env.PGHL_REGION;
    expect(locationRegion({ settings: { currency: 'CAD' } })).toBe('CA');
  });

  it('writes amounts in the format of the country', () => {
    process.env.PGHL_LANGUAGE = 'en';
    delete process.env.PGHL_REGION;
    process.env.PGHL_CURRENCY = 'CAD';
    expect(centsToMoney(123456)).toBe('$1,234.56');
    expect(centsToMoney(123456, 'USD')).toBe('US$1,234.56');
    process.env.PGHL_CURRENCY = 'USD';
    expect(centsToMoney(123456)).toBe('$1,234.56');
    expect(centsToMoney(123456, 'CAD')).toBe('CA$1,234.56');
    process.env.PGHL_LANGUAGE = 'de';
    delete process.env.PGHL_CURRENCY;
    expect(centsToMoney(123456).replace(/\s/g, ' ')).toBe('1.234,56 €');
  });
});

describe('sub-account default currency', () => {
  let t: Awaited<ReturnType<typeof startTestApp>>;
  let pipe: any;
  let contactId = '';
  beforeAll(async () => {
    t = await startTestApp();
    await t.setup();
    pipe = (await t.api.post('/api/pipelines', { name: 'Sales', stages: ['New', 'Offer'] })).data;
    contactId = (await t.api.post('/api/contacts', { first_name: 'Chloé', email: 'chloe@example.com' })).data.id;
  });
  afterAll(() => t.close());

  it('is set in the company settings, shown in /api/me and used by new deals', async () => {
    expect((await t.api.get('/api/location')).data.currency).toBe('EUR');
    expect((await t.api.patch('/api/location', { currency: 'dollars' })).status).toBe(400);
    const r = await t.api.patch('/api/location', { currency: 'cad' });
    expect(r.status, JSON.stringify(r.data)).toBe(200);
    expect(r.data).toMatchObject({ currency: 'CAD', region: 'CA' });
    expect(r.data.settings.currency).toBe('CAD');
    const me = (await t.api.get('/api/me')).data;
    expect(me.locations.find((l: any) => l.id === t.api.location)?.currency).toBe('CAD');

    const plain = (await t.api.post('/api/opportunities', { pipeline_id: pipe.id, contact_id: contactId, value: 450000 })).data;
    expect(plain.currency).toBe('CAD');
    const usd = (await t.api.post('/api/opportunities', { pipeline_id: pipe.id, contact_id: contactId, value: 1, currency: 'USD' })).data;
    expect(usd.currency).toBe('USD');

    expect(me.locations.find((l: any) => l.id === t.api.location)?.region).toBe('CA');

    // the country can be set on its own: a Canadian dollar account formatted for the US
    expect((await t.api.patch('/api/location', { region: 'Canada' })).status).toBe(400);
    const us = await t.api.patch('/api/location', { region: 'us' });
    expect(us.data).toMatchObject({ currency: 'CAD', region: 'US' });

    // empty = back to the installation's defaults
    const reset = (await t.api.patch('/api/location', { currency: '', region: '' })).data;
    expect(reset).toMatchObject({ currency: 'EUR', region: '' });
  });
});
