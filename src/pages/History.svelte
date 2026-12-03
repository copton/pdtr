<script lang="ts">
  import { addEntries, allEntries, deleteEntry } from '../lib/db';
  import { entryKey, fromCsv, toCsv } from '../lib/csv';
  import { saveFile } from '../lib/share';
  import { dayKey, formatDay, formatTime } from '../lib/time';
  import { LABELS, type Entry } from '../lib/types';

  let entries: Entry[] = $state([]);
  let loaded = $state(false);
  let status = $state('');
  let fileInput: HTMLInputElement;

  async function load() {
    entries = await allEntries();
    loaded = true;
  }
  load();

  const days = $derived.by(() => {
    const groups = new Map<string, { label: string; items: Entry[] }>();
    for (const e of [...entries].reverse()) {
      const d = new Date(e.ts);
      const k = dayKey(d);
      if (!groups.has(k)) groups.set(k, { label: formatDay(d), items: [] });
      groups.get(k)!.items.push(e);
    }
    return [...groups.values()];
  });

  async function remove(e: Entry) {
    const when = `${formatDay(new Date(e.ts))} ${formatTime(new Date(e.ts))}`;
    if (!confirm(`Delete ${LABELS[e.type].toLowerCase()} ${e.value} (${when})?`)) return;
    await deleteEntry(e.id!);
    load();
  }

  async function exportCsv() {
    const stamp = new Date().toISOString().slice(0, 10);
    await saveFile(`pdtr-${stamp}.csv`, toCsv(entries), 'text/csv');
  }

  async function importCsv(ev: Event) {
    const input = ev.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const { entries: parsed, errors } = fromCsv(await file.text());
    const existing = new Set(entries.map(entryKey));
    const fresh = parsed.filter((e) => !existing.has(entryKey(e)));
    if (fresh.length) await addEntries(fresh);
    const skipped = parsed.length - fresh.length;
    status =
      `Imported ${fresh.length} entr${fresh.length === 1 ? 'y' : 'ies'}` +
      (skipped ? `, skipped ${skipped} already present` : '') +
      (errors.length ? `. ${errors.length} problem(s): ${errors.slice(0, 3).join('; ')}${errors.length > 3 ? '…' : ''}` : '.');
    load();
  }
</script>

<section class="card">
  <h2>Backup</h2>
  <p class="hint">Your log lives only on this device. Export regularly and keep the CSV in your files.</p>
  <div class="row">
    <button type="button" class="primary" disabled={!entries.length} onclick={exportCsv}>Export CSV</button>
    <button type="button" class="secondary" onclick={() => fileInput.click()}>Import CSV</button>
    <input bind:this={fileInput} type="file" accept=".csv,text/csv" hidden onchange={importCsv} />
  </div>
  {#if status}<p class="hint">{status}</p>{/if}
</section>

{#if loaded && !entries.length}
  <section class="card"><p class="hint">No entries yet.</p></section>
{/if}

{#each days as day (day.label)}
  <section class="card">
    <h2>{day.label}</h2>
    <ul class="entries">
      {#each day.items as e (e.id)}
        <li>
          <span class="t">{formatTime(new Date(e.ts))}</span>
          <span>{LABELS[e.type]}</span>
          <span class="v">{e.value}</span>
          <button type="button" class="link danger" aria-label="Delete" onclick={() => remove(e)}>Delete</button>
        </li>
      {/each}
    </ul>
  </section>
{/each}
