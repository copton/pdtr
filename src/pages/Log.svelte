<script lang="ts">
  import { settings } from '../lib/settings.svelte';
  import { addEntry, deleteEntry, entriesSince } from '../lib/db';
  import { fromInputValue, toInputValue, formatTime } from '../lib/time';
  import { LABELS, SEVERITIES, SYMPTOMS, type Entry, type EntryType, type Symptom } from '../lib/types';

  // --- time -----------------------------------------------------------------
  // While `picked` is null the time follows the clock; once edited it stays put
  // (handy for back-logging several things) until "Now" is tapped.
  let now = $state(new Date());
  let picked: string | null = $state(null);

  $effect(() => {
    const t = setInterval(() => (now = new Date()), 10_000);
    return () => clearInterval(t);
  });

  const timeValue = $derived(picked ?? toInputValue(now));
  // Day and time are edited separately; `picked` keeps the combined "YYYY-MM-DDTHH:mm".
  const dayPart = $derived(timeValue.slice(0, 10));
  const clockPart = $derived(timeValue.slice(11, 16));
  const nowValue = $derived(toInputValue(now));

  function setDay(day: string) {
    picked = `${day}T${clockPart}`;
  }

  function setClock(clock: string) {
    picked = `${dayPart}T${clock}`;
  }

  function shift(minutes: number) {
    const d = fromInputValue(timeValue) ?? new Date();
    d.setMinutes(d.getMinutes() + minutes);
    picked = toInputValue(d);
  }

  function entryTime(): Date | null {
    const d = picked === null ? new Date() : fromInputValue(picked);
    d?.setMilliseconds(0); // match the whole-second precision of the CSV export
    return d;
  }

  // --- selections -------------------------------------------------------------
  let dose = $state(settings.doses.includes(settings.defaultDose) ? settings.defaultDose : settings.doses[0]);
  let severity: Record<Symptom, number> = $state({ ...settings.symptomDefaults });

  // --- logging --------------------------------------------------------------
  let message: { text: string; error?: boolean; undoId?: number } | null = $state(null);
  let messageTimer: ReturnType<typeof setTimeout> | undefined;
  let today: Entry[] = $state([]);

  function flash(m: NonNullable<typeof message>) {
    message = m;
    clearTimeout(messageTimer);
    messageTimer = setTimeout(() => (message = null), 6000);
  }

  async function loadToday() {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    today = (await entriesSince(start.toISOString())).reverse();
  }
  loadToday();

  async function log(type: EntryType, value: string | number) {
    const d = entryTime();
    if (!d) return flash({ text: 'Please enter a valid time.', error: true });
    if (d.getTime() > Date.now() + 60_000) return flash({ text: 'That time is in the future.', error: true });
    try {
      const id = await addEntry({ ts: d.toISOString(), type, value });
      navigator.vibrate?.(30);
      flash({ text: `Logged ${LABELS[type].toLowerCase()} ${value} at ${formatTime(d)}`, undoId: id });
      // Back to defaults for the next entry.
      if (type === 'medication') dose = settings.defaultDose;
      else severity[type] = settings.symptomDefaults[type];
      loadToday();
    } catch (e) {
      flash({ text: `Could not save: ${(e as Error).message}`, error: true });
    }
  }

  async function undo(id: number) {
    await deleteEntry(id);
    message = null;
    loadToday();
  }
</script>

<section class="card time">
  <h2>Time</h2>
  <div class="row when">
    <input class="day" type="date" aria-label="Day" value={dayPart} max={nowValue.slice(0, 10)}
      oninput={(e) => setDay(e.currentTarget.value)} />
    <input class="clock" type="time" aria-label="Time" value={clockPart}
      max={dayPart === nowValue.slice(0, 10) ? nowValue.slice(11, 16) : undefined}
      oninput={(e) => setClock(e.currentTarget.value)} />
  </div>
  <div class="row quick">
    <button type="button" class="secondary" onclick={() => shift(-15)}>−15 min</button>
    <button type="button" class="secondary" onclick={() => shift(-60)}>−1 h</button>
    <button type="button" class="secondary" disabled={picked === null} onclick={() => (picked = null)}>Now</button>
  </div>
  {#if picked !== null}
    <p class="hint">Logging at a fixed time — tap “Now” to go back to the current time.</p>
  {/if}
</section>

<section class="card">
  <h2>Medication</h2>
  <div class="row">
    <select bind:value={dose} aria-label="Dose" disabled={settings.doses.length === 0}>
      {#each settings.doses as d (d)}
        <option value={d}>{d}</option>
      {/each}
    </select>
    <button type="button" class="primary" disabled={!dose} onclick={() => log('medication', dose)}>Log intake</button>
  </div>
  {#if settings.doses.length === 0}
    <p class="hint">Add dose options under <a href="#/settings">Settings</a>.</p>
  {/if}
</section>

<section class="card">
  <h2>Symptoms</h2>
  {#each SYMPTOMS as s (s)}
    <div class="row symptom">
      <span class="name">{LABELS[s]}</span>
      <select bind:value={severity[s]} aria-label="{LABELS[s]} severity">
        {#each SEVERITIES as v (v)}
          <option value={v}>{v}</option>
        {/each}
      </select>
      <button type="button" class="primary" onclick={() => log(s, severity[s])}>Log {LABELS[s].toLowerCase()}</button>
    </div>
  {/each}
</section>

{#if today.length}
  <section class="card">
    <h2>Today</h2>
    <ul class="entries">
      {#each today as e (e.id)}
        <li><span class="t">{formatTime(new Date(e.ts))}</span> <span>{LABELS[e.type]}</span> <span class="v">{e.value}</span></li>
      {/each}
    </ul>
  </section>
{/if}

{#if message}
  <div class="toast" class:error={message.error} role="status">
    <span>{message.text}</span>
    {#if message.undoId !== undefined}
      {@const id = message.undoId}
      <button type="button" class="link" onclick={() => undo(id)}>Undo</button>
    {/if}
  </div>
{/if}
