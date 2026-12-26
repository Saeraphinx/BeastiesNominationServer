import { command, getRequestEvent, query } from "$app/server";
import { PublicVotingConfig } from "../../lib/server/publicVotingConfig";
import type { WhereOptions } from "sequelize";
import { z } from "zod";
import { SortedSubmissionsCategory } from "../../lib/shared/goodies";
import { PublicVote, SortedSubmission } from "../../lib/server/database";

export const isVotingOpen = query(async () => {
    const config = PublicVotingConfig.getInstance();
    const now = new Date();
    return config.config.votingEnabled && now >= config.config.votingStartDate;
});

export const getPVConfig = query(async () => {
    const config = PublicVotingConfig.getInstance();
    const user = getUser();
    if (!user) {
        return { config: config.config, finalists: config.finalistConfig };
    }

    let acceptedIds = config.finalistConfig.map((f) => f.finalists.map((ff) => ff.ssID)).flat();
    let submittedIds: number[] = await SortedSubmission.findAll({
        where: {
            id: acceptedIds,
        },
    })
        .then((submissions) => {
            return submissions.filter((sub) => sub.submitterIds.includes(user.id)).map((sub) => sub.id);
        })
        .catch(() => []);

    let voteFindWhereOptions: WhereOptions<PublicVote> = {};
    if (user.beatSaverId) {
        voteFindWhereOptions = {
            userId: user.beatSaverId,
            service: `beatsaver`,
        };
    } else {
        voteFindWhereOptions = {
            userId: user.id,
            service: user.service,
        };
    }

    let votes: PublicVote[] = await PublicVote.findAll({
        where: voteFindWhereOptions,
    }).catch(() => []);

    return { config: {
        votingEnabled: config.config.votingEnabled,
        votingStartDate: config.config.votingStartDate.toISOString(),
        votingEndDate: config.config.votingEndDate.toISOString(),
    }, finalists: config.finalistConfig, submittedIds, votes };
});

export const vote = command(
    z.object({
        category: z.enum(SortedSubmissionsCategory),
        ssID: z.number(),
        vote: z.enum([`1`, `2`, `3`, `public`]),
    }),
    async ({ category, ssID, vote }) => {
        const user = getUser();
        const config = PublicVotingConfig.getInstance();
        if (!user) {
            throw new Error("User not authenticated");
        }

        let categoryConfig = config.getCategory(category);
        if (!categoryConfig) {
            throw new Error("Category not found");
        }

        let voteIsRanked = vote !== `public`;

        if (voteIsRanked && !user.isVerifiedMapper) {
            throw new Error("Ranked voting is only allowed for verified mappers");
        }

        if (voteIsRanked) {
            if (!categoryConfig.verifiedVotingConfig.isRankedVoting) {
                throw new Error("Ranked voting is not allowed for this category");
            }

            let existingVote = await PublicVote.findOne({
                where: {
                    userId: user.beatSaverId ?? user.id,
                    service: user.beatSaverId ? `beatsaver` : user.service,
                    score: vote === `1` ? 1 : vote === `2` ? 2 : vote === `3` ? 3 : null,
                },
            });

            if (existingVote) {
                existingVote.ssID = ssID;
                await existingVote.save();
            } else {
                await PublicVote.create({
                    userId: user.beatSaverId ?? user.id,
                    service: user.beatSaverId ? `beatsaver` : user.service,
                    ssID: ssID,
                    score: vote === `1` ? 1 : vote === `2` ? 2 : vote === `3` ? 3 : null,
                    category: category,
                });
            }
        } else {
            // non-ranked voting
            if (categoryConfig.verifiedVotingConfig.isRankedVoting && user.isVerifiedMapper) {
                throw new Error("Non-ranked voting is not allowed for this category");
            }

            let existingVote = await PublicVote.findOne({
                where: {
                    userId: user.beatSaverId ?? user.id,
                    service: user.beatSaverId ? `beatsaver` : user.service,
                    category: category,
                },
            });

            if (existingVote) {
                existingVote.ssID = ssID;
                await existingVote.save();
            } else {
                existingVote = await PublicVote.create({
                    userId: user.beatSaverId ?? user.id,
                    service: user.beatSaverId ? `beatsaver` : user.service,
                    ssID: ssID,
                    score: null,
                    category: category,
                });
            }
            return { success: true };
        }
    }
);

export const clearVote = command(
    z.object({
        ssID: z.number(),
    }),
    async ({ ssID }) => {
        const user = getUser();
        if (!user) {
            throw new Error("Not logged in");
        }

        const existingVote = await PublicVote.findOne({
            where: {
                userId: user.beatSaverId ?? user.id,
                service: user.beatSaverId ? `beatsaver` : user.service,
                ssID: ssID,
            },
        });

        if (existingVote) {
            await existingVote.destroy();
            return { success: true };
        } else {
            return { success: false };
        }
    }
);

function getUser() {
    const event = getRequestEvent();
    const user = event.locals.user;
    return user;
}
