import { afterEach, describe, expect, it } from 'vitest';
import { defaultDialCode, dialCode, locationDialCode, normalizePhone } from '../server/core/util.js';

/**
 * Numbers typed without a country code get the sub-account's or the installation's country: in Canada and the US a
 * 10-digit number is +1, in Germany the national 0 becomes +49 as before.
 */
const env = { region: process.env.PGHL_REGION, cur: process.env.PGHL_CURRENCY };
afterEach(() => {
  if (env.region === undefined) delete process.env.PGHL_REGION;
  else process.env.PGHL_REGION = env.region;
  if (env.cur === undefined) delete process.env.PGHL_CURRENCY;
  else process.env.PGHL_CURRENCY = env.cur;
});

describe('phone numbers without a country code', () => {
  it('treats 10 digits as +1 in North America', () => {
    for (const n of ['6135550123', '613-555-0123', '(613) 555-0123', '613.555.0123', '1 613 555 0123', '+1 613 555 0123']) {
      expect(normalizePhone(n, '+1')).toBe('+16135550123');
    }
    expect(normalizePhone('011 44 20 7946 0958', '+1')).toBe('+442079460958');
    expect(normalizePhone('+49 30 1234567', '+1')).toBe('+49301234567');
    expect(normalizePhone('555-0123', '+1')).toBe('5550123'); // no area code: stays invalid, never dialled as another country
    expect(normalizePhone('442079460958', '+1')).toBe('+442079460958'); // longer than 11 digits: its own country code
  });

  it('keeps the German rules', () => {
    expect(normalizePhone('030 1234567', '+49')).toBe('+49301234567');
    expect(normalizePhone('+49 (0)30 1234567', '+49')).toBe('+49301234567');
    expect(normalizePhone('0049 151 1234567', '+49')).toBe('+491511234567');
  });

  it('takes the default from the country, PGHL_REGION, then PGHL_CURRENCY, then +49', () => {
    delete process.env.PGHL_REGION;
    delete process.env.PGHL_CURRENCY;
    expect(defaultDialCode()).toBe('+49');
    expect(normalizePhone('030 1234567')).toBe('+49301234567');
    process.env.PGHL_CURRENCY = 'CAD';
    expect(defaultDialCode()).toBe('+1');
    process.env.PGHL_REGION = 'ca';
    expect(normalizePhone('613 555 0123')).toBe('+16135550123');
    expect(dialCode('US')).toBe('+1');
    expect(dialCode('Canada')).toBe('');
    expect(locationDialCode({ settings: { region: 'DE' } })).toBe('+49');
    expect(locationDialCode({ settings: {} })).toBe('+1');
  });
});
