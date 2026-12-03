<script lang="ts">
  import Log from './pages/Log.svelte';
  import History from './pages/History.svelte';
  import Settings from './pages/Settings.svelte';
  import { requestPersistence } from './lib/db';

  const pages = { log: 'Log', history: 'History', settings: 'Settings' } as const;
  type Page = keyof typeof pages;

  function current(): Page {
    const h = location.hash.replace(/^#\/?/, '');
    return h in pages ? (h as Page) : 'log';
  }

  let page: Page = $state(current());

  $effect(() => {
    const onHash = () => (page = current());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  });

  // Ask once to keep our data safe from storage eviction.
  requestPersistence();
</script>

<main>
  {#if page === 'log'}
    <Log />
  {:else if page === 'history'}
    <History />
  {:else}
    <Settings />
  {/if}
</main>

<nav>
  {#each Object.entries(pages) as [key, label] (key)}
    <a href="#/{key}" class:active={page === key} aria-current={page === key ? 'page' : undefined}>{label}</a>
  {/each}
</nav>
