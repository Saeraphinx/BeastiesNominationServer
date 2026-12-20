<script lang="ts">
  import type { BSMap } from "../../shared/beatsaverTypes";

  let props: {
    mapper: BSMap[`uploader`];
  } = $props();

  let ringClass = $derived.by(() => {
    if (props.mapper.verifiedMapper) {
      return `ring-1 ring-purple-700`;
    }
    return `ring-1 ring-gray-300`;
  });
</script>

<a href="https://beatsaver.com/profile/{props.mapper.id}" target="_blank" class="flex flex-row items-center justify-center rounded-full bg-black/75 {ringClass}">
  <img class="h-6 w-6 rounded-full" src={props.mapper.avatar} alt={`Avatar of ${props.mapper.name}`} />
  <p class="px-2 text-sm/snug text-white">{props.mapper.name}</p>
</a>
