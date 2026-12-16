<script lang="ts">
  import { onMount } from "svelte";
  import { m } from "$lib/paraglide/messages";
  import { CharacteristicEnum, DifficultyEnum, SubmissionCategory, submissionEndDate, type Characteristic, type Difficulty } from "../lib/shared/goodies";
  import { getCounts, submitMap } from "./api/submission.remote.js";
  import loginbl from "$lib/media/loginbl.png";
  import loginbs from "$lib/media/loginbs.png";
  import { getMap } from "$lib/shared/getMap";
  import DiffIcon from "../lib/components/maps/DiffIcon.svelte";
  import { setLocale } from "../lib/paraglide/runtime.js";
  import pDebounce from "p-debounce";
  import type { BSMap } from "../lib/shared/beatsaverTypes.js";
  import { getBeatSaverMaps } from "./api/judging.remote.js";

  const { data: _internal } = $props();
  const { user } = $derived(_internal);

  let curCategory = $derived(submitMap.fields.category.value());
  let showOst = $derived(curCategory === SubmissionCategory.OST);
  let showDiffChar = $derived(
    curCategory !== SubmissionCategory.OST &&
      curCategory !== SubmissionCategory.FullSpreadMap &&
      curCategory !== SubmissionCategory.PackOfTheYear &&
      curCategory !== SubmissionCategory.MapperOfTheYear &&
      curCategory !== SubmissionCategory.LighterOfTheYear &&
      curCategory !== SubmissionCategory.RookieMapperOfTheYear &&
      curCategory !== SubmissionCategory.RookieLighterOfTheYear &&
      curCategory !== SubmissionCategory.MapOfTheYear &&
      curCategory !== SubmissionCategory.ModdedMapOfTheYear
  );
  let showBsrId = $derived(
    curCategory !== SubmissionCategory.OST &&
      curCategory !== SubmissionCategory.PackOfTheYear &&
      curCategory !== SubmissionCategory.MapperOfTheYear &&
      curCategory !== SubmissionCategory.LighterOfTheYear &&
      curCategory !== SubmissionCategory.RookieMapperOfTheYear &&
      curCategory !== SubmissionCategory.RookieLighterOfTheYear
  );
  let currentValidChars: Characteristic[] = $state(Object.values(CharacteristicEnum));
  let currentValidDiffs: Difficulty[] = $state(Object.values(DifficultyEnum));
  let ostMaps = [
    `OST 9 | Confetti – LFG`,
    `OST 9 | Star Slinger – Nostalgia is a Curse`,
    `OST 9 | Camellia – Flameblade`,
    `OST 9 | pineappleCITI – One of Us`,
    `OST 9 | EEWK – Signal Jammer`,
    `OST 9 | Azazal – Purr`,
    `OST 9 | e_ku – Memory Marker`,
    `Shock Drop | Ray Parker Jr. - Ghostbusters`,
    `Shock Drop | ROSÉ & Bruno Mars - APT.`,
    `Hip Hop Mixtape 2 | Kendrick Lamar – tv off (feat. Lefty Gunplay)`,
    `Hip Hop Mixtape 2 | Lil Nas X & Jack Harlow – INDUSTRY BABY`,
    `Hip Hop Mixtape 2 | Doja Cat – Kiss Me More (feat. SZA)`,
    `Hip Hop Mixtape 2 | JID – Surround Sound (feat. 21 Savage & Baby Tate)`,
    `Hip Hop Mixtape 2 | Lil Wayne – 6 Foot 7 Foot (feat. Cory Gunz)`,
    `Hip Hop Mixtape 2 | Cardi B – I Like It (with Bad Bunny & J Balvin)`,
    `Hip Hop Mixtape 2 | Doechii – NISSAN ALTIMA`,
    `Hip Hop Mixtape 2 | Tommy Richman – MILLION DOLLAR BABY`,
    `Extras | Haywyre - Gone for Good`,
    `Shock Drop | YUNGBLUD - Zombie`,
    `Extras | Boom Kitty x MDK - KILLSHOT`,
    `Extras | Skybreak & Daeya - Astral Blossom`,
    `Extras | Zakka G - Phantom Fangs`,
    `The Prodigy | The Prodigy - Breathe`,
    `The Prodigy | The Prodigy - Firestarter`,
    `The Prodigy | The Prodigy - Invaders Must Die`,
    `The Prodigy | The Prodigy - Omen`,
    `The Prodigy | The Prodigy - Poison`,
    `The Prodigy | The Prodigy - Spitfire`,
    `Shock Drop | Twenty One Pilots - Stressed Out`,
    `Shock Drop | Bad Bunny - Me Porto Bonito (feat. Chencho Corleone)`,
    `Coldplay | Coldplay - A Sky Full of Stars`,
    `Coldplay | Coldplay - Adventure of a Lifetime`,
    `Coldplay | Coldplay - Clocks`,
    `Coldplay | Coldplay - feelslikeimfallinginlove`,
    `Coldplay | Coldplay - GOOD FEELiNGS`,
    `Coldplay | Coldplay - Something Just Like This`,
    `Coldplay | Coldplay - Speed of Sound`,
    `Coldplay | Coldplay - Talk`,
    `Coldplay | Coldplay - Trouble`,
    `Coldplay | Coldplay - Viva La Vida`,
    `Coldplay | Coldplay - WE PRAY ft. Little Simz, Burna Boy, Elyanna, TINI`,
    `Coldplay | Coldplay - Yellow`,
  ];

  function resetForm() {
    submitMap.fields.name.set(``);
    submitMap.fields.bsrId.set(``);
    submitMap.fields.characteristic.set(CharacteristicEnum.Standard);
    submitMap.fields.difficulty.set(DifficultyEnum.ExpertPlus);
    currentValidChars = Object.values(CharacteristicEnum);
    currentValidDiffs = Object.values(DifficultyEnum);
  }

  let message = $state(``);
  let showMessage = $state(false);
  let isGoodMessage = $state(false);
  function handleMessage(shouldResetForm = false) {
    if (shouldResetForm) {
      resetForm();
    }
    showMessage = true;
    isGoodMessage = shouldResetForm;
    setTimeout(() => {
      showMessage = false;
    }, 3000); // Hide the success message after 3 seconds
  }

  async function getMapCheck(id?: string) {
    if (!id || id.trim() === "" || id.length !== 5) {
      return;
    }
    const map = (await getBeatSaverMaps([id]))[0];
    if (!map) {
      return;
    }
    currentValidChars = Object.values(CharacteristicEnum).filter((char) => map.versions[0].diffs.find((diff) => diff.characteristic === char));
    currentValidDiffs = Object.values(DifficultyEnum).filter((diff) => map.versions[0].diffs.find((d) => d.difficulty === diff));
    return map;
  }

  let timeString = $state(timeRemaining());
  function timeRemaining() {
    const timeLeft = submissionEndDate.getTime() - new Date().getTime();
    const days = Math.floor(timeLeft / (1000 * 60 * 60 * 24));
    const hours = Math.floor((timeLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
    if (timeLeft < 0) {
      return m[`homepage.form.submissionsAreClosed`]();
    } else {
      return `${m[`homepage.form.timeLeft`]()} ${days} days, ${hours} ${hours == 1 ? "hour" : "hours"}, ${minutes} ${minutes == 1 ? "minute" : "minutes"}.`;
    }
  }

  let countsObj: Awaited<ReturnType<typeof getCounts>> | undefined = $state(await fetchCounts());
  async function fetchCounts() {
    return await getCounts();
  }

  onMount(() => {
    submitMap.fields.category.set(SubmissionCategory.MapOfTheYear);
    resetForm();
    let interval = setInterval(() => {
      timeString = timeRemaining();
      fetchCounts();
    }, 60000); // Update the time remaining every minute
    return () => clearInterval(interval);
  });
</script>

<div class="my-8 flex flex-col items-center justify-center gap-4">
  <div class="flex w-[90%] max-w-5xl flex-col rounded-lg bg-black/70 p-12 py-8 text-center text-wrap wrap-break-word not-md:p-4">
    <h1 class="text-4xl font-bold text-wrap">{m[`homepage.title`]()}</h1>
    <h2 class="text-2xl font-bold text-wrap">{m[`homepage.subtitle`]()}</h2>
    <p class="mt-4 text-lg/snug text-wrap [&>a]:text-cyan-300 [&>a]:transition-colors [&>a]:duration-150 [&>a]:hover:text-cyan-500 [&>a]:hover:underline">
      {@html m[`homepage.description`]({
        bSaberUrl: `https://bsaber.com/the-beastsaber-mapping-awards`,
        countId: `#counts`,
      })}
    </p>
    <div class="mt-2 flex items-center justify-center gap-2">
      {#each [{ key: `en`, str: `English` }, { key: `jp`, str: `日本語` }] as const as lang}
        <button class="rounded-md bg-black/50 px-2 py-1 transition-colors duration-150 hover:bg-gray-500/50" onclick={() => setLocale(lang.key)}>{lang.str}</button>
      {/each}
    </div>
  </div>
  <div class="w-[90%] max-w-5xl rounded-lg bg-black/70 p-12 py-4 text-center">
    <h2 class="text-3xl font-bold">{m[`homepage.form.title`]()}</h2>
    <p class="mb-2 text-lg/snug">{timeString}</p>
    <!-- <p>{m[`homepage.form.description`]()}</p> -->
    {#if new Date() < submissionEndDate}
        {#if user && user.service !== `judgeId`}
          <form
            class="relative mx-auto flex max-w-100 flex-col gap-2 text-left"
            {...submitMap.enhance(async (form) => {
              if (await form.submit()) {
                try {
                  if (form.result?.message) {
                    message = m[form.result?.message]();
                  } else {
                    throw new Error(`No message available`);
                  }
                } catch (e) {
                  message = `Message not available`;
                }
                handleMessage(form.result?.success);
              } else {
                message = m[`homepage.form.response.invalidRequest`]();
                handleMessage(false);
              }
            })}
          >
            <!-- category -->
            <span class="flex flex-col gap-1">
              <label class="text-lg font-bold" for="category">{m[`homepage.form.category`]()}</label>
              <select class="text-lg" placeholder="Select category..." {...submitMap.fields.category.as("select")}>
                {#each Object.values(SubmissionCategory) as category}
                  <option value={category}>{m[`common.category.${category}.dropdown`]()}</option>
                {/each}
              </select>
              <p class="pt-2 text-center text-base/snug italic">{curCategory ? m[`common.category.${curCategory}.description`]() : ""}</p>
            </span>
    
            {let mapperData: Promise<BSMap["uploader"] | undefined> | undefined = $state()}
            <span class="flex flex-col gap-1">
              {#if showBsrId}
                <label class="text-lg font-bold" for="bsrId">{m[`homepage.form.bsrKey`]()}</label>
                <input class="text-lg" type="text" {...submitMap.fields.bsrId.as("text", SubmissionCategory.OST)} onchange={() => {
                  if (submitMap.fields.bsrId.value()?.startsWith(`!bsr `)) {
                    submitMap.fields.bsrId.set(submitMap.fields.bsrId.value()?.replace(`!bsr `, ""));
                  }
                }} />
              {:else if showOst}
                <label class="text-lg font-bold" for="ost">{m[`homepage.form.ostName`]()}</label>
                <select class="text-lg" {...submitMap.fields.name.as("select")}>
                  {#each ostMaps as ost}
                    <option value={ost}>{ost}</option>
                  {/each}
                </select>
              {:else}
                <label class="text-lg font-bold" for="name">{m[`homepage.form.name`]()}</label>
                <input
                  class="text-lg"
                  type="text"
                  {...submitMap.fields.name.as("text")}
                  onchange={(e) => {
                    // this is god awful logic
                      if (curCategory?.includes("Mapper") || curCategory?.includes("Lighter")) {
                        let val = submitMap.fields.name.value() ?? "";
                        let isId = false;
                        if (val.includes("https://")) {
                          val = val.replace("https://beatsaver.com/profile/", "");
                          isId = true;
                        } else {
                          val = val.replaceAll(" ", "%20");
                          isId = false;
                        }
    
                        if (isId) {
                          mapperData = fetch('https://api.beatsaver.com/users/id/' + val).then(async (r) => {
                            if (!r.ok) return undefined;
                            let json = await r.json() as BSMap["uploader"];
                            submitMap.fields.name.set(json.id.toString());
                            return json;
                          }).catch(() => undefined);
                        } else {
                          if (val.match(/[^a-zA-Z0-9:_/. \-]+/)) {
                            console.log("invalid chars");
                            mapperData = undefined;
                          } else {
                            mapperData = fetch('https://api.beatsaver.com/users/name/' + val).then(async (r) => {
                            if (!r.ok) return undefined;
                            let json = await r.json() as BSMap["uploader"];
                            submitMap.fields.name.set(json.id.toString());
                            return json;
                          }).catch(() => undefined)
                          }
                        }
                        submitMap.fields.name.set(val);
                        return mapperData;
                      }
                    }}
                />
              {/if}
            </span>
    
            {#if showDiffChar}
              <span class="flex flex-col gap-1">
                <label class="text-lg font-bold" for="difficulty">{m[`homepage.form.difficulty`]()}</label>
                <select class="text-lg" {...submitMap.fields.difficulty.as("select")}>
                  {#each currentValidDiffs as diff}
                    {#if diff !== `All`}
                      <option value={diff}>{m[`common.difficulty.${diff}`]()}</option>
                    {/if}
                  {/each}
                </select>
              </span>
    
              <span class="flex flex-col gap-1">
                <label class="text-lg font-bold" for="characteristic">{m[`homepage.form.characteristic`]()}</label>
                <select class="text-lg" {...submitMap.fields.characteristic.as("select")}>
                  {#each currentValidChars as char}
                    {#if char !== `All` && char !== `Other`}
                      <option value={char}>{m[`common.characteristic.${char}`]()}</option>
                    {/if}
                  {/each}
                </select>
              </span>
            {/if}
    
            {#if curCategory?.includes(`Mapper`) || curCategory?.includes(`Lighter`)}
              {#await mapperData then data}
                {#if data}
                  <div class="flex h-32 min-h-32 flex-row rounded-lg bg-black/40 p-2">
                    <img class="rounded-full" src={data.avatar} alt="avatar of {data.name}" />
                    <div class="ml-4 flex flex-col justify-center">
                      <a href="https://beatsaver.com/profile/{data.id}" class="text-xl font-bold text-white">{data.name}</a>
                    </div>
                  </div>
                {/if}
              {/await}
            {:else}
              {#await getMapCheck(submitMap.fields.bsrId.value())}
                <span></span>
              {:then map}
                {#if map}
                  <div class="flex h-32 min-h-32 flex-row rounded-lg bg-black/40 p-2">
                    <img class="rounded-lg" src={map?.versions[0].coverURL} alt="cover image of {map?.metadata.songName}" />
                    <div class="ml-4 flex flex-col justify-center">
                      <p class="text-xl font-bold text-white">{map?.metadata.songName}</p>
                      <p class="text-base text-white/50">{map?.metadata.songAuthorName} - {map?.metadata.levelAuthorName}</p>
                      <div class="mt-2 flex flex-row flex-wrap gap-2">
                        {#each map.versions[0].diffs as diff}
                          <DiffIcon
                            characteristic={diff.characteristic as CharacteristicEnum}
                            difficulty={diff.difficulty as DifficultyEnum}
                            size="sm"
                            isSelected={submitMap.fields.difficulty.value() === diff.difficulty && submitMap.fields.characteristic.value() === diff.characteristic}
                            onClick={() => {
                              submitMap.fields.difficulty.set(diff.difficulty as DifficultyEnum);
                              submitMap.fields.characteristic.set(diff.characteristic as CharacteristicEnum);
                            }}
                          />
                        {/each}
                      </div>
                    </div>
                  </div>
                {/if}
              {:catch error}
                <div class="flex flex-row bg-black/5 p-2">
                  <p>{error.message}</p>
                </div>
              {/await}
            {/if}
            <button class="my-2 rounded-lg bg-green-600 px-4 py-1 font-bold text-white hover:bg-green-700">{m[`homepage.form.submit`]()}</button>
            {#if showMessage}
              <div class="absolute m-[-2%] flex h-[102%] w-[104%] items-center justify-center rounded-md bg-black/75">
                <p class="rounded-md px-4 py-2 text-center text-2xl text-white {isGoodMessage ? `bg-green-600` : `bg-red-600`}">{message}</p>
              </div>
            {/if}
          </form>
          <p class="text-center text-sm text-white/50">
            {m[`common.loggedInAs`]({ username: user.username })} •
            <a href="/api/auth/logout">{m[`common.logout`]()}</a>
            {user.isVerifiedMapper ? ` • ${m[`common.verifiedMapper`]()}` : ``}
          </p>
        {:else if false || (user && user.service === `judgeId`)}
          <div class="flex flex-col items-center justify-center gap-2">
            <p class="max-w-lg text-center text-lg/snug text-wrap italic">{m[`homepage.form.loggedInAsJudge`]()}</p>
            <div class="flex-row-col my-2 gap-4">
              <a class="rounded-lg bg-white/20 px-4 py-1 font-bold text-white hover:bg-white/30" href="/judging">Judging Panel</a>
              <a class="rounded-lg bg-white/20 px-4 py-1 font-bold text-white hover:bg-white/30" href="/api/auth/logout">{m[`common.logout`]()}</a>
            </div>
          </div>
        {:else}
          <p class="text-center text-lg/snug italic">{m[`homepage.form.notLoggedIn`]()}</p>
          <div class="flex flex-row flex-wrap items-center justify-center gap-2">
            <a href="/api/auth/beatleader">
              <img src={loginbl} class="w-75 max-w-75 min-w-25" width="300px" alt="Login with BeatLeader" />
            </a>
            <a href="/api/auth/beatsaver">
              <img src={loginbs} class="w-75 max-w-75 min-w-25" width="300px" alt="Login with BeatSaver" />
            </a>
          </div>
        {/if}
    {/if}
  </div>
  <div class="w-[90%] max-w-5xl rounded-lg bg-black/70 p-12 py-4 text-center" id="counts">
    <div class="mb-4">
      <p class="text-3xl">{m[`homepage.counts.title`]()}</p>
      <p class="text-lg text-white">{m[`homepage.counts.description`]()}</p>
    </div>
    <div class="flex flex-row flex-wrap justify-center gap-2 gap-x-4">
      {#each [...Object.entries(countsObj).filter(([category, counts]) => !category.startsWith(`OTY`) && category !== `Total`)] as [category, counts]}
        <div class="min-w-48 rounded-lg bg-black/50 p-2">
          <p class="m-0 text-lg font-bold text-white">{m[`common.category.${category as SubmissionCategory}.dropdown`]()}</p>
          <p class="text-3xl text-white">{counts.total}</p>
        </div>
      {/each}
      <span class="h-0.5 w-full bg-white/10"></span>
      {#each [...Object.entries(countsObj).filter(([category, counts]) => category.startsWith(`OTY`) && category !== `Total`)] as [category, counts]}
        <div class="rounded-lg bg-black/50 p-2">
          <p class="m-0 text-lg font-bold text-white">{m[`common.category.${category as SubmissionCategory}.dropdown`]()}</p>
          <p class="text-3xl text-white">{counts.distinct}</p>
        </div>
      {/each}
      <div class="w-full rounded-lg bg-black/50 p-2">
        <p class="m-0 text-lg font-bold text-white">Total</p>
        <p class="text-3xl text-white">{countsObj.Total.total}</p>
      </div>
    </div>
  </div>
</div>
