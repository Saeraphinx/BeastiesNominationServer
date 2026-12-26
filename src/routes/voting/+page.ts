import { redirect } from "@sveltejs/kit";
import type { PageLoad } from "./$types";
import { getJudge } from "../api/judging.remote";
import { m } from "../../lib/paraglide/messages";
import { isVotingOpen } from "../api/pVoting.remote";

export const load: PageLoad = async ({ data, parent, fetch, url }) => {
    let parentData = await parent();

    const defualtObj = {
        fetch: fetch,
        user: parentData.user,
        pageMetadata: {
            title: m[`homepage.title`](),
        },
    };

    const shouldVotingBeOpen = await isVotingOpen();
    if (shouldVotingBeOpen) {
        return defualtObj;
    }

    const judge = await getJudge().catch(() => { throw redirect(307, "/api/auth/discord") });
    if (!judge) {
        throw redirect(307, "/api/auth/discord");
    }

    const isAdmin = judge.roles.includes("admin") || judge.roles.includes("finalist-admin");
    if (!isAdmin) {
        throw redirect(307, "/judging");
    }

    return {
        ...defualtObj,
        judge,
    };
};
