<script lang="ts">
  import { m } from "../../lib/paraglide/messages";
  import loginbl from "#lib/media/loginbl.png";
  import loginbs from "#lib/media/loginbs.png";
  import { getLocale, setLocale } from "../../lib/paraglide/runtime";
  import { clearVote, getPVConfig, vote } from "../api/pVoting.remote";
  import PublicVoteMap from "../../lib/components/maps/PublicVoteMap.svelte";
  import award1 from "#lib/media/icons/1-award.svg";
  import award2 from "#lib/media/icons/2-award.svg";
  import award3 from "#lib/media/icons/3-award.svg";
  import heartx from "#lib/media/icons/heart-x.svg";
  import { toast, Toaster } from "svelte-sonner";
  import type { IPublicVotingFinalistConfig, IPublicVotingFinalistsConfig, SortedSubmissionsCategory } from "../../lib/shared/goodies.js";
  import Dialog from "../../lib/components/common/Dialog.svelte";

  const { data: _internal } = $props();
  const { user } = $derived(_internal);

  let viewPreview = $state(false);
  let viewerIframeSrc = $state(``);

  let voteConfig = $state(await getPVConfig());
  async function refreshVoteConfig() {
    let refreshedVoteConfig = getPVConfig();
    await refreshedVoteConfig.refresh();
    voteConfig = await refreshedVoteConfig;
  }

  const isVotingOpen = $derived(voteConfig.config.votingEnabled && new Date(voteConfig.config.votingStartDate) <= new Date() && new Date(voteConfig.config.votingEndDate) >= new Date());
  const isVerifiedMapper = $derived(user?.isVerifiedMapper ?? false);

  async function castVote(category: SortedSubmissionsCategory, ssID: number, name: string, score: `1` | `2` | `3` | `public` | `remove`) {
    if (!user) {
      toast.error(m[`voting.mustBeLoggedIn`]());
      return;
    }

    if (user.service === `judgeId`) {
      toast.error(m[`voting.cannotBeJudge`]());
      return;
    }

    if (!isVotingOpen) {
      toast.error(m[`voting.votingNotOpen`]());
      return;
    }

    if (!isVerifiedMapper && score !== `public` && score !== `remove`) {
      toast.error(m[`voting.onlyVerifiedMappersForRanked`]());
      return;
    }

    if (score === `remove`) {
      toast.promise(
        clearVote({ ssID }).then(() => refreshVoteConfig()),
        {
          loading: m[`voting.removingVote`](),
          success: m[`voting.voteRemoved`]({ finalistName: name }),
          error: m[`voting.failedToRemoveVote`]({ finalistName: name }),
        }
      );
      return;
    }

    toast.promise(
      vote({ category, ssID, vote: score }).then(() => refreshVoteConfig()),
      {
        loading: m[`voting.castingVote`](),
        success: m[`voting.voteCast`]({ finalistName: name }),
        error: m[`voting.failedToCastVote`]({ finalistName: name }),
      }
    );
  }

  function shuffleItems(items: IPublicVotingFinalistConfig[]) {
    function hash32(str: string) {
      let h = 0x811c9dc5;
      for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
      }
      return h >>> 0; // Unsigned 32-bit integer
    }
  return items
    .map((item) => ({
      item,
      score: hash32(`${user?.beatSaverId ? user.beatSaverId : user?.id}:${item.ssID}`),
    }))
    .sort((a, b) => {
      if (a.score !== b.score) return a.score - b.score;
      // Deterministic tie-breaker if two hashes ever collide
      return String(a.item.ssID).localeCompare(String(b.item.ssID));
    })
    .map(({ item }) => item);
  }
</script>

<div class="my-8 flex flex-col items-center justify-center gap-4">
  <div class="flex sm:w-[90%] w-[95%] max-w-5xl flex-col rounded-lg bg-black/70 p-12 pt-8 pb-4 text-center text-wrap wrap-break-word not-md:p-4">
    <h1 class="text-4xl font-bold text-wrap">{m[`voting.title`]()}</h1>
    <h2 class="text-2xl not-sm:text-xl font-bold text-wrap">{m[`voting.subtitle`]()}</h2>
    <p class="mt-4 text-base/tight sm:text-lg/tight text-wrap [&>a]:text-cyan-300 [&>a]:transition-colors [&>a]:duration-150 [&>a]:hover:text-cyan-500 [&>a]:hover:underline">
      {@html m[`voting.description1`]()}
      <br><br>
      {#if isVotingOpen}
        {let locale = getLocale() == `jp` ? `ja-JP` : `en-US`}
        {@html m[`voting.description2Open`]({
          closeDateStr: new Date(voteConfig.config.votingEndDate).toLocaleString(locale, {
            year: `numeric`,
            month: `long`,
            day: `numeric`,
            hour: `numeric`,
            minute: `2-digit`,
          }),
          bSaberUrl: `https://bsaber.com/the-beastsaber-mapping-awards`,
        })}
      {:else}
        {@html m[`voting.description2Closed`]({
          bSaberUrl: `https://bsaber.com/the-beastsaber-mapping-awards`,
        })}
      {/if}
    </p>
    <div class="mt-2 flex items-center justify-center gap-2">
      {#each [{ key: `en`, str: `English` }, { key: `jp`, str: `日本語` }] as const as lang}
        <button class="rounded-md bg-black/50 px-2 py-1 transition-colors duration-150 hover:bg-gray-500/50" onclick={() => setLocale(lang.key)}>{lang.str}</button>
      {/each}
    </div>
    <div class="mt-2">
      {#if !user}
        <p class="text-center text-base italic">{m[`homepage.form.notLoggedIn`]()}</p>
        <div class="flex flex-row flex-wrap items-center justify-center gap-2">
          <a href="/api/auth/beatleader">
            <img src={loginbl} class="w-75 max-w-75 min-w-25" width="300px" alt="Login with BeatLeader" />
          </a>
          <a href="/api/auth/beatsaver">
            <img src={loginbs} class="w-75 max-w-75 min-w-25" width="300px" alt="Login with BeatSaver" />
          </a>
        </div>
      {:else if user && user.service === `judgeId`}
        <div class="flex flex-col items-center justify-center gap-2">
          <p class="max-w-lg text-center text-base text-wrap italic">{m[`voting.cannotBeJudge`]()}</p>
          <div class="flex-row-col my-2 gap-4">
            <a class="rounded-lg bg-white/20 px-4 py-1 font-bold text-white hover:bg-white/30" href="/judging">Judging Panel</a>
            <a class="rounded-lg bg-white/20 px-4 py-1 font-bold text-white hover:bg-white/30" href="/api/auth/logout">{m[`common.logout`]()}</a>
          </div>
        </div>
      {:else}
        <p class="text-center text-base text-white/50">
          {m[`common.loggedInAs`]({
            username: user.username,
          })}
          {#if isVerifiedMapper}
            <span class="text-white/50">• {m[`common.verifiedMapper`]()}</span>
          {/if}
          • <a href="/api/auth/logout" class="text-white/50 hover:underline">{m[`common.logout`]()}</a>
        </p>
      {/if}
    </div>
  </div>
  <div class="flex-col-center gap-4">
    {let sortedCategories = $derived(voteConfig.finalists.toSorted((a, b) => a.orderNumber - b.orderNumber))}
    {#each sortedCategories as category (category.categoryCode)}
      <div class="flex-col-center sm:w-[90%] w-[95%] max-w-6xl rounded-lg bg-black/70 p-4">
        <h3 class="text-center text-2xl sm:text-3xl font-bold text-wrap">{@html m[`common.sortedCategories.${category.categoryCode}.title`]().replace(`(`,`<br>(`)}</h3>
        <p class="text-center text-base sm:text-lg text-wrap">{m[`common.sortedCategories.${category.categoryCode}.description`]()}</p>
        <div class="mt-4 flex-row-center flex-wrap gap-4 not-sm:gap-2">
          {#if category.finalists.length === 0}
            <p class="text-center text-lg/snug text-white/50 italic">No finalists have been added to this category yet.</p>
          {:else}
            {let shuffledFinalists = $derived(user ? shuffleItems(category.finalists) : category.finalists)}
            {#each shuffledFinalists as finalist (finalist.ssID)}
              {let isVoted1 = $derived(!!voteConfig.votes?.some((vote) => vote.ssID === finalist.ssID && vote.score === 1))}
              {let isVoted2 = $derived(!!voteConfig.votes?.some((vote) => vote.ssID === finalist.ssID && vote.score === 2))}
              {let isVoted3 = $derived(!!voteConfig.votes?.some((vote) => vote.ssID === finalist.ssID && vote.score === 3))}
              {let isVotedC = $derived(!!voteConfig.votes?.some((vote) => vote.ssID === finalist.ssID && vote.score === null))}
              {let wasSubmittedByUser = $derived(!!voteConfig.submittedIds?.includes(finalist.ssID))}
              {let showRankedButtons = $derived(!!(user && category.isRankedVoting && isVerifiedMapper))}
              <PublicVoteMap
                {finalist}
                categoryConfig={category}
                enableExtraButtons={showRankedButtons}
                enableSubmittedIcon={wasSubmittedByUser}
                class="{user && !showRankedButtons ? `cursor-pointer hover:shadow-[0_0_5px_5px_rgba(255,255,255,0.4)]` : ``} 
                {isVoted3 ? `shadow-[0_0_5px_2px_rgba(206,137,70,1)]!` : ``} 
                {isVoted2 ? `shadow-[0_0_5px_2px_rgba(196,196,196,1)]!` : ``} 
                {isVoted1 ? `shadow-[0_0_5px_2px_rgba(239,191,4,1)]!` : ``} 
                {isVotedC ? `shadow-[0_0_5px_2px_rgba(2,255,2,1)]!` : ``} 
                transition-shadow duration-150
                "
                openPreview={(url) => {
                  viewerIframeSrc = url;
                  viewPreview = true;
                }}
                onclick={() => {
                  if (!user) return;
                  if (showRankedButtons) return;
                  if (!isVotedC && !isVoted1 && !isVoted2 && !isVoted3) {
                    castVote(category.categoryCode, finalist.ssID, finalist.name, `public`);
                  }
                }}
              >
                {#snippet baseButtons()}
                  {#if isVotedC || isVoted1 || isVoted2 || isVoted3}
                    <button onclick={() => castVote(category.categoryCode, finalist.ssID, finalist.name, `remove`)}>
                      <img class="h-5 w-5" src={heartx} title={m[`voting.removeVote`]()} alt={m[`voting.removeVote`]()} />
                    </button>
                  {/if}
                {/snippet}
                {#snippet extraButtons()}
                  {#if showRankedButtons}
                    <button class={isVoted1 ? `bg-white/15!` : ``} onclick={() => castVote(category.categoryCode, finalist.ssID, finalist.name, `1`)}>
                      <img class="h-5 w-5" src={award1} title={m[`voting.vote1st`]()} alt={m[`voting.vote1st`]()} />
                    </button>
                    <button class={isVoted2 ? `bg-white/15!` : ``} onclick={() => castVote(category.categoryCode, finalist.ssID, finalist.name, `2`)}>
                      <img class="h-5 w-5" src={award2} title={m[`voting.vote2nd`]()} alt={m[`voting.vote2nd`]()} />
                    </button>
                    <button class={isVoted3 ? `bg-white/15!` : ``} onclick={() => castVote(category.categoryCode, finalist.ssID, finalist.name, `3`)}>
                      <img class="h-5 w-5" src={award3} title={m[`voting.vote3rd`]()} alt={m[`voting.vote3rd`]()} />
                    </button>
                  {/if}
                {/snippet}
              </PublicVoteMap>
            {/each}
          {/if}
        </div>
      </div>
    {/each}
  </div>
</div>

<Dialog bind:showDialog={viewPreview} class="m-auto flex h-full w-full items-center justify-center bg-black/30" contentClass="">
  <iframe onclick={(e) => e.stopPropagation()} role="presentation" src={viewerIframeSrc} class="z-20 h-[80%] w-[90%]" title="Map Preview" frameborder="0"></iframe>
</Dialog>

<Toaster richColors theme="dark" position="bottom-center" toastOptions={{
    class: `mb-2`
}} />
