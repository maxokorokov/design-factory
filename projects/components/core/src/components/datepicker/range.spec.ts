import { describe, expect, it } from 'vitest';
import { createDate as d } from './date';
import { getPreviewEnd, getRangeFlags, selectRangeDate } from './range';

const empty = { start: null, end: null };

describe('datepicker range rules', () => {
  describe('selectRangeDate()', () => {
    it('starts a range, then completes it', () => {
      const started = selectRangeDate(empty, d(2026, 3, 10));
      expect(started).toEqual({ start: d(2026, 3, 10), end: null });
      expect(selectRangeDate(started, d(2026, 3, 14))).toEqual({ start: d(2026, 3, 10), end: d(2026, 3, 14) });
    });

    it('completes a one-day range on the start', () => {
      const range = { start: d(2026, 3, 10), end: null };
      expect(selectRangeDate(range, d(2026, 3, 10))).toEqual({ start: d(2026, 3, 10), end: d(2026, 3, 10) });
    });

    it('restarts before the start or once the range is complete', () => {
      expect(selectRangeDate({ start: d(2026, 3, 10), end: null }, d(2026, 3, 5))).toEqual({
        start: d(2026, 3, 5),
        end: null
      });
      expect(selectRangeDate({ start: d(2026, 3, 10), end: d(2026, 3, 12) }, d(2026, 3, 20))).toEqual({
        start: d(2026, 3, 20),
        end: null
      });
    });

    it('replaces a partial start without previewing or setting an end', () => {
      const range = { start: d(2026, 3, 10), end: null };
      const later = d(2026, 3, 14);
      expect(getPreviewEnd(range, later, 'start')).toBeNull();
      expect(selectRangeDate(range, later, 'start')).toEqual({ start: later, end: null });
      expect(selectRangeDate(range, later, 'end')).toEqual({ start: range.start, end: later });
    });

    it('replaces the edited endpoint while the range stays ordered', () => {
      const range = { start: d(2026, 3, 10), end: d(2026, 3, 12) };
      expect(selectRangeDate(range, d(2026, 3, 20), 'end')).toEqual({ start: d(2026, 3, 10), end: d(2026, 3, 20) });
      expect(selectRangeDate(range, d(2026, 3, 5), 'end')).toEqual({ start: d(2026, 3, 5), end: null });
      expect(selectRangeDate(range, d(2026, 3, 5), 'start')).toEqual({ start: d(2026, 3, 5), end: d(2026, 3, 12) });
      expect(selectRangeDate(range, d(2026, 3, 20), 'start')).toEqual({ start: d(2026, 3, 20), end: null });
      expect(selectRangeDate({ start: null, end: d(2026, 3, 12) }, d(2026, 3, 1), 'start')).toEqual({
        start: d(2026, 3, 1),
        end: d(2026, 3, 12)
      });
      expect(selectRangeDate({ start: null, end: null }, d(2026, 3, 12), 'end')).toEqual({
        start: null,
        end: d(2026, 3, 12)
      });
    });
  });

  describe('getPreviewEnd()', () => {
    const start = d(2026, 3, 10);

    it('previews a candidate after the start while choosing the end', () => {
      expect(getPreviewEnd({ start, end: null }, d(2026, 3, 12))).toEqual(d(2026, 3, 12));
    });

    it('does not preview otherwise', () => {
      expect(getPreviewEnd(empty, d(2026, 3, 12))).toBeNull();
      expect(getPreviewEnd({ start, end: null }, start)).toBeNull();
      expect(getPreviewEnd({ start, end: null }, d(2026, 3, 9))).toBeNull();
      expect(getPreviewEnd({ start, end: null }, null)).toBeNull();
      expect(getPreviewEnd({ start, end: d(2026, 3, 11) }, d(2026, 3, 12))).toBeNull();
    });
  });

  describe('getRangeFlags()', () => {
    const range = { start: d(2026, 3, 10), end: d(2026, 3, 12) };

    it('flags the endpoints and the days in between', () => {
      expect(getRangeFlags(d(2026, 3, 10), range, null)).toEqual({
        rangeStart: true,
        rangeEnd: false,
        inRange: true,
        inPreview: false
      });
      expect(getRangeFlags(d(2026, 3, 11), range, null)).toEqual({
        rangeStart: false,
        rangeEnd: false,
        inRange: true,
        inPreview: false
      });
      expect(getRangeFlags(d(2026, 3, 12), range, null).rangeEnd).toBe(true);
      expect(getRangeFlags(d(2026, 3, 13), range, null).inRange).toBe(false);
    });

    it('does not fill a reversed range', () => {
      const reversed = { start: d(2026, 3, 12), end: d(2026, 3, 10) };
      expect(getRangeFlags(d(2026, 3, 11), reversed, null).inRange).toBe(false);
      expect(getRangeFlags(d(2026, 3, 12), reversed, null).rangeStart).toBe(true);
    });

    it('flags the preview from the start to the preview end', () => {
      const partial = { start: d(2026, 3, 10), end: null };
      const preview = d(2026, 3, 12);
      expect(getRangeFlags(d(2026, 3, 10), partial, preview).inPreview).toBe(true);
      expect(getRangeFlags(d(2026, 3, 12), partial, preview).inPreview).toBe(true);
      expect(getRangeFlags(d(2026, 3, 13), partial, preview).inPreview).toBe(false);
      expect(getRangeFlags(d(2026, 3, 11), partial, preview).inRange).toBe(false);
    });
  });
});
