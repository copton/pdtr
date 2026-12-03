export const SYMPTOMS = ['leg', 'hand', 'speech'] as const;
export type Symptom = (typeof SYMPTOMS)[number];
export type EntryType = 'medication' | Symptom;

export const LABELS: Record<EntryType, string> = {
  medication: 'Medication',
  leg: 'Leg',
  hand: 'Hand',
  speech: 'Speech',
};

export const SEVERITIES = [1, 2, 3, 4, 5] as const;

/**
 * One log entry.
 * - medication: value is the dose label, e.g. "1 tablet"
 * - leg / hand / speech: value is the severity 1–5
 */
export interface Entry {
  id?: number;
  /** UTC ISO-8601 timestamp of when it happened (not when it was logged). */
  ts: string;
  type: EntryType;
  value: string | number;
}
