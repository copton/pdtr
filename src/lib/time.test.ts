import { describe, expect, it } from 'vitest';
import { fromInputValue, toInputValue, toLocalIso } from './time';

describe('time', () => {
  it('round-trips datetime-local values in local time', () => {
    const d = new Date(2026, 11, 3, 7, 5);
    expect(toInputValue(d)).toBe('2026-12-03T07:05');
    expect(fromInputValue('2026-12-03T07:05')?.getTime()).toBe(d.getTime());
  });

  it('rejects garbage', () => {
    expect(fromInputValue('')).toBeNull();
    expect(fromInputValue('tomorrow')).toBeNull();
  });

  it('formats local ISO strings that parse back to the same instant', () => {
    const d = new Date('2026-06-15T12:34:56Z');
    const s = toLocalIso(d);
    expect(s).toMatch(/[+-]\d{2}:\d{2}$/);
    expect(new Date(s).getTime()).toBe(d.getTime());
  });
});
