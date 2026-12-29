<script lang="ts">
  import type { Snippet } from "svelte";
  import { MadeByString, type IPublicVotingFinalistConfig, type IPublicVotingFinalistsConfig } from "../../shared/goodies";
  import DiffIcon from "./DiffIcon.svelte";
  import cloud from "#lib/media/icons/cloud-download.svg";
  import info from "#lib/media/icons/info.svg";
  import download from "#lib/media/icons/download.svg";
  import squarePlay from "#lib/media/icons/square-play.svg";
  import openInNewTab from "#lib/media/icons/open-in-new.svg";
  import spotlight from "#lib/media/icons/spotlight.svg";
  import tv from "#lib/media/icons/tv-minimal-play.svg";
  import type { ClassValue, HTMLAttributes } from "svelte/elements";
  import { m } from "../../paraglide/messages";

  let props: {
    finalist: IPublicVotingFinalistConfig;
    categoryConfig: IPublicVotingFinalistsConfig;
    class?: ClassValue;
    baseButtons?: Snippet;
    extraButtons?: Snippet;
  } & HTMLAttributes<HTMLDivElement> = $props();

  let divProps = $derived.by(() => {
    const { finalist, categoryConfig, class: className, baseButtons, extraButtons, ...rest } = props;
    return rest;
  });
</script>

<div class="relative flex w-md flex-row overflow-hidden rounded-2xl bg-black/50 {props.class}" {...divProps}>
  <div class="relative m-2 h-28 w-28">
    <img class="h-28 w-28 min-w-28 {props.categoryConfig.cardType == `user` ? `rounded-full` : `rounded-2xl`}" src={`/voting/img/${props.finalist.ssID}.webp`} alt={`Cover of ${props.finalist.name}`} />
    {#if props.finalist.difficulty && props.finalist.characteristic}
      <DiffIcon difficulty={props.finalist.difficulty} characteristic={props.finalist.characteristic} size="lg" class="absolute right-2 bottom-2" />
    {/if}
  </div>
  <div class="flex flex-col justify-center {props.extraButtons ? `mr-18` : `mr-8`}">
    <p class="text-sm/tight text-gray-400">{props.finalist.artist}</p>
    <p class="{props.categoryConfig.cardType == `user` ? `ml-2 text-2xl/tight` : `text-xl/tight`} font-bold">{props.finalist.name}</p>
    <p class="text-base/tight text-gray-400">
        {#if props.categoryConfig.madeByString === MadeByString.Mapped}
          {m[`voting.mappedBy`]({ usernameStr: props.finalist.mapper })}
        {:else if props.categoryConfig.madeByString === MadeByString.Lit}
          {m[`voting.litBy`]({ usernameStr: props.finalist.mapper })}
        {:else if props.categoryConfig.madeByString === MadeByString.Made}
          {m[`voting.madeBy`]({ usernameStr: props.finalist.mapper })}
        {:else if props.categoryConfig.madeByString === MadeByString.Organized}
          {m[`voting.organizedBy`]({ usernameStr: props.finalist.mapper })}
        {:else}
          {props.finalist.mapper}
        {/if}
    </p>
  </div>
  {#if props.extraButtons}
    <div class="absolute right-9 my-auto flex h-full flex-col items-center justify-center rounded-r-2xl [&>a]:flex [&>a]:h-full [&>a]:items-center [&>a]:justify-center [&>a]:bg-black/30 [&>a]:p-1.5 [&>a]:pt-2 [&>a]:text-2xl [&>a]:hover:bg-white/10 [&>button]:flex [&>button]:h-full [&>button]:items-center [&>button]:justify-center [&>button]:bg-black/30 [&>button]:p-1.5 [&>button]:pt-2 [&>button]:text-2xl [&>button]:hover:bg-white/10"
     role="presentation"
     onclick={(e) => {
        e.stopPropagation();
    }}>
        {@render props.extraButtons()}
    </div>
  {/if}
  <div class="absolute right-0 my-auto flex h-full flex-col items-center justify-center rounded-r-2xl [&>a]:flex [&>a]:h-full [&>a]:items-center [&>a]:justify-center [&>a]:bg-black/30 [&>a]:p-1.5 [&>a]:pt-2 [&>a]:text-2xl [&>a]:hover:bg-white/10 [&>button]:flex [&>button]:h-full [&>button]:items-center [&>button]:justify-center [&>button]:bg-black/30 [&>button]:p-1.5 [&>button]:pt-2 [&>button]:text-2xl [&>button]:hover:bg-white/10"
     role="presentation"
     onclick={(e) => {
        e.stopPropagation();
    }}>
    <a href={`https://beatsaver.com/maps/${props.finalist.bsr}`} target="_blank" rel="noopener noreferrer">
      <img class="h-6 w-6" src={openInNewTab} alt={m[`voting.openInNewTab`]()} />
    </a>
    <a href={`beatsaver://${props.finalist.bsr}`} target="_blank" rel="noopener noreferrer">
      <img class="h-6 w-6" src={cloud} alt={m[`voting.oneClickInstall`]()} />
    </a>
    {#if props.finalist.preview}
      <a href={props.finalist.preview} target="_blank" rel="noopener noreferrer">
        <img class="h-6 w-6" src={props.finalist.preview.length > 7 ? tv : spotlight} alt={m[`voting.preview`]()} />
      </a>
    {/if}
    {#if props.baseButtons}
      {@render props.baseButtons()}
    {/if}
  </div>
</div>
