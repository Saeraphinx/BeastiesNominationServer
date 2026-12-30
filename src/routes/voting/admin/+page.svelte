<script lang="ts">
  import Button from "../../../lib/components/common/Button.svelte";
  import { CardType, CharacteristicEnum, DifficultyEnum, MadeByString, SortedSubmissionsCategory, type IPublicVotingFinalistConfig, type IPublicVotingFinalistsConfig } from "../../../lib/shared/goodies";
  import aether0 from "#lib/media/backgrounds/aether0.png";
  import { addPVFinalist, fixMyFuckups, getFinalistConfigFromSSID, getVoteStats, removePVFinalist, resetCategories, setCategoryConfig, setVotingSettings, updatePVFinalist } from "./admin.remote";
  import { getPVConfig } from "../../api/pVoting.remote";
  import Dialog from "#lib/components/common/Dialog.svelte";
  import { m } from "../../../lib/paraglide/messages";
  import DiffIcon from "#lib/components/maps/DiffIcon.svelte";
  import award1 from "#lib/media/icons/1-award.svg";
  import award2 from "#lib/media/icons/2-award.svg";
  import award3 from "#lib/media/icons/3-award.svg";
  import awardc from "#lib/media/icons/community-award.svg";

  let voteStats = $state(await getVoteStats());
  let voteConfig = $state(await getPVConfig());

  async function refreshVoteConfig() {
    let refreshedVoteStats = getVoteStats();
    await refreshedVoteStats.refresh();
    voteStats = await refreshedVoteStats;
    let refreshedVoteConfig = getPVConfig();
    await refreshedVoteConfig.refresh();
    voteConfig = await refreshedVoteConfig;
  }

  let votingSettings = $state({
    votingEnabled: false,
    votingStartDate: ``,
    votingEndDate: ``,
  });

  function toLocalDateTime(value: Date | string): string {
    const date = typeof value === "string" ? new Date(value) : value;
    if (Number.isNaN(date.getTime())) return "";
    return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, -1);
  }

  let showAddEditCategoryModal = $state(false);
  let categoryEditisNew = $state(false);
  let categoryEditSelectedCategory = $state("");
  let categoryEditSelectedCategoryConfig: {
    orderNumber: number;
    verifiedMappersRankedVote: boolean;
    madeByString: MadeByString | undefined;
    cardType: CardType;
  } = $state({ 
    orderNumber: 0, verifiedMappersRankedVote: false, madeByString: undefined, cardType: CardType.Map
  });
  let showEditVotingSettingsModal = $state(false);

  let showEditFinalistModal = $state(false);
  let finalistEditisNew = $state(false);
  let finalistEditSelectedCategory = $state("");
  let finalistEditSelectedFinalist: IPublicVotingFinalistConfig = $state({
    ssID: 0,
    name: "",
    mapper: "",
    artist: undefined,
    bsr: "",
    characteristic: undefined,
    difficulty: undefined,
    preview: undefined,
  });
</script>

<div class="fixed -z-50 h-full w-full bg-black"></div>
<div class="fixed -z-49 h-full w-full bg-cover bg-center bg-no-repeat blur-md opacity-50" style="background-image: url({aether0});"></div>

<div class="flex-col-center gap-4 p-8">
  <div class="flex-col-center gap-2 bg-black/70 p-4 rounded-md shadow-xl">
    <div class="flex-row-center gap-2">
      <Button href="/voting">Voting</Button>
      <Button href="/judging">Judging Panel</Button>
      <Button href="/judging/admin">Admin Panel</Button>
    </div>
    <h1 class="text-2xl font-bold">Public Voting Admin ({voteConfig.config.votingEnabled ? `Enabled` : `Disabled`})</h1>
    <p class="text-lg">Voting Period: {new Date(voteConfig.config.votingStartDate).toLocaleString()} - {new Date(voteConfig.config.votingEndDate).toLocaleString()}</p>
    <div class="flex-row-center gap-2">
      <div class="flex-col-center gap-1 bg-black/30 p-2 rounded-md">
        <p class="text-lg font-bold">Vote Count</p>
        <p class="text-xl">{voteStats.voteCount}</p>
      </div>
      <div class="flex-col-center gap-1 bg-black/30 p-2 rounded-md">
        <p class="text-lg font-bold">Unique Voters</p>
        <p class="text-xl">{voteStats.uniqueVoters}</p>
      </div>
      <div class="flex-col-center gap-1 bg-black/30 p-2 rounded-md">
        <p class="text-lg font-bold">Finalist Count</p>
        <p class="text-xl">{voteStats.finalistCount}</p>
      </div>
    </div>
    <div class="flex-row-center flex-wrap max-w-2xl gap-2">
      <Button onclick={refreshVoteConfig}>Refresh Vote Config</Button>
      <Button onclick={() => {
        showAddEditCategoryModal = true
        categoryEditisNew = true;
      }}>Add Category</Button>
      <Button onclick={() => {
        votingSettings = {
          votingEnabled: voteConfig.config.votingEnabled,
          votingStartDate: toLocalDateTime(voteConfig.config.votingStartDate),
          votingEndDate: toLocalDateTime(voteConfig.config.votingEndDate),
        };
        showEditVotingSettingsModal = true;
      }}>Edit Voting Settings</Button>
      <Button onclick={async () => {
        await resetCategories({ shouldResetAll: false });
        await refreshVoteConfig();
      }}>Add Missing Categories</Button>
      {let resetClicks = $state(0);}
      <Button onclick={async () => {
        resetClicks += 1;
        if (resetClicks >= 3) {
          await resetCategories({ shouldResetAll: true });
          await refreshVoteConfig();
          resetClicks = 0;
        } else {
          alert(`Click ${3 - resetClicks} more times to confirm reset`);
        }
      }}><span class="text-red-400">Reset All Categories</span></Button>
      <Button onclick={async () => {
        await fixMyFuckups();
      }}><span class="text-red-500">Fix My Fuckups</span></Button>
    </div>
  </div>
  <div class="flex-row-center gap-4 flex-wrap">
    {let finalistCategoriesSorted = $derived(voteConfig.finalists.toSorted((a, b) => a.orderNumber - b.orderNumber))}
    {#each finalistCategoriesSorted as category}
      {@render categoryTable(category)}
    {/each}
  </div>
</div>

{#snippet categoryTable(data: IPublicVotingFinalistsConfig)}
  <div class="flex-col-center gap-2 bg-black/50 rounded-md w-md">
    <div class="flex flex-row items-center justify-between gap-2 pt-2 px-2">
      <p class="text-lg font-bold">{m[`common.sortedCategories.${data.categoryCode as SortedSubmissionsCategory}.dropdown`]()} ({data.orderNumber})</p>
      {#if data.isRankedVoting}
        <img src={award1} alt="Ranked Voting 1" class="w-6 h-6"/>
      {/if}
      <img src={awardc} alt="Community Voting" class="w-6 h-6"/>
      <Button type="button" onclick={() => {
        categoryEditSelectedCategory = data.categoryCode;
        categoryEditisNew = false;
        categoryEditSelectedCategoryConfig = {
          orderNumber: data.orderNumber,
          verifiedMappersRankedVote: data.isRankedVoting,
          madeByString: data.madeByString,
          cardType: data.cardType
        };
        showAddEditCategoryModal = true;
      }}>Edit</Button>
      <Button type="button" onclick={() => {
        finalistEditSelectedCategory = data.categoryCode;
        finalistEditisNew = true;
        finalistEditSelectedFinalist = {
          ssID: 0,
          name: "",
          mapper: "",
          artist: undefined,
          bsr: "",
          characteristic: undefined,
          difficulty: undefined,
          preview: undefined,
        };
        showEditFinalistModal = true;
      }}>+</Button>
    </div>
    <table class="min-w-full border-collapse">
      <tbody>
      {#each data.finalists as finalist (finalist.ssID)}
        <tr class="bg-black/30">
          <td>
            {@render smallMapData(finalist, data.madeByString)}
          </td>
          <td>
            <Button type="button" onclick={() => {
              finalistEditSelectedCategory = data.categoryCode;
              finalistEditisNew = false;
              finalistEditSelectedFinalist = finalist;
              showEditFinalistModal = true;
            }}>Edit</Button>
            <Button type="button" onclick={async () => {
              await removePVFinalist({
                category: data.categoryCode,
                ssID: finalist.ssID
              });
              await refreshVoteConfig();
            }}>Del</Button>
          </td>
        </tr>
      {/each}
      </tbody>
    </table>
  </div>
{/snippet}

{#snippet smallMapData(data: IPublicVotingFinalistConfig, madeByStr: MadeByString | undefined)}
  <div class="flex flex-row items-center gap-1 p-1 rounded-md ">
    {#if data.ssID && data.ssID > 0}
      <div class="relative h-16 w-16">
        <!-- svelte-ignore a11y_missing_attribute -->
        <img class="h-16 w-16 min-w-16 rounded-md" src={`/voting/img/${data.ssID}.webp`}/>
        {#if data.difficulty && data.characteristic}
          <DiffIcon difficulty={data.difficulty} characteristic={data.characteristic} size="sm" class="absolute right-2 bottom-2" />
        {/if}
      </div>
    {/if}
    <div class="flex flex-col ml-1">
      <p class="text-xs text-gray-500">{data.ssID} | {data.artist}</p>
      <p class="text-sm">{data.name}</p>
      {#if madeByStr === MadeByString.Mapped}
        <p class="text-xs text-gray-500">Mapped By: {data.mapper}</p>
      {:else if madeByStr === MadeByString.Lit}
        <p class="text-xs text-gray-500">Lit By: {data.mapper}</p>
      {:else if madeByStr === MadeByString.Organized}
        <p class="text-xs text-gray-500">Organized By: {data.mapper}</p>
      {:else if madeByStr === MadeByString.Made}
        <p class="text-xs text-gray-500">Made By: {data.mapper}</p>
      {:else}
        <p class="text-xs text-gray-500">{data.mapper}</p>
      {/if}
    </div>
  </div>
{/snippet}

<!-- #region Edit Voting Settings -->
<Dialog bind:showDialog={showEditVotingSettingsModal}>
  <div class="flex-col-center gap-4 p-4 bg-black/70 rounded-md">
    <p class="text-lg font-bold">Edit Voting Settings</p>
    <div class="grid-cols-2 gap-4 grid">
      <p>Voting Enabled</p>
      <input type="checkbox" name="votingEnabled" class="border rounded p-1" bind:checked={votingSettings.votingEnabled} />
      <p>Voting Start Date</p>
      <input type="datetime-local" name="votingStartDate" class="border rounded p-1" bind:value={votingSettings.votingStartDate} />
      <p>Voting End Date</p>
      <input type="datetime-local" name="votingEndDate" class="border rounded p-1" bind:value={votingSettings.votingEndDate} />
    </div>
    <div class="flex-row-center gap-2">
      <Button type="submit" onclick={() => {
        setVotingSettings({
          votingEnabled: votingSettings.votingEnabled,
          votingStartDate: new Date(votingSettings.votingStartDate).toISOString(),
          votingEndDate: new Date(votingSettings.votingEndDate).toISOString(),
        });
        console.log("Voting Settings Saved", votingSettings);
        refreshVoteConfig();
        showEditVotingSettingsModal = false;
      }}>Save</Button>
    </div>
  </div>
</Dialog>
<!-- #endregion -->
<!-- #region Add/Edit Category -->
<Dialog bind:showDialog={showAddEditCategoryModal}>
  <div class="flex-col-center gap-4 p-4 bg-black/70 rounded-md">
    <p class="text-lg font-bold">{categoryEditSelectedCategory === "" ? "Add" : "Edit"} Category {categoryEditSelectedCategory !== "" ? `(${m[`common.sortedCategories.${categoryEditSelectedCategory as SortedSubmissionsCategory}.title`]()})` : ""}</p>
    <div class="grid-cols-2 gap-4 grid">
      {#if categoryEditisNew}
        <p>
          Category Code
        </p>
        <select name="categoryCode" class="border rounded p-1" bind:value={categoryEditSelectedCategory}>
          <option value="">Select Category Code</option>
          {#each Object.values(SortedSubmissionsCategory).filter(ssc => !voteConfig.finalists.some(f => f.categoryCode === ssc)) as ssc}
            <option value={ssc}>{m[`common.sortedCategories.${ssc}.dropdown`]()}</option>
          {/each}
        </select>
      {/if}
      <p>
        Order Number
      </p>
      <input type="number" name="orderNumber" class="border rounded p-1" bind:value={categoryEditSelectedCategoryConfig.orderNumber} />
      <p>
        Verified Mappers Ranked Vote
      </p>
      <input type="checkbox" name="verifiedMappersRankedVote" class="border rounded p-1" bind:checked={categoryEditSelectedCategoryConfig.verifiedMappersRankedVote} />
      <p>
        Made By String
      </p>
      <select name="madeByString" class="border rounded p-1" bind:value={categoryEditSelectedCategoryConfig.madeByString}>
        <option value={undefined}>Select Made By String</option>
        {#each Object.values(MadeByString) as mbs}
          <option value={mbs}>{mbs}</option>
        {/each}
      </select>
      <p>
        Card Type
      </p>
      <select name="cardType" class="border rounded p-1" bind:value={categoryEditSelectedCategoryConfig.cardType}>
        <option value={undefined}>Select Card Type</option>
        {#each Object.values(CardType) as ct}
          <option value={ct}>{ct}</option>
        {/each}
      </select>
    </div>
    <div class="flex-row-center gap-2">
      <Button type="submit" onclick={() => {
        if (categoryEditSelectedCategory === "") {
          return console.log("No category selected");
        }

        setCategoryConfig({
          category: categoryEditSelectedCategory as SortedSubmissionsCategory,
          categoryConfig: {
            categoryCode: categoryEditSelectedCategory as SortedSubmissionsCategory,
            orderNumber: categoryEditSelectedCategoryConfig.orderNumber,
            madeByString: categoryEditSelectedCategoryConfig.madeByString,
            cardType: categoryEditSelectedCategoryConfig.cardType,
            isRankedVoting: categoryEditSelectedCategoryConfig.verifiedMappersRankedVote
          }
        });
        showAddEditCategoryModal = false;
        refreshVoteConfig();
      }}>{categoryEditSelectedCategory === "" ? "Add" : "Edit"} Category</Button>
      <Button type="button" onclick={() => (showAddEditCategoryModal = false)}>Cancel</Button>
    </div>
  </div>
</Dialog>
<!-- #endregion -->
<!-- #region Add/Edit Finalist -->
<Dialog bind:showDialog={showEditFinalistModal}>
  <div class="flex-col-center gap-4 p-4 bg-black/70 rounded-md">
    <p class="text-lg font-bold">{finalistEditisNew ? "Add" : "Edit"} Finalist {`(${m[`common.sortedCategories.${finalistEditSelectedCategory as SortedSubmissionsCategory}.title`]()})`}</p>
    <div class="grid-cols-2 gap-4 grid">
      <p>SS ID</p>
      <div>
        <input type="text" bind:value={finalistEditSelectedFinalist.ssID} />
        <Button type="button" onclick={async () => {
          let ssID = String.prototype.trim.call(finalistEditSelectedFinalist.ssID);
          let ss = await getFinalistConfigFromSSID({ ssID: Number(ssID) });
          if (ss && !ss.error) {
            // @ts-expect-error: checked on the backend
            finalistEditSelectedFinalist = ss;
          } else {
            alert(ss?.error ?? "SSID not found");
          }
        }}>Import</Button>
      </div>
      <p>BSR</p>
      <input type="text" bind:value={finalistEditSelectedFinalist.bsr} />
      <p>Artist</p>
      <input type="text" bind:value={finalistEditSelectedFinalist.artist} />
      <p>Name</p>
      <input type="text" bind:value={finalistEditSelectedFinalist.name} />
      <p>Mapper</p>
      <input type="text" bind:value={finalistEditSelectedFinalist.mapper} />
      <p>Characteristic</p>
      <select bind:value={finalistEditSelectedFinalist.characteristic}>
        <option value="">No Characteristic</option>
        {#each Object.values(CharacteristicEnum) as characteristic}
          <option value={characteristic}>{characteristic}</option>
        {/each}
      </select>
      <p>Difficulty</p>
      <select bind:value={finalistEditSelectedFinalist.difficulty}>
        <option value="">No Difficulty</option>
        {#each Object.values(DifficultyEnum) as difficulty}
          <option value={difficulty}>{difficulty}</option>
        {/each}
      </select>
      <p>Preview</p>
      <input type="text" bind:value={finalistEditSelectedFinalist.preview} />
    </div>
    {#if !finalistEditisNew}
      {@render smallMapData(finalistEditSelectedFinalist, undefined)}
    {/if}
    <div class="flex gap-4">
      <Button type="button" onclick={async () => {
        let finalist = {
            ...finalistEditSelectedFinalist,
            bsr: finalistEditSelectedFinalist.bsr == "" ? undefined : finalistEditSelectedFinalist.bsr,
            // @ts-expect-error: characteristic inputs fuck me over
            characteristic: finalistEditSelectedFinalist.characteristic == "" ? undefined : finalistEditSelectedFinalist.characteristic,
            // @ts-expect-error: difficulty inputs fuck me over
            difficulty: finalistEditSelectedFinalist.difficulty == "" ? undefined : finalistEditSelectedFinalist.difficulty
        }
        if (finalistEditisNew) {
          await addPVFinalist({
            category: finalistEditSelectedCategory as SortedSubmissionsCategory,
            finalist: finalist
          });
        } else {
          await updatePVFinalist({
            category: finalistEditSelectedCategory as SortedSubmissionsCategory,
            finalist: finalist
          });
        }
        showEditFinalistModal = false;
        refreshVoteConfig();
      }}>Save</Button>
      <Button type="button" onclick={() => (showEditFinalistModal = false)}>Cancel</Button>
    </div>
  </div>
</Dialog>
<!-- #endregion -->