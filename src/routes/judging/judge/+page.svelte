<script lang="ts">
  import Button from "../../../lib/components/common/Button.svelte";
  import { m } from "../../../lib/paraglide/messages.js";
  import { SortedSubmissionsCategory } from "../../../lib/shared/goodies.js";
  import { getJudgeStats } from "../../api/judging.remote.js";

  const { data: _internal } = $props();
  const { judge } = $derived(_internal);

  let categories = $derived.by(() => {
    if (judge.roles.includes("admin")) {
      return Object.values(SortedSubmissionsCategory);
    } else if (!judge.roles.includes(`judge`)) {
      return [];
    } else {
      return judge.permittedCategories ?? [];
    }
  });

  const categoriesList = $derived.by(() => {
    let ret: Record<string, string[]> = {};
    for (const category of categories) {
      let catCat = category.split(`-`)[0];
      if (!ret[catCat]) {
        ret[catCat] = [];
      }
      ret[catCat].push(category);
    }
    return ret;
  });

  let voteSummary = await getJudgeStats();
</script>

<div class="[&>div]:mb-4">
  <div class="mt-4 flex-col-center gap-2 rounded-2xl bg-black/50 p-4">
    <p class="text-xl font-bold">Vote Summary</p>
    {#each Object.entries(voteSummary) as [category, summary]}
      {let percentage = $derived((summary.votes / (summary.submissionCount || 1)) * 100)}
      <div class="grid grid-cols-[1fr_2fr] gap-4">
        <p>{m[`common.sortedCategories.${category as SortedSubmissionsCategory}.dropdown`]()}</p>
        <span class="w-64 rounded-2xl bg-gray-500">
          <span class="rounded-2xl bg-green-500 text-center" style="width: {percentage}%; display: inline-block;"><p class="px-4">{percentage.toFixed(1)}%</p></span>
        </span>
      </div>
    {/each}
  </div>
  <div class="flex-row-center max-w-2xl flex-wrap gap-2 rounded-2xl bg-black/50 p-4">
    <p class="w-full text-center text-xl font-bold">Select Category</p>
    {#each Object.keys(categoriesList) as categoryCategory}
      <span class="mx-8 h-1 w-full bg-gray-500/10"></span>
      <p class="w-full text-center text-2xl">{categoryCategory}</p>
      {#each categoriesList[categoryCategory] as subcategory}
        <Button href="/judging/judge/{subcategory}">{m[`common.sortedCategories.${subcategory as SortedSubmissionsCategory}.title`]()}</Button>
      {/each}
    {/each}
  </div>
</div>
