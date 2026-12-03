import { describe, expect, it } from 'vitest';
import { entryKey, fromCsv, parseCsvRows, toCsv } from './csv';
import type { Entry } from './types';

describe('csv', () => {
  const entries: Entry[] = [
    { id: 1, ts: '2026-12-03T08:00:00.000Z', type: 'medication', value: '1, "big" tablet' },
    { id: 2, ts: '2026-12-03T09:15:30.000Z', type: 'leg', value: 4 },
  ];

  it('round-trips entries, including commas and quotes', () => {
    const { entries: back, errors } = fromCsv(toCsv(entries));
    expect(errors).toEqual([]);
    expect(back).toEqual(entries.map(({ id: _, ...e }) => e));
  });

  it('writes a header and local timestamps with an offset', () => {
    const lines = toCsv(entries).trim().split('\r\n');
    expect(lines[0]).toBe('timestamp,type,value');
    expect(lines[2]).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2},leg,4$/);
  });

  it('parses quoted fields with newlines', () => {
    expect(parseCsvRows('a,"b\nc",d\n')).toEqual([['a', 'b\nc', 'd']]);
  });

  it('reports bad rows and keeps good ones', () => {
    const csv = 'timestamp,type,value\nnope,leg,3\n2026-12-03T10:00:00Z,foot,3\n2026-12-03T10:00:00Z,hand,9\n2026-12-03T10:00:00Z,hand,2\n';
    const { entries: back, errors } = fromCsv(csv);
    expect(back).toEqual([{ ts: '2026-12-03T10:00:00.000Z', type: 'hand', value: 2 }]);
    expect(errors).toHaveLength(3);
  });

  it('rejects files without the expected columns', () => {
    expect(fromCsv('a,b\n1,2\n').errors[0]).toMatch(/Expected columns/);
  });
});

describe('entryKey', () => {
  it('treats timestamps within the same second as the same entry', () => {
    expect(entryKey({ ts: '2026-12-03T08:00:00.123Z', type: 'leg', value: 2 })).toBe(
      entryKey({ ts: '2026-12-03T08:00:00.000Z', type: 'leg', value: 2 }),
    );
  });
});
