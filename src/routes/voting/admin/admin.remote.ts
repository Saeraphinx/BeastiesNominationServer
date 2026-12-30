import { command, query } from "$app/server";
import { z } from "zod";
import { getJudgeFromEvent } from "../../../lib/server/auth";
import { PublicVotingConfig } from "../../../lib/server/publicVotingConfig";
import { CardType, iPublicVotingFinalistConfigSchema, iPublicVotingFinalistsConfigSchema, MadeByString, SortedSubmissionsCategory, type IPublicVotingFinalistConfig } from "../../../lib/shared/goodies";
import { PublicVote, SortedSubmission } from "../../../lib/server/database";
import { getMap, getPlaylist, getUser } from "../../../lib/shared/getMap";

export const getVoteStats = query(async () => {
        const { judge } = await getJudgeFromEvent();
        if (!judge.roles.includes("finalist-admin")) {
            throw new Error("Unauthorized");
        }

        const config = PublicVotingConfig.getInstance();
        let count = config.finalistConfig.map((f) => f.finalists.length).reduce((a, b) => a + b, 0);

        return {
            voteCount: await PublicVote.count(),
            uniqueVoters: await PublicVote.count({
                col: "userId",
                distinct: true
            }),
            finalistCount: count,
        }
    }
);

export const getFinalistConfigFromSSID = query(
    z.object({
        ssID: z.number(),
    }),
    async ({ ssID }) => {
        const { judge } = await getJudgeFromEvent();
        if (!judge.roles.includes("finalist-admin")) {
            return { error: "Unauthorized" };
        }

        let ss = await SortedSubmission.findByPk(ssID);
        if (!ss) {
            return { error: "SSID not found" };
        }
        switch (ss.category) {
            case SortedSubmissionsCategory.OST:
                return {
                    ssID: ss.id,
                    bsr: undefined,
                    artist: ``,
                    name: ss.name!,
                    mapper: ``,
                    characteristic: undefined,
                    difficulty: undefined,
                    preview: undefined,
                } satisfies IPublicVotingFinalistConfig;
            case SortedSubmissionsCategory.PackOfTheYear:
                let playlistData = await getPlaylist(ss.name!);
                if (!playlistData) {
                    return { error: "Playlist not found" };
                }
                return {
                    ssID: ss.id,
                    bsr: playlistData.playlist.playlistId.toString(),
                    artist: ``,
                    name: playlistData.playlist.name,
                    mapper: playlistData.playlist.owner.name,
                    characteristic: undefined,
                    difficulty: undefined,
                    preview: undefined,
                } satisfies IPublicVotingFinalistConfig;
            case SortedSubmissionsCategory.MapperOfTheYear:
            case SortedSubmissionsCategory.LighterOfTheYear:
            case SortedSubmissionsCategory.RookieMapperOfTheYear:
            case SortedSubmissionsCategory.RookieLighterOfTheYear:
                let userData = await getUser(ss.name!);
                if (!userData) {
                    return { error: "User not found" };
                }
                return {
                    ssID: ss.id,
                    bsr: userData.id.toString(),
                    artist: ``,
                    name: userData.name,
                    mapper: ``,
                    characteristic: undefined,
                    difficulty: undefined,
                    preview: undefined,
                } satisfies IPublicVotingFinalistConfig;
            default:
                let mapData = await getMap(ss.bsrId!);
                if (!mapData) {
                    return { error: "Map not found" };
                }
                return {
                    ssID: ss.id,
                    bsr: ss.bsrId!,
                    cardType: `map`,
                    artist: mapData.metadata.songAuthorName,
                    name: mapData.metadata.songName,
                    mapper: mapData.metadata.levelAuthorName,
                    // @ts-expect-error: not fighting this now
                    characteristic: ss.characteristic ?? undefined,
                    // @ts-expect-error: not fighting this now
                    difficulty: ss.difficulty ?? undefined,
                    preview: undefined,
                } satisfies IPublicVotingFinalistConfig;
        }
    }
);

// get the config using the public route
export const setVotingSettings = command(
    z.object({
        votingEnabled: z.boolean(),
        votingStartDate: z.iso.datetime(),
        votingEndDate: z.iso.datetime(),
    }),
    async ({ votingEnabled, votingStartDate, votingEndDate }) => {
        const { judge } = await getJudgeFromEvent();
        if (!judge.roles.includes("finalist-admin")) {
            throw new Error("Unauthorized");
        }

        const config = PublicVotingConfig.getInstance();
        config.config = {
            votingEnabled,
            votingStartDate: new Date(votingStartDate),
            votingEndDate: new Date(votingEndDate),
        };
        config.saveConfig();
        console.log(`Voting settings updated by admin ${judge.id}:`, config.config);
    }
);

export const resetCategories = command(z.object({
    shouldResetAll: z.boolean()
}), async ({ shouldResetAll }) => {
    const { judge } = await getJudgeFromEvent();
    if (!judge.roles.includes("finalist-admin")) {
        throw new Error("Unauthorized");
    }


    const config = PublicVotingConfig.getInstance();
    for (const [i, category] of Object.values(SortedSubmissionsCategory).entries()) {
        if (config.getCategory(category) && !shouldResetAll) {
            continue;
        } else {
            console.log(`Resetting category ${category} as shouldResetAll is true`);
        }
        config.setCategory(category, {
            categoryCode: category,
            orderNumber: i,
            cardType: CardType.Map,
            isRankedVoting: true,
            madeByString: MadeByString.Mapped,
            finalists: [],
        });
        console.log(`Category ${category} has been reset`);
    }
    config.saveConfig();
})

export const setCategoryConfig = command(
    z.object({
        category: z.enum(SortedSubmissionsCategory),
        categoryConfig: iPublicVotingFinalistsConfigSchema.omit({ finalists: true }),
    }),
    async ({ category, categoryConfig }) => {
        const { judge } = await getJudgeFromEvent();
        if (!judge.roles.includes("finalist-admin")) {
            throw new Error("Unauthorized");
        }

        const config = PublicVotingConfig.getInstance();
        let currentCategoryConfig = config.getCategory(category);
        config.setCategory(category, {
            ...categoryConfig,
            finalists: currentCategoryConfig?.finalists ?? [],
        });

        config.saveConfig();
        console.log(`Category config updated by admin ${judge.id}:`, categoryConfig);
    }
);

export const addPVFinalist = command(
    z.object({
        category: z.enum(SortedSubmissionsCategory),
        finalist: iPublicVotingFinalistConfigSchema,
    }),
    async ({ category, finalist }) => {
        const { judge } = await getJudgeFromEvent();
        if (!judge.roles.includes("finalist-admin")) {
            throw new Error("Unauthorized");
        }

        const config = PublicVotingConfig.getInstance();
        let categoryConfig = config.getCategory(category);
        if (categoryConfig) {
            categoryConfig.finalists.push(finalist);
        } else {
            categoryConfig = {
                categoryCode: category,
                orderNumber: config.finalistConfig.length,
                cardType: CardType.Map,
                isRankedVoting: true,
                madeByString: MadeByString.Mapped,
                finalists: [finalist],
            };
        }

        config.setCategory(category, categoryConfig);
        config.saveConfig();
        console.log(`Finalist added by admin ${judge.id}:`, finalist);
    }
);

export const removePVFinalist = command(
    z.object({
        category: z.enum(SortedSubmissionsCategory),
        ssID: z.number(),
    }),
    async ({ category, ssID }) => {
        const { judge } = await getJudgeFromEvent();
        if (!judge.roles.includes("finalist-admin")) {
            throw new Error("Unauthorized");
        }

        const config = PublicVotingConfig.getInstance();
        let categoryConfig = config.getCategory(category);
        if (categoryConfig) {
            categoryConfig.finalists = categoryConfig.finalists.filter((f) => f.ssID !== ssID);
            config.setCategory(category, categoryConfig);
            config.saveConfig();
            console.log(`Finalist ${ssID} removed by admin ${judge.id}:`, ssID);
        } else {
            throw new Error("Category not found");
        }
    }
);

export const updatePVFinalist = command(
    z.object({
        category: z.enum(SortedSubmissionsCategory),
        finalist: iPublicVotingFinalistConfigSchema,
    }),
    async ({ category, finalist }) => {
        const { judge } = await getJudgeFromEvent();
        if (!judge.roles.includes("finalist-admin")) {
            throw new Error("Unauthorized");
        }

        const config = PublicVotingConfig.getInstance();
        let categoryConfig = config.getCategory(category);
        if (categoryConfig) {
            const index = categoryConfig.finalists.findIndex((f) => f.ssID === finalist.ssID);
            if (index !== -1) {
                categoryConfig.finalists[index] = finalist;
                config.setCategory(category, categoryConfig);
                config.saveConfig();
                console.log(`Finalist ${finalist.ssID} updated by admin ${judge.id}:`, finalist);
            }
        } else {
            throw new Error("Category not found");
        }
    }
);

export const fixMyFuckups = command(async () => {
    const { judge } = await getJudgeFromEvent();
    if (!judge.roles.includes("finalist-admin")) {
        throw new Error("Unauthorized");
    }

    const config = PublicVotingConfig.getInstance();
    // Implement the logic to fix the fuckups here
    for (const category of Object.values(SortedSubmissionsCategory)) {
        let categoryConfig = config.getCategory(category);
        if (categoryConfig) {
            if (categoryConfig.cardType == CardType.User || categoryConfig.cardType == CardType.Playlist) {
                for (const finalist of categoryConfig.finalists) {
                    if (!finalist.bsr) {
                        console.log(`Finalist ${finalist.ssID} in category ${category} is missing bsr`);
                        let ss = await getFinalistConfigFromSSID({ssID: finalist.ssID});
                        if (ss && ss.bsr) {
                            finalist.bsr = ss.bsr;
                            console.log(`Finalist ${finalist.ssID} in category ${category} updated with bsr:`, ss.bsr);
                        }
                    }
                }
            }
        }
    }
});