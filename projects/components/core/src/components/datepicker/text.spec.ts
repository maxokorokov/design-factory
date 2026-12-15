import { describe, expect, it } from 'vitest';
import { createDate as d } from './date';
import { getDatepickerTextAdapter } from './text';

describe('datepicker text adapters', () => {
  describe('iso', () => {
    const { parse, format } = getDatepickerTextAdapter('iso');

    it('parses and formats YYYY-MM-DD', () => {
      expect(parse(' 2026-05-20 ')).toEqual(d(2026, 5, 20));
      expect(format(d(26, 5, 2))).toBe('0026-05-02');
      expect(format(null)).toBe('');
    });

    it('rejects other spellings and invalid dates', () => {
      for (const text of ['', '2026-5-20', '2026/05/20', '20-05-2026', '2026-02-30', '0000-01-01', '2026-05-20x']) {
        expect(parse(text), text).toBeNull();
      }
    });
  });

  describe('day-first and month-first', () => {
    const dayFirst = getDatepickerTextAdapter('day-first');
    const monthFirst = getDatepickerTextAdapter('month-first');

    it('accepts unpadded parts and /, . or - separators', () => {
      for (const text of ['05/03/2026', '5/3/2026', '5.3.2026', '05-03-2026']) {
        expect(dayFirst.parse(text), text).toEqual(d(2026, 3, 5));
        expect(monthFirst.parse(text), text).toEqual(d(2026, 5, 3));
      }
    });

    it('formats with padding and slashes', () => {
      expect(dayFirst.format(d(2026, 3, 5))).toBe('05/03/2026');
      expect(monthFirst.format(d(2026, 3, 5))).toBe('03/05/2026');
    });

    it('rejects mixed separators, short years and invalid dates', () => {
      for (const text of ['05/03-2026', '05/03/26', '31/02/2026', '2026-03-05', '']) {
        expect(dayFirst.parse(text), text).toBeNull();
      }
      expect(monthFirst.parse('31/12/2026')).toBeNull();
    });
  });
});
