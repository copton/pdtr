import type { Symptom } from './types';

export interface Settings {
  doses: string[];
  defaultDose: string;
  symptomDefaults: Record<Symptom, number>;
}

const KEY = 'pdtr.settings';

const DEFAULTS: Settings = {
  doses: ['½ tablet', '1 tablet', '1½ tablets', '2 tablets'],
  defaultDose: '1 tablet',
  symptomDefaults: { leg: 3, hand: 3, speech: 3, twitching: 3, impulse: 3 },
};

function load(): Settings {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (saved) {
      return {
        ...structuredClone(DEFAULTS),
        ...saved,
        symptomDefaults: { ...DEFAULTS.symptomDefaults, ...saved.symptomDefaults },
      };
    }
  } catch {
    /* fall through to defaults */
  }
  return structuredClone(DEFAULTS);
}

export const settings: Settings = $state(load());

// Persist on every change.
$effect.root(() => {
  $effect(() => {
    localStorage.setItem(KEY, JSON.stringify(settings));
  });
});
