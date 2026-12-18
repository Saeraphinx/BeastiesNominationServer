<script lang="ts">
  import type { BSMap } from "$lib/shared/beatsaverTypes";
  import type { Snippet } from "svelte";
  import type { Characteristic, Difficulty, IPublicVotingFinalistConfig } from "../../shared/goodies";
  import MapperNameplate from "./MapperNameplate.svelte";
  import DiffIcon from "./DiffIcon.svelte";
  import cloud from "$lib/media/icons/cloud-download.svg";
  import info from "$lib/media/icons/info.svg";
  import download from "$lib/media/icons/download.svg";
  import squarePlay from "$lib/media/icons/square-play.svg";
  import { fade, fly } from "svelte/transition";
  import type { HTMLAttributes } from "svelte/elements";
  import Dialog from "../common/Dialog.svelte";

  let props: {
    finalist: IPublicVotingFinalistConfig;
    children?: Snippet;
    extraButtons?: Snippet;
    ringClass?: string;
  } & HTMLAttributes<HTMLDivElement> = $props();

  let divProps = $derived.by(() => {
    const { finalist, ringClass, children, extraButtons, ...rest } = props;
    return rest;
  });
</script>

<div class="relative flex w-lg flex-col overflow-hidden rounded-2xl bg-black/50 {props.ringClass}" {...divProps}>
    <img
      class="h-32 w-32 min-w-32 {props.finalist.cardType === 'user' ? 'rounded-full' : 'rounded-2xl'}"
      src={`/voting/img/${props.finalist.ssID}.webp`}
      alt={`Cover of ${props.finalist.name}`}
    />
    <div>
        <p class="text-sm text-gray-400">{props.finalist.artist}</p>
        <p class="text-lg font-bold">{props.finalist.name}</p>
        <p class="text-base text-gray-400">{props.finalist.mapper}</p>
    </div>
    <div class="bg-black/50 p-4">

    </div>
</div>