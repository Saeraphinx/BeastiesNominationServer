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
  <div transition:fade={{ duration: 150 }} class="fixed inset-0 z-10 flex-col-center bg-black/30 backdrop-blur-sm {className}" role="presentation">
    <button class="absolute top-2 right-2 z-30 bg-black/50 p-2 text-white hover:bg-black/70 rounded-md py-0.5 mr-2" onclick={() => (showDialog = false)}> Close </button>
    <span class="inset-0 z-20 flex-col-center h-full w-full" transition:fly={{ y: 200, duration: 300 }} role="presentation" onclick={(e) => {
        if (e.target === e.currentTarget) {
          showDialog = false;
        }
    }}>
      {@render children()}
    </span>
  </div>
{/if}
