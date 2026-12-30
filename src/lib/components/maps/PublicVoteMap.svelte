<script lang="ts">
  import type { Snippet } from "svelte";
  import { CardType, MadeByString, SortedSubmissionsCategory, type IPublicVotingFinalistConfig, type IPublicVotingFinalistsConfig } from "../../shared/goodies";
  import DiffIcon from "./DiffIcon.svelte";
  import cloud from "#lib/media/icons/cloud-download.svg";
  import openInNewTab from "#lib/media/icons/open-in-new.svg";
  import spotlight from "#lib/media/icons/spotlight.svg";
  import userStar from "#lib/media/icons/user-star.svg";
  import tv from "#lib/media/icons/tv-minimal-play.svg";
  import type { ClassValue, HTMLAttributes } from "svelte/elements";
  import { m } from "../../paraglide/messages";
  import Button from "../common/Button.svelte";
  import { fade } from "svelte/transition";
  import { MediaQuery } from "svelte/reactivity";

  let props: {
    finalist: IPublicVotingFinalistConfig;
    categoryConfig: IPublicVotingFinalistsConfig;
    class?: ClassValue;
    enableExtraButtons?: boolean;
    enableSubmittedIcon?: boolean;
    baseButtons?: Snippet;
    extraButtons?: Snippet;
    openPreview?: (url: string) => void;
  } & HTMLAttributes<HTMLDivElement> = $props();

  let divProps = $derived.by(() => {
    const { finalist, categoryConfig, class: className, baseButtons, extraButtons, enableExtraButtons, ...rest } = props;
    return rest;
  });
</script>

<div class="relative flex min-h-28 w-md flex-row items-center overflow-hidden rounded-2xl bg-black/50 not-lg:w-82 {props.class}" {...divProps}>
  <div class="relative m-2 h-24 w-24 not-sm:h-16 not-sm:w-16">
    <img class="h-24 w-24 min-w-24 not-sm:h-16 not-sm:w-16 not-sm:min-w-16 {props.categoryConfig.cardType == `user` ? `rounded-full` : `rounded-2xl`}" src={`/voting/img/${props.finalist.ssID}.webp`} alt={`Cover of ${props.finalist.name}`} />
    {#if props.enableSubmittedIcon}
      <div class="absolute top-1 left-1 flex h-6 w-6 rounded-full bg-amber-600 shadow shadow-black">
        <img class="m-auto h-4 w-4" src={userStar} alt="Person with star" />
      </div>
    {/if}
    {#if props.finalist.difficulty && props.finalist.characteristic}
      <DiffIcon difficulty={props.finalist.difficulty} characteristic={props.finalist.characteristic} size={new MediaQuery("(min-width: 640px)").current ? "lg" : "sm"} class="absolute right-1 bottom-1 shadow shadow-black" />
    {/if}
  </div>
  <div class="flex flex-col justify-center {props.enableExtraButtons ? `mr-18` : `mr-9`}">
    <p class="text-sm/tight text-gray-400 not-sm:text-[0.725rem]/tight">{props.finalist.artist}</p>
    <p class="{props.categoryConfig.cardType == `user` ? `ml-2 text-xl/tight` : `text-lg/tight`} font-bold not-sm:text-base/tight">{props.finalist.name}</p>
    <p class="text-base/tight text-gray-400 not-sm:text-xs/tight">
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
    <div
      class="absolute right-8 my-auto flex h-full flex-col items-center justify-center rounded-r-2xl [&>a]:flex [&>a]:h-full [&>a]:items-center [&>a]:justify-center [&>a]:bg-black/30 [&>a]:p-1.5 [&>a]:pt-2 [&>a]:text-2xl [&>a]:hover:bg-white/10 [&>button]:flex [&>button]:h-full [&>button]:items-center [&>button]:justify-center [&>button]:bg-black/30 [&>button]:p-1.5 [&>button]:pt-2 [&>button]:text-2xl [&>button]:hover:bg-white/10"
      role="presentation"
      onclick={(e) => {
        e.stopPropagation();
      }}
    >
      {@render props.extraButtons()}
    </div>
  {/if}
  <div
    class="absolute right-0 my-auto flex h-full flex-col items-center justify-center rounded-r-2xl [&>a]:flex [&>a]:h-full [&>a]:items-center [&>a]:justify-center [&>a]:bg-black/30 [&>a]:p-1.5 [&>a]:pt-2 [&>a]:text-2xl [&>a]:hover:bg-white/10 [&>button]:flex [&>button]:h-full [&>button]:items-center [&>button]:justify-center [&>button]:bg-black/30 [&>button]:p-1.5 [&>button]:pt-2 [&>button]:text-2xl [&>button]:hover:bg-white/10"
    role="presentation"
    onclick={(e) => {
      e.stopPropagation();
    }}
  >
    {#if props.categoryConfig.cardType !== CardType.OST}
      {const url = $derived.by(() => {
        switch (props.categoryConfig.cardType) {
          case CardType.Map:
            return `https://beatsaver.com/maps/${props.finalist.bsr}`;
            break;
          case CardType.User:
            return `https://beatsaver.com/profile/${props.finalist.bsr}`;
            break;
          case CardType.Playlist:
            return `https://beatsaver.com/playlists/${props.finalist.bsr}`;
            break;
          default:
            break;
        }
      })}
      <a href={url} target="_blank" rel="noopener noreferrer">
        <img class="h-5 w-5" src={openInNewTab} alt={m[`voting.openInNewTab`]()} />
      </a>
      {#if props.finalist.preview && props.finalist.preview.startsWith(`http`)}
        <a href={props.finalist.preview} target="_blank" rel="noopener noreferrer">
          <img class="h-5 w-5" src={tv} alt={m[`voting.preview`]()} />
        </a>
      {:else}
        {#if props.categoryConfig.cardType === CardType.Map || props.finalist.preview}
          {let isArcViewerDisabled = $derived(
            [SortedSubmissionsCategory.ModdedMapOfTheYear, SortedSubmissionsCategory.Modchart, SortedSubmissionsCategory.LightshowVivify, SortedSubmissionsCategory.LightshowChromaPlus, SortedSubmissionsCategory.OST].includes(
              props.categoryConfig.categoryCode
            )
          )}
          {let isChroViewerDisabled = $derived([SortedSubmissionsCategory.OST, SortedSubmissionsCategory.LightshowVivify].includes(props.categoryConfig.categoryCode))}
          <!-- svelte-ignore state_referenced_locally -->
          {let selectedViewer = $state(isArcViewerDisabled ? `beatleader` : `arcviewer`)}
          {let showSelect = $state(false)}
          <button
            onclick={() => {
              showSelect = !showSelect;
              let viewer = localStorage.getItem(`selectedViewer`) ?? `arcviewer`;
              if (viewer == `arcviewer` && isArcViewerDisabled) {
                viewer = Math.random() > 0.5 ? `chroviewer` : `beatleader`;
              }
              if (viewer == `chroviewer` && isChroViewerDisabled) {
                viewer = `beatleader`;
              }
              selectedViewer = viewer;
            }}
          >
            <img class="h-5 w-5" src={spotlight} alt={m[`voting.preview`]()} />
          </button>
          {#if showSelect}
            <span
              class="absolute right-0 my-auto h-full w-md"
              role="presentation"
              onclick={(e) => {
                e.stopPropagation();
                showSelect = false;
              }}
            ></span>
            <div
              transition:fade={{ duration: 150 }}
              class="absolute right-0 my-auto ml-16 flex h-full flex-col items-center justify-center rounded-r-2xl p-2 backdrop-blur-sm"
              role="presentation"
              onclick={(e) => {
                if (e.target === e.currentTarget) {
                  showSelect = false;
                }
              }}
            >
              <select bind:value={selectedViewer}>
                <option disabled={isArcViewerDisabled} value="arcviewer" onclick={() => localStorage.setItem(`selectedViewer`, `arcviewer`)}> ArcViewer </option>
                <option disabled={isChroViewerDisabled} value="chroviewer" onclick={() => localStorage.setItem(`selectedViewer`, `chroviewer`)}> ChroViewer </option>
                <option value="beatleader" onclick={() => localStorage.setItem(`selectedViewer`, `beatleader`)}> BeatLeader Replayer </option>
              </select>
              <Button
                class="mt-2 bg-white/10 hover:bg-white/20"
                onclick={() => {
                  function getDiffNum() {
                    switch (props.finalist.difficulty) {
                      case "Easy":
                        return 1;
                      case "Normal":
                        return 3;
                      case "Hard":
                        return 5;
                      case "Expert":
                        return 7;
                      case "ExpertPlus":
                        return 9;
                      default:
                        return 0;
                    }
                  }
                  switch (selectedViewer) {
                    case `arcviewer`:
                      if (props.finalist.characteristic && props.finalist.difficulty) {
                        props.openPreview?.(`https://allpoland.github.io/ArcViewer/?id=${props.finalist.bsr}&mode=${props.finalist.characteristic}&difficulty=${props.finalist.difficulty}`);
                      } else {
                        props.openPreview?.(`https://allpoland.github.io/ArcViewer/?id=${props.finalist.bsr}`);
                      }
                      break;
                    case `beatleader`:
                      if (props.categoryConfig.cardType === `ost`) {
                        props.openPreview?.(`https://replayer.beatleader.com/?hash=${props.finalist.preview}`);
                      } else if (props.finalist.characteristic && props.finalist.difficulty) {
                        props.openPreview?.(`https://replayer.beatleader.com/?id=${props.finalist.bsr}&difficulty=${props.finalist.difficulty}&mode=${props.finalist.characteristic}`);
                      } else {
                        props.openPreview?.(`https://replayer.beatleader.com/?id=${props.finalist.bsr}`);
                      }
                      break;
                    case `chroviewer`:
                      if (props.finalist.characteristic && props.finalist.difficulty) {
                        props.openPreview?.(`https://chroviewer.com/?map=${props.finalist.bsr}&characteristic=${props.finalist.characteristic}&difficulty=${getDiffNum()}`);
                      } else {
                        props.openPreview?.(`https://chroviewer.com/?map=${props.finalist.bsr}`);
                      }
                      break;
                    default:
                      break;
                  }
                  showSelect = false;
                }}
              >
                <p>{m[`voting.preview`]()}</p>
              </Button>
            </div>
          {/if}
        {/if}
      {/if}
    {/if}
    {#if props.baseButtons}
      {@render props.baseButtons()}
    {/if}
  </div>
</div>
