<script lang="ts">
  import { settings } from '../lib/settings.svelte';
  import { LABELS, SEVERITIES, SYMPTOMS } from '../lib/types';

  let newDose = $state('');
  let persisted: boolean | null = $state(null);
  navigator.storage?.persisted?.().then((p) => (persisted = p));

  function addDose() {
    const d = newDose.trim();
    if (!d || settings.doses.includes(d)) return;
    settings.doses.push(d);
    if (!settings.defaultDose) settings.defaultDose = d;
    newDose = '';
  }

  function removeDose(i: number) {
    const [gone] = settings.doses.splice(i, 1);
    if (settings.defaultDose === gone) settings.defaultDose = settings.doses[0] ?? '';
  }

  function move(i: number, by: number) {
    const j = i + by;
    if (j < 0 || j >= settings.doses.length) return;
    [settings.doses[i], settings.doses[j]] = [settings.doses[j], settings.doses[i]];
  }
</script>

<section class="card">
  <h2>Dose options</h2>
  <p class="hint">The selected option is the default on the log screen.</p>
  <ul class="doses">
    {#each settings.doses as d, i (d)}
      <li>
        <label class="radio">
          <input type="radio" name="default-dose" value={d} bind:group={settings.defaultDose} />
          <span>{d}</span>
        </label>
        <button type="button" class="link" aria-label="Move up" disabled={i === 0} onclick={() => move(i, -1)}>↑</button>
        <button type="button" class="link" aria-label="Move down" disabled={i === settings.doses.length - 1} onclick={() => move(i, 1)}>↓</button>
        <button type="button" class="link danger" onclick={() => removeDose(i)}>Remove</button>
      </li>
    {/each}
  </ul>
  <form class="row" onsubmit={(e) => { e.preventDefault(); addDose(); }}>
    <input type="text" placeholder="e.g. 2½ tablets" bind:value={newDose} aria-label="New dose option" />
    <button type="submit" class="secondary" disabled={!newDose.trim()}>Add</button>
  </form>
</section>

<section class="card">
  <h2>Symptom defaults</h2>
  {#each SYMPTOMS as s (s)}
    <div class="row symptom">
      <span class="name">{LABELS[s]}</span>
      <select bind:value={settings.symptomDefaults[s]} aria-label="{LABELS[s]} default">
        {#each SEVERITIES as v (v)}
          <option value={v}>{v}</option>
        {/each}
      </select>
    </div>
  {/each}
</section>

<section class="card">
  <h2>Storage</h2>
  <p class="hint">
    {#if persisted === true}
      The browser has agreed to keep this app's data.
    {:else if persisted === false}
      The browser may clear this app's data when space runs low. Add the app to your home screen and export backups regularly.
    {:else}
      Storage status unknown.
    {/if}
  </p>
</section>
