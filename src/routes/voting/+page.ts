import { redirect } from "@sveltejs/kit";
import type { PageLoad } from "./$types";
import { getJudge } from "../api/judging.remote";
import { m } from "../../lib/paraglide/messages";

export const load: PageLoad = async ({ data, parent, fetch, url }) => {
    let parentData = await parent();

    if (!parentData.user) {
        throw redirect(307, "/api/auth/discord");
    } else if (parentData.user.service !== `judgeId`) {
        throw redirect(307, "/");
    }

    const judge = await getJudge();
    if (!judge) {
        throw redirect(307, "/");
    }

    const isAdmin = judge.roles.includes("admin") || judge.roles.includes("finalist-admin");
    if (!isAdmin) {
        throw redirect(307, "/judging");
    }

    return {
        fetch: fetch,
        user: parentData.user,
        judge,
        pageMetadata: {
            title: m[`homepage.title`](),
        },
    };
};
