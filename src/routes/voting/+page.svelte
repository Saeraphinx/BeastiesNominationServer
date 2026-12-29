<script lang="ts">
  import { m } from "../../lib/paraglide/messages";
  import loginbl from "#lib/media/loginbl.png";
  import loginbs from "#lib/media/loginbs.png";
  import { setLocale } from "../../lib/paraglide/runtime";
  import { getPVConfig } from "../api/pVoting.remote";
  import PublicVoteMap from "../../lib/components/maps/PublicVoteMap.svelte";
  import award1 from "#lib/media/icons/1-award.svg";
  import award2 from "#lib/media/icons/2-award.svg";
  import award3 from "#lib/media/icons/3-award.svg";
  import heartx from "#lib/media/icons/heart-x.svg";

  const { data: _internal } = $props();
  const { user } = $derived(_internal);

  let voteConfig = $state(await getPVConfig());
  async function refreshVoteConfig() {
    let refreshedVoteConfig = getPVConfig();
    await refreshedVoteConfig.refresh();
    voteConfig = await refreshedVoteConfig;
  }

  const isVotingOpen = $derived(voteConfig.config.votingEnabled && voteConfig.config.votingStartDate <= new Date() && voteConfig.config.votingEndDate >= new Date());
</script>

<div class="my-8 flex flex-col items-center justify-center gap-4">
  <div class="flex w-[90%] max-w-5xl flex-col rounded-lg bg-black/70 p-12 py-8 text-center text-wrap wrap-break-word not-md:p-4">
    <h1 class="text-4xl font-bold text-wrap">{m[`voting.title`]()}</h1>
    <h2 class="text-2xl font-bold text-wrap">{m[`voting.subtitle`]()}</h2>
    <p class="mt-4 text-lg/snug text-wrap [&>a]:text-cyan-300 [&>a]:transition-colors [&>a]:duration-150 [&>a]:hover:text-cyan-500 [&>a]:hover:underline">
      {@html m[`voting.description1`]()}
      <br><br>
      {#if isVotingOpen}
        {@html m[`voting.description2Open`]({ 
          closeDateStr: voteConfig.config.votingEndDate.toLocaleString(),
          bSaberUrl: `https://bsaber.com/the-beastsaber-mapping-awards`
        })}
      {:else}
        {@html m[`voting.description2Closed`]({ 
          bSaberUrl: `https://bsaber.com/the-beastsaber-mapping-awards` 
        })}
      {/if}
    </p>
    <div class="mt-2 flex items-center justify-center gap-2">
      {#each [{ key: `en`, str: `English` }, { key: `jp`, str: `日本語` }] as const as lang}
        <button class="rounded-md bg-black/50 px-2 py-1 transition-colors duration-150 hover:bg-gray-500/50" onclick={() => setLocale(lang.key)}>{lang.str}</button>
      {/each}
    </div>
    <div class="mt-4">
      {#if !user}
      <p class="text-center text-lg/snug italic">{m[`homepage.form.notLoggedIn`]()}</p>
        <div class="flex flex-row flex-wrap items-center justify-center gap-2">
          <a href="/api/auth/beatleader">
            <img src={loginbl} class="w-75 max-w-75 min-w-25" width="300px" alt="Login with BeatLeader" />
          </a>
          <a href="/api/auth/beatsaver">
            <img src={loginbs} class="w-75 max-w-75 min-w-25" width="300px" alt="Login with BeatSaver" />
          </a>
        </div>
      {:else if user &&user.service === `judgeId`}
        <div class="flex flex-col items-center justify-center gap-2">
          <p class="max-w-lg text-center text-lg/snug text-wrap italic">{m[`homepage.form.loggedInAsJudge`]()}</p>
          <div class="flex-row-col my-2 gap-4">
            <a class="rounded-lg bg-white/20 px-4 py-1 font-bold text-white hover:bg-white/30" href="/judging">Judging Panel</a>
            <a class="rounded-lg bg-white/20 px-4 py-1 font-bold text-white hover:bg-white/30" href="/api/auth/logout">{m[`common.logout`]()}</a>
          </div>
        </div>
      {/if}
    </div>
  </div>
  <div class="flex-col-center gap-4">
    {let sortedCategories = $derived(voteConfig.finalists.toSorted((a, b) => a.orderNumber - b.orderNumber))}
    {#each sortedCategories as category (category.categoryCode)}
      <div class="flex-col-center w-[90%] max-w-6xl bg-black/70 rounded-lg p-4">
        <h3 class="text-3xl font-bold text-wrap text-center">{m[`common.sortedCategories.${category.categoryCode}.title`]()}</h3>
        <p class="text-base text-wrap text-center">{m[`common.sortedCategories.${category.categoryCode}.description`]()}</p>
        <div class="flex-row-center flex-wrap gap-4 mt-4">
          {#if category.finalists.length === 0}
            <p class="text-center text-lg/snug italic text-white/50">{m[`voting.noFinalists`]()}</p>
          {:else}
            {#each category.finalists as finalist (finalist.ssID)}
              {let isVoted = $derived(voteConfig.votes?.some(vote => vote.ssID === finalist.ssID))}
              <PublicVoteMap {finalist} categoryConfig={category}>
                {#snippet baseButtons()}
                    {#if isVoted}
                      <button>
                        <img class="h-6 w-6" src={heartx} alt={`Remove Vote`} />
                      </button>
                    {/if}
                {/snippet}
                {#snippet extraButtons()}
                    {#if category.verifiedVotingConfig.isRankedVoting}
                      <button>
                        <img class="h-6 w-6" src={award1} alt={m[`voting.vote1st`]()} />
                      </button>
                      <button>
                        <img class="h-6 w-6" src={award2} alt={m[`voting.vote2nd`]()} />
                      </button>
                      <button>
                        <img class="h-6 w-6" src={award3} alt={m[`voting.vote3rd`]()} />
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