<script lang="ts">
  import type { InferAttributes } from "sequelize";
  import type { SortedSubmission, JudgeVote } from "../../server/database";
  import type { BSMap, BSUser, BSPlaylist } from "../../shared/beatsaverTypes";
  import MapBase from "./MapBase.svelte";
  import Button from "../common/Button.svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { CharacteristicEnum, DifficultyEnum, isDiffCharRequiredSortedSubmission, isNameRequiredSortedSubmission, SortedSubmissionsCategory } from "../../shared/goodies";
  import { approveSubmission } from "../../../routes/api/sorting.remote";
  import { fade, fly } from "svelte/transition";
  import { toast } from "svelte-sonner";
  import { includes } from "zod";
  import Dialog from "../common/Dialog.svelte";
  import { vote } from "../../../routes/api/judging.remote";
  import pDebounce from "p-debounce";
  import heartRemoveOutline from "#lib/media/icons/heart-x.svg";

  let props: {
    sortedSubmission: InferAttributes<SortedSubmission>;
    vote?: InferAttributes<JudgeVote>;
    bsAPI?: BSMap;
    bsAPIUser?: BSUser;
    bsAPIPlaylist?: BSPlaylist;
    onVote: (vote: InferAttributes<JudgeVote>) => void;
    enableButtons: boolean;
  } & HTMLAttributes<HTMLDivElement> = $props();

  let divProps = $derived.by(() => {
    const { sortedSubmission, bsAPI, vote, ...rest } = props;
    return rest;
  });

  let subText = $derived.by(() => {
    let text = `#${props.sortedSubmission.id}`;
    if (isNameRequiredSortedSubmission(props.sortedSubmission.category) && !props.sortedSubmission.category.includes(`Pack`) && !props.sortedSubmission.category.includes(`OST`)) {
      return `${text} |${props.sortedSubmission.name ?? "Unnamed Submission"} | ${props.bsAPIUser?.stats?.firstUpload ?? "Unknown Upload Date"}`;
    } else if (props.sortedSubmission.category.includes(`Pack`)) {
      return `${text} |${props.sortedSubmission.name ?? "Unnamed Submission"} | ${props.bsAPIPlaylist?.playlist.createdAt ?? "Unknown Playlist"}`;
    } else if (props.sortedSubmission.category.includes(`OST`)) {
      return `${text}`;
    }
    text += ` | ${props.bsAPI?.id}`;
    if (props.sortedSubmission.category.startsWith(`Ranked`)) {
      let selectedDiff = props.bsAPI?.versions[0].diffs.find((diff) => diff.characteristic === props.sortedSubmission.characteristic && diff.difficulty === props.sortedSubmission.difficulty);
      text = `${text} | BL: ${selectedDiff?.blStars ?? "N/A"}★ | SS: ${selectedDiff?.stars ?? "N/A"}★`;
    } else if (props.sortedSubmission.category.startsWith(`Mods`)) {
      let selectedDiff = props.bsAPI?.versions[0].diffs.find((diff) => diff.characteristic === props.sortedSubmission.characteristic && diff.difficulty === props.sortedSubmission.difficulty);
      text = `${text} | NE: ${selectedDiff?.ne ?? "No"} | Chroma: ${selectedDiff?.chroma ?? "no"}`;
    } else {
      text = `${text} | ${new Date(props.bsAPI?.uploaded ?? 0).toLocaleDateString()}`;
    }
    return text;
  });

  let customData = $derived.by(() => {
    if (!isNameRequiredSortedSubmission(props.sortedSubmission.category)) {
      return undefined;
    }

    if (props.bsAPIUser) {
      return {
        name: props.bsAPIUser?.name ?? "Unknown User",
        icon: props.bsAPIUser?.avatar,
        link: `https://beatsaver.com/profile/${props.bsAPIUser?.id}`,
      };
    } else if (props.bsAPIPlaylist) {
      return {
        name: props.bsAPIPlaylist?.playlist.name ?? "Unknown Playlist",
        icon: props.bsAPIPlaylist?.playlist.playlistImage512,
        link: `https://beatsaver.com/playlist/${props.bsAPIPlaylist?.playlist.playlistId}`,
      };
    } else {
      return {
        name: props.sortedSubmission.name ?? "Unnamed Submission",
        icon: undefined,
        link: "#",
      };
    }
  });

  // svelte-ignore state_referenced_locally
  let note = $state(props.vote?.note);
  let noteSynced = props.vote !== undefined;
  // Votes load after mount, so pull the saved note in once when it first arrives
  $effect(() => {
    if (!noteSynced && props.vote) {
      noteSynced = true;
      note = props.vote.note;
    }
  });
  // svelte-ignore state_referenced_locally
  let voteValue: `1` | `0` | `-1` | `0.5` = $state((props.vote?.score as `1` | `0` | `-1` | `0.5`) ?? `-1`);
  const handleVotePromise = pDebounce.promise(
    async () => {
      let ret = vote({
        submissionId: props.sortedSubmission.id,
        score: voteValue,
        note: note ?? undefined,
      });
      toast.promise(ret, {
        loading: "Saving vote...",
        success: "Vote saved.",
        error: "Failed to save vote.",
      });
      props.onVote(await ret);
    },
    { after: true }
  );
  const handleVote = pDebounce(handleVotePromise, 1000, { before: true });
  const handleVoteText = pDebounce(handleVotePromise, 1000);

  const voteClass = $derived.by(() => {
    switch (props.vote?.score) {
      case `1`:
        return `ring-2 ring-green-500 `;
      case `0.5`:
        return `ring-2 ring-yellow-500`;
      case `0`:
        return `ring-2 ring-red-500`;
      default:
        return ``;
    }
  });
</script>

<MapBase category={props.sortedSubmission.category} map={props.bsAPI} custom={customData} characteristic={props.sortedSubmission.characteristic} difficulty={props.sortedSubmission.difficulty} {subText} ringClass={voteClass} {...divProps}>
  {#snippet children()}
    <div class="flex-col-center min-w-24 gap-2">
      <Button
        class="w-full hover:bg-green-500/40 {props.vote?.score === `1` ? `bg-green-500/20 ring-1 ring-green-500` : ``}"
        onclick={() => {
          voteValue = `1`;
          handleVote();
        }}
        disabled={!props.enableButtons}>Yes</Button
      >
      <Button
        class="w-full hover:bg-yellow-500/40 {props.vote?.score === `0.5` ? `bg-yellow-500/20 ring-1 ring-yellow-500` : ``}"
        onclick={() => {
          voteValue = `0.5`;
          handleVote();
        }}
        disabled={!props.enableButtons}>Involved</Button
      >
      <Button
        class="w-full rounded-bl-xl hover:bg-red-500/40 {props.vote?.score === `0` ? `bg-red-500/20 ring-1 ring-red-500` : ``}"
        onclick={() => {
          voteValue = `0`;
          handleVote();
        }}
        disabled={!props.enableButtons}>No</Button
      >
    </div>
    <textarea bind:value={note} oninput={handleVoteText} placeholder="Add a comment..." rows="4" class="w-full rounded-lg bg-black/50 p-2"></textarea>
  {/snippet}
  {#snippet extraButtons()}
    <button
      class="flex h-full items-center justify-center bg-black/20 p-1 text-2xl hover:bg-white/10"
      onclick={() => {
        voteValue = `-1`;
        handleVote();
      }}
    >
      <img src={heartRemoveOutline} alt="Remove Vote" />
    </button>
  {/snippet}
</MapBase>
