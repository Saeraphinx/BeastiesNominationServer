<script lang="ts">
    import { getPVConfig } from "../api/pVoting.remote";

    const votingConfig = await getPVConfig();
</script>

<div class="m-4 flex flex-col items-center justify-center gap-4 text-center">
  <h1 class="rounded-xl bg-black/70 p-4 text-4xl">2026 BeastSaber Mapping Awards</h1>

  <div class="flex max-w-xl flex-col items-center justify-center rounded-xl bg-black/70 p-4 text-lg">
    <p class="">
      Welcome to the 2026 BeastSaber Mapping Awards Judging panel!<br />This year, we've completely rewritten the website (it should look mostly the same... just don't look too closely) to use SvelteKit, as that's what the BeastSaber site, as well as
      BeatMods & the upcoming ModelSaber rewrite use.
    </p>
    <p class="mt-4 text-xl">Tentative Timeline:</p>
    <table class="table-fixed">
      <thead>
        <tr>
          <th class="w-32">Event</th>
          <th class="w-32">Start Date</th>
          <th class="w-32">End Date</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Submission</td>
          <td>2026-10-07</td>
          <td>2026-12-15</td>
        </tr>
        <tr>
          <td>Judging</td>
          <td>TBD</td>
          <td>2026-12-28</td>
        </tr>
        <tr>
          <td>Finalist Voting</td>
          <td>{new Date(votingConfig?.config.votingStartDate).toLocaleDateString()}</td>
          <td>{new Date(votingConfig?.config.votingEndDate).toLocaleDateString()}</td>
        </tr>
      </tbody>
    </table>
  </div>
</div>
