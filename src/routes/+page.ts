import type { PageLoad } from "./$types";
import { isVotingOpen } from "./api/pVoting.remote";
import { redirect } from "@sveltejs/kit";

export const load: PageLoad = async ({ data }) => {
    const publicVotingConfig = await isVotingOpen();
    if (publicVotingConfig) {
      throw redirect(307, `/voting`);
    }
};
