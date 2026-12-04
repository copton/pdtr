import { SYMPTOMS, type Entry, type EntryType } from './types';
import { toLocalIso } from './time';

const HEADER = ['timestamp', 'type', 'value'];
const TYPES: EntryType[] = ['medication', ...SYMPTOMS];

function escape(v: string): string {
  return /[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

export function toCsv(entries: Entry[]): string {
  const rows = entries.map((e) => [toLocalIso(new Date(e.ts)), e.type, String(e.value)].map(escape).join(','));
  return [HEADER.join(','), ...rows].join('\r\n') + '\r\n';
}

/** Minimal RFC 4180 parser. */
export function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += c;
  }
  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((f) => f.trim() !== ''));
}

export interface ParseResult {
  entries: Omit<Entry, 'id'>[];
  errors: string[];
}

/** Parse a CSV produced by toCsv back into entries. */
export function fromCsv(text: string): ParseResult {
  const rows = parseCsvRows(text.replace(/^﻿/, ''));
  const entries: Omit<Entry, 'id'>[] = [];
  const errors: string[] = [];
  if (rows.length === 0) return { entries, errors: ['File is empty'] };
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const [iTs, iType, iValue] = HEADER.map((h) => header.indexOf(h));
  if (iTs < 0 || iType < 0 || iValue < 0) {
    return { entries, errors: [`Expected columns: ${HEADER.join(', ')}`] };
  }
  rows.slice(1).forEach((r, n) => {
    const line = n + 2;
    const d = new Date(r[iTs]);
    const type = r[iType]?.trim() as EntryType;
    const raw = r[iValue] ?? '';
    if (isNaN(d.getTime())) return errors.push(`Line ${line}: invalid timestamp "${r[iTs]}"`);
    if (!TYPES.includes(type)) return errors.push(`Line ${line}: unknown type "${r[iType]}"`);
    let value: string | number = raw;
    if (type !== 'medication') {
      value = Number(raw);
      if (!Number.isInteger(value) || value < 1 || value > 5) return errors.push(`Line ${line}: invalid severity "${raw}"`);
    }
    entries.push({ ts: d.toISOString(), type, value });
  });
  return { entries, errors };
}

/** Identity used to skip entries that already exist when importing. */
export function entryKey(e: Omit<Entry, 'id'>): string {
  // CSV timestamps have whole-second precision, so compare at that precision.
  return `${Math.floor(Date.parse(e.ts) / 1000)}|${e.type}|${e.value}`;
}
