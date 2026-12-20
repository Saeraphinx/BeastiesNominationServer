<script lang="ts">
  import type { Snippet } from "svelte";
  import type { ClassValue } from "svelte/elements";
  import { fade, fly } from "svelte/transition";

  let {
    showDialog = $bindable(true),
    children,
    class: className,
    contentClass,
  }: {
    showDialog: boolean;
    children: Snippet;
    class?: ClassValue;
    contentClass?: ClassValue;
  } = $props();
</script>

{#if showDialog}
  <div transition:fade={{ duration: 150 }} class="fixed inset-0 z-10 flex-col-center bg-black/30 {className}" role="presentation" onclick={() => (showDialog = false)}>
    <button class="absolute top-2 right-2 z-30 bg-black/50 p-2 text-white hover:bg-black/70" onclick={() => (showDialog = false)}> Close </button>
    <span class="inset-0 z-20 flex-col-center h-full w-full" transition:fly={{ y: 200, duration: 300 }}>
      {@render children()}
    </span>
  </div>
{/if}
