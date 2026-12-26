<script lang="ts">
  import type { InferAttributes } from "sequelize";
  import { onMount } from "svelte";
  import type { Judge } from "../../../lib/server/database";
  import {
    checkDuplicateVotes,
    deleteSortedSubmission,
    editSortedSubmissionData,
    editUserRole,
    getFinalVotes,
    getSortedSubmission,
    getUsers,
    moveSubmission,
    resetVotes,
    runInvolvedCheck,
    setUserBSId,
    setUserCategories,
    updateNullValues,
  } from "./admin.remote";
  import Button from "../../../lib/components/common/Button.svelte";
  import { toast } from "svelte-sonner";
  import { flip } from "svelte/animate";
  import Dialog from "../../../lib/components/common/Dialog.svelte";
  import { CharacteristicEnum, DifficultyEnum, SortedSubmissionsCategory } from "../../../lib/shared/goodies";
  import { m } from "../../../lib/paraglide/messages";
  import type { ClassValue } from "svelte/elements";
  import { getJudgeStats } from "../../api/judging.remote";

  let judges: InferAttributes<Judge>[] = $state([]);
  onMount(async () => {
    await refreshJudges();
  });

  async function refreshJudges() {
    const users = getUsers();
    await users.refresh();
    judges = await users;
  }

  async function editJudgeRoles(judgeId: number, role: "sort" | "judge" | "finalist-admin", addOrRemove: "add" | "remove") {
    await editUserRole({ judgeId, role, addOrRemove });
    await refreshJudges();
    toast.success(`User role "${role}" ${addOrRemove === "add" ? "added" : "removed"} successfully.`);
    //return judge;
  }

  let showCategoriesDialog = $state(false);
  let selectedJudgeId: number | null = $state(null);
  function openCategoriesDialog(judgeId: number) {
    selectedJudgeId = judgeId;
    showCategoriesDialog = true;
  }

  let showProgressDialogOpen = $state(false);
  let judgeStats: Record<string, { submissionCount: number; votes: number }> | null = $state(null);
  async function showProgressDialog(selectedId: number) {
    judgeStats = null;
    showProgressDialogOpen = true;
    judgeStats = await getJudgeStats(selectedId);
  }

  let showEditSortedSubmissionDialog = $state(false);
  let editSSId: string = $state("");
  let editSSData: {
    bsrId: string | undefined;
    name: string | undefined;
    difficulty: DifficultyEnum | undefined;
    characteristic: CharacteristicEnum | undefined;
  } = $state({
    bsrId: "",
    name: "",
    difficulty: undefined,
    characteristic: undefined,
  });

  let enableDangerZone = $state(false);
</script>

<div class="flex-col-center gap-2">
  boo
  <div class="mx-16 flex-col-center w-full rounded-2xl px-8 pt-2">
    <table class="min-w-full bg-black/50">
      <thead>
        <tr>
          <th class="w-10"></th>
          <th>ID</th>
          <th>Name</th>
          <th>Roles</th>
          <th>BeatSaver IDs</th>
          <th>Categories</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        {#each judges as judge (judge.id)}
          <tr class="odd:bg-black/30">
            <td class=""><img src={judge.avatarUrl} class="ml-1 h-6 w-6 rounded-full" alt="Judge Avatar" /></td>
            <td><p>{judge.id}</p></td>
            <td><p class="text-center">{judge.name}</p></td>
            <td><p class="text-center">{judge.roles.join(", ")}</p></td>
            <td><p class="text-center">{judge.beatSaverIds.join(", ")}</p></td>
            <td><p class="text-center">{judge.permittedCategories.map((category) => m[`common.sortedCategories.${category as SortedSubmissionsCategory}.dropdown`]()).join(", ")}</p></td>
            <td>
              <div class="flex flex-wrap gap-0.5 py-1">
                {#if judge.roles.includes("judge")}
                  <Button onclick={async () => await editJudgeRoles(judge.id, "judge", "remove")}>- Judge</Button>
                {:else}
                  <Button onclick={async () => await editJudgeRoles(judge.id, "judge", "add")}>+ Judge</Button>
                {/if}
                {#if judge.roles.includes("sort")}
                  <Button onclick={async () => await editJudgeRoles(judge.id, "sort", "remove")}>- Sort</Button>
                {:else}
                  <Button onclick={async () => await editJudgeRoles(judge.id, "sort", "add")}>+ Sort</Button>
                {/if}
                {#if judge.roles.includes("finalist-admin")}
                  <Button onclick={async () => await editJudgeRoles(judge.id, "finalist-admin", "remove")}>- Finalist Admin</Button>
                {:else}
                  <Button onclick={async () => await editJudgeRoles(judge.id, "finalist-admin", "add")}>+ Finalist Admin</Button>
                {/if}
                <Button onclick={() => openCategoriesDialog(judge.id)}>Edit Categories</Button>
                {#if judge.roles.includes("judge")}
                  <Button onclick={() => showProgressDialog(judge.id)}>View Progress</Button>
                {/if}
              </div>
            </td>
          </tr>
        {/each}
      </tbody>
      {#if judges.length === 0}
        <tfoot>
          <tr>
            <td colspan="6" class="text-center">No judges found.</td>
          </tr>
        </tfoot>
      {/if}
    </table>
  </div>
  <div class="flex-col-center gap-1">
    {#if enableDangerZone}
        <iframe width="300" height="225" src="https://www.youtube-nocookie.com/embed/siwpn14IE7E?autoplay=1" title="YouTube video player" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
    {/if}
    <Button onclick={() => enableDangerZone = !enableDangerZone} class="text-2xl text-red-400">
      {enableDangerZone ? "Disable" : "Enable"} Danger Zone
    </Button>
  </div>
  <div class="grid grid-flow-dense grid-cols-2 flex-wrap gap-2">
    {const oneShotClass: ClassValue = `flex-col-center rounded-2xl bg-black/50 p-4 gap-2 max-w-lg`}
    {const oneShotTextClass: ClassValue = `flex-col-center text-wrap text-center`}
    <div class={oneShotClass} id="reset-votes">
      <div class={oneShotTextClass}>
        <p class="text-2xl/tight">Reset Votes for Category</p>
        <p class="text-gray-300">Resets all votes within a specifc category. Optionally, you can target a specific judge. This does not delete their notes.</p>
      </div>
      {let resetVotesCategory = $state("")}
      {let resetVotesJudgeId = $state("")}
      <div class="grid grid-cols-2 gap-2">
        <label for="category-select">Category:</label>
        <select id="category-select" bind:value={resetVotesCategory}>
          {#each Object.values(SortedSubmissionsCategory) as category}
            <option value={category}>{m[`common.sortedCategories.${category as SortedSubmissionsCategory}.dropdown`]()}</option>
          {/each}
        </select>
        <label for="judge-select">Judge:</label>
        <select id="judge-select" bind:value={resetVotesJudgeId}>
          {#each judges as judge}
            <option value={judge.id}>{judge.name}</option>
          {/each}
        </select>
      </div>
      <Button
        disabled={!enableDangerZone}
        onclick={async () => {
          if (resetVotesCategory) {
            const result = await resetVotes({ category: resetVotesCategory, judgeId: parseInt(resetVotesJudgeId) });
            toast.success(`Reset ${result.count} votes for category ${resetVotesCategory}.`);
          }
        }}>Reset Votes</Button
      >
    </div>
    <div class={oneShotClass} id="move-submission">
      {let moveSubmissionSubmissionId = $state("")}
      {let moveSubmissionNewCategory = $state("")}
      <div class={oneShotTextClass}>
        <p class="text-2xl/tight">Move Submission</p>
        <p class="text-gray-300">Move a submission to a different category. This <b>does</b> delete judge votes and notes for the selected submission.</p>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <label for="submission-id-input">Sorted Submission ID</label>
        <input id="submission-id-input" type="text" placeholder="Enter submission ID" bind:value={moveSubmissionSubmissionId} />
        <label for="new-category-select">New Category</label>
        <select id="new-category-select" bind:value={moveSubmissionNewCategory}>
          {#each Object.values(SortedSubmissionsCategory) as category}
            <option value={category}>{m[`common.sortedCategories.${category as SortedSubmissionsCategory}.dropdown`]()}</option>
          {/each}
        </select>
      </div>
      <Button
        onclick={async () => {
          if (moveSubmissionSubmissionId) {
            const result = await moveSubmission({ submissionId: parseInt(moveSubmissionSubmissionId), newCategory: moveSubmissionNewCategory as SortedSubmissionsCategory });
            toast.success(`Moved submission ${moveSubmissionSubmissionId} successfully.`);
          }
        }}>Move Submission</Button
      >
    </div>
    <div class={oneShotClass} id="delete-sorted-submission">
      {let deleteSubmissionId = $state("")}
      <div class={oneShotTextClass}>
        <p class="text-2xl/tight">Delete Sorted Submission</p>
        <p class="text-gray-300">Delete a sorted submission by its ID. This will also remove all associated votes.</p>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <label for="ds-submission-id-input">Sorted Submission ID</label>
        <input id="ds-submission-id-input" type="text" placeholder="Submission ID" bind:value={deleteSubmissionId} />
      </div>
      <Button
        disabled={!enableDangerZone}
        onclick={async () => {
          if (deleteSubmissionId && !isNaN(parseInt(deleteSubmissionId))) {
            const result = await deleteSortedSubmission({ submissionId: parseInt(deleteSubmissionId) });
            if (result.error) {
              toast.error(result.error);
            } else {
              toast.success(`Deleted submission ${deleteSubmissionId} successfully.`);
            }
          }
        }}>Delete Submission</Button
      >
    </div>
    <div class={oneShotClass} id="set-user-beatsaver-ids">
      {let bsIdJudgeId = $state("")}
      {let bsIds = $state("")}
      <div class={oneShotTextClass}>
        <p class="text-2xl/tight">Set User BeatSaver IDs</p>
        <p class="text-gray-300">Set the BeatSaver IDs for a specific judge.</p>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <label for="judge-select">Judge:</label>
        <select id="judge-select" bind:value={bsIdJudgeId}>
          {#each judges as judge}
            <option value={judge.id}>{judge.name}</option>
          {/each}
        </select>
        <label for="bs-ids-input">BeatSaver IDs (comma separated)</label>
        <input id="bs-ids-input" type="text" placeholder="BeatSaver IDs" bind:value={bsIds} />
      </div>
      <div class="flex-row-center gap-2">
      <Button
        onclick={async () => {
          let judge = judges.find((j) => j.id === parseInt(bsIdJudgeId));
          if (!judge) {
            toast.error(`Judge with ID ${bsIdJudgeId} not found.`);
            return;
          }
          bsIds = judge.beatSaverIds.join(",");
        }}>Load BeatSaver IDs</Button
      >
      <Button
        onclick={async () => {
          if (
            bsIdJudgeId &&
            !isNaN(parseInt(bsIdJudgeId)) &&
            bsIds
              .split(",")
              .map((id) => id.trim())
              .every((id) => !isNaN(parseInt(id)))
          ) {
            const result = await setUserBSId({ judgeId: parseInt(bsIdJudgeId), bsId: bsIds.split(",").map((id) => id.trim()) });
            if (`error` in result) {
              toast.error(result.error);
            } else {
              await refreshJudges();
              toast.success(`Set BeatSaver IDs for judge ${bsIdJudgeId} successfully.`);
            }
          }
        }}>Set BeatSaver IDs</Button
      >
      </div>
    </div>
    <div class={oneShotClass} id="update-null-values">
      <div class={oneShotTextClass}>
        <p class="text-2xl/tight">Update Null Values</p>
        <p class="text-gray-300">Update all submissions that have null hash values by fetching the latest data from BeatSaver.</p>
      </div>
      <Button
        onclick={async () => {
          const result = await updateNullValues();
          toast.success(`Updated ${result.updatedCount} submissions with null values.`);
        }}>Update Null Values</Button
      >
    </div>
    <div class={oneShotClass} id="run-involved-check">
      <div class={oneShotTextClass}>
        <p class="text-2xl/tight">Run Involved Check</p>
        <p class="text-gray-300">Check all submissions for involved mappers and update accordingly. This will not change votes of judges who have already voted.</p>
      </div>
      <Button
        disabled={!enableDangerZone}
        onclick={async () => {
          const result = await runInvolvedCheck();
          toast.success(`Involved check completed successfully.`);
        }}>Run Involved Check</Button
      >
    </div>
    <div class={oneShotClass} id="check-duplicate-votes">
      {let shouldRemoveDuplicates = $state(true)}
      <div class={oneShotTextClass}>
        <p class="text-2xl/tight">Check Duplicate Votes</p>
        <p class="text-gray-300">Check for duplicate votes and optionally remove them, keeping the most recently updated vote.</p>
        <label class="flex items-center gap-2 text-gray-300">
          <input type="checkbox" bind:checked={shouldRemoveDuplicates} />
          Remove duplicate votes
        </label>
      </div>
      <Button
        disabled={!enableDangerZone}
        onclick={async () => {
          const result = await checkDuplicateVotes({ shouldRemove: shouldRemoveDuplicates });
          toast.success(`Found ${result.duplicateCount} duplicate votes.`);
        }}>Check Duplicate Votes</Button
      >
    </div>
    <div class={oneShotClass} id="get-final-votes">
      {let finalVotesCategory = $state(SortedSubmissionsCategory.MapperOfTheYear)}
      <div class={oneShotTextClass}>
        <p class="text-2xl/tight">Get Final Votes</p>
        <p class="text-gray-300">Get the final vote summary for a category, excluding votes from involved mappers.</p>
      </div>
      <select id="new-category-select" bind:value={finalVotesCategory}>
        {#each Object.values(SortedSubmissionsCategory) as category}
          <option value={category}>{m[`common.sortedCategories.${category as SortedSubmissionsCategory}.dropdown`]()}</option>
        {/each}
      </select>
      <Button
        onclick={async () => {
          const result = await getFinalVotes({ category: finalVotesCategory });
          const link = document.createElement("a");
          link.href = URL.createObjectURL(new Blob([result], { type: "text/markdown" }));
          link.download = `2026-final-votes-${finalVotesCategory}.md`;
          link.click();
          URL.revokeObjectURL(link.href);
          link.remove();
          toast.success(`Final votes retrieved successfully.`);
        }}>Get Final Votes</Button
      >
    </div>
    <div class={oneShotClass} id="edit-sorted-submission">
      <div class={oneShotTextClass}>
        <p class="text-2xl/tight">Edit Sorted Submission</p>
        <p class="text-gray-300">Edit the details of a sorted submission.</p>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <label for="bs-ids-input">Sorted Submission ID</label>
        <input id="bs-ids-input" type="text" placeholder="Sorted Submission ID" bind:value={editSSId} />
      </div>
      <Button
        onclick={async () => {
          getSortedSubmission({ submissionId: parseInt(editSSId) }).then((result) => {
            if (!result.success) {
              toast.error("Sorted submission not found.");
              return;
            }
            const ss = result.submission;
            // @ts-expect-error: TypeScript may complain about optional chaining and nullish coalescing here, but it's safe in this context.
            editSSData = { bsrId: ss?.bsrId ?? "", name: ss?.name ?? "", difficulty: ss?.difficulty ?? undefined, characteristic: ss?.characteristic ?? undefined };
            showEditSortedSubmissionDialog = true;
          });
        }}>Open Editor</Button
      >
    </div>
  </div>
</div>

<!-- svelte-ignore state_referenced_locally -->
<Dialog bind:showDialog={showCategoriesDialog}>
  <div class="w-full max-w-xl bg-black/90" role="presentation" onclick={(e) => e.stopPropagation()}>
    {let selectedJudge = $derived(judges.find((j) => j.id === selectedJudgeId))}
    {let selectedCategories = $state(selectedJudge?.permittedCategories ?? [])}
    <p class="m-2 text-2xl">Edit categories for {selectedJudge?.name}</p>
    <div class="flex-row-center flex-wrap gap-2">
      {#each Object.values(SortedSubmissionsCategory) as category}
        {let isSelected = $derived(selectedCategories.includes(category))}
        <Button
          class={isSelected ? "bg-green-500" : "bg-gray-800"}
          onclick={async (e) => {
            e.stopPropagation();
            if (isSelected) {
              selectedCategories = selectedCategories.filter((c) => c !== category);
            } else {
              selectedCategories = [...selectedCategories, category];
            }
          }}
        >
          {category}
        </Button>
      {/each}
    </div>
    <div class="flex-row-center {selectedJudge ? `visible` : `invisible`} my-2 gap-4">
      <Button class="bg-white/10" onclick={() => (showCategoriesDialog = false)}>Close</Button>
      <Button
        class="bg-white/10"
        onclick={async () => {
          await setUserCategories({ judgeId: selectedJudge?.id ?? -1, categories: selectedCategories });
          showCategoriesDialog = false;
          toast.success("Categories updated successfully.");
          await refreshJudges();
        }}>Save</Button
      >
    </div>
  </div>
</Dialog>

<Dialog bind:showDialog={showProgressDialogOpen}>
  <div class="w-full max-w-xl bg-black/90" role="presentation" onclick={(e) => e.stopPropagation()}>
    <p class="m-2 text-2xl">Judge Stats</p>
    {#if judgeStats}
      <div class="mt-4 flex-col-center gap-2 rounded-2xl bg-black/50 p-4">
        <p class="text-xl font-bold">Vote Summary</p>
        {#each Object.entries(judgeStats) as [category, summary]}
          {let percentage = $derived((summary.votes / (summary.submissionCount || 1)) * 100)}
          <div class="grid grid-cols-[1fr_2fr] gap-4">
            <p>{m[`common.sortedCategories.${category as SortedSubmissionsCategory}.dropdown`]()}</p>
            <span class="w-64 rounded-2xl bg-gray-500">
              <span class="rounded-2xl bg-green-500 text-center whitespace-nowrap" style="width: {percentage}%; display: inline-block;"><p class="px-4">{percentage.toFixed(1)}% - {summary.votes}/{summary.submissionCount}</p></span>
            </span>
          </div>
        {/each}
      </div>
    {:else}
      <p class="m-2">Loading...</p>
    {/if}
    <div class="my-2 flex-row-center gap-4">
      <Button class="bg-white/10" onclick={() => (showProgressDialogOpen = false)}>Close</Button>
    </div>
  </div>
</Dialog>

<Dialog bind:showDialog={showEditSortedSubmissionDialog}>
  <div class="w-full max-w-xl bg-black/90" role="presentation" onclick={(e) => e.stopPropagation()}>
    <p class="m-2 text-2xl">Edit Sorted Submission</p>
    <div class="flex-col-center gap-2 rounded-2xl bg-black/50 p-4 [&>input]:bg-white">
      <label class="flex flex-col gap-1">
        BSR ID
        <input type="text" bind:value={editSSData.bsrId} class="rounded p-1" />
      </label>
      <label class="flex flex-col gap-1">
        Name
        <input type="text" bind:value={editSSData.name} class="rounded p-1" />
      </label>
      <label class="flex flex-col gap-1">
        Difficulty
        <select bind:value={editSSData.difficulty} class="rounded p-1">
          <option value="">Select Difficulty</option>
          {#each Object.values(DifficultyEnum) as difficulty}
            <option value={difficulty}>{difficulty}</option>
          {/each}
        </select>
      </label>
      <label class="flex flex-col gap-1">
        Characteristic
        <select bind:value={editSSData.characteristic} class="rounded p-1">
          <option value="">Select Characteristic</option>
          {#each Object.values(CharacteristicEnum) as characteristic}
            <option value={characteristic}>{characteristic}</option>
          {/each}
        </select>
      </label>
    </div>
    <div class="my-2 flex-row-center gap-4">
      <Button class="bg-white/10" onclick={() => (showEditSortedSubmissionDialog = false)}>Close</Button>
      <Button
        class="bg-white/10"
        onclick={async () => {
          await editSortedSubmissionData({
            submissionId: parseInt(editSSId),
            data: {
              bsrId: editSSData.bsrId == "" ? undefined : editSSData.bsrId,
              name: editSSData.name == "" ? undefined : editSSData.name,
              // @ts-expect-error: Allow empty string to be treated as undefined for optional enum fields
              difficulty: editSSData.difficulty == "" ? undefined : editSSData.difficulty,
              // @ts-expect-error: Allow empty string to be treated as undefined for optional enum fields
              characteristic: editSSData.characteristic == "" ? undefined : editSSData.characteristic,
            },
          });
          showEditSortedSubmissionDialog = false;
          toast.success("Submission updated successfully.");
        }}>Save</Button
      >
    </div>
  </div>
</Dialog>
