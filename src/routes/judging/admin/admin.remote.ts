import { command, query } from "$app/server";
import { Op, type InferAttributes, type WhereOptions } from "sequelize";
import { getJudgeFromEvent } from "../../../lib/server/auth";
import { Judge, JudgeVote, SortedSubmission } from "../../../lib/server/database";
import { z } from "zod";
import { iPublicVotingFinalistConfigSchema, iPublicVotingFinalistsConfigSchema, isNameRequiredSortedSubmission, SortedSubmissionsCategory, type IPublicVotingFinalistConfig } from "../../../lib/shared/goodies";
import { getBeatSaverMaps, getBeatSaverUsers } from "../../api/judging.remote";
import type { BSMap, BSPlaylist, BSUser } from "../../../lib/shared/beatsaverTypes";
import { Logger } from "../../../lib/server/logger";
import { PublicVotingConfig } from "../../../lib/server/publicVotingConfig";

// #region User Management
export const getUsers = query(async () => {
    const { judge } = await getJudgeFromEvent();
    if (!judge.roles.includes("admin")) {
        throw new Error("Unauthorized");
    }

    return (await Judge.findAll()).map((judge) => judge.toJSON());
});

export const editUserRole = command(
    z.object({
        judgeId: z.number(),
        role: z.enum([`sort`, `judge`]),
        addOrRemove: z.enum([`add`, `remove`]),
    }),
    async ({ judgeId, role, addOrRemove }) => {
        const { judge } = await getJudgeFromEvent();
        if (!judge.roles.includes("admin")) {
            throw new Error("Unauthorized");
        }

        const targetJudge = await Judge.findByPk(judgeId);
        if (!targetJudge) {
            throw new Error("Judge not found");
        }

        if (addOrRemove === `add`) {
            targetJudge.roles = Array.from(new Set([...targetJudge.roles, role]));
        } else if (addOrRemove === `remove`) {
            targetJudge.roles = targetJudge.roles.filter((r) => r !== role);
        }

        await targetJudge.save();
        return targetJudge.toJSON();
    }
);

export const setUserCategories = command(
    z.object({
        judgeId: z.number(),
        categories: z.array(z.string()),
    }),
    async ({ judgeId, categories }) => {
        const { judge } = await getJudgeFromEvent();
        if (!judge.roles.includes("admin")) {
            throw new Error("Unauthorized");
        }

        const targetJudge = await Judge.findByPk(judgeId);
        if (!targetJudge) {
            throw new Error("Judge not found");
        }

        targetJudge.permittedCategories = categories;
        await targetJudge.save();
        return targetJudge.toJSON();
    }
);

export const setUserBSId = command(
    z.object({
        judgeId: z.number(),
        bsId: z.array(z.string()),
    }),
    async ({ judgeId, bsId }) => {
        const { judge } = await getJudgeFromEvent();
        if (!judge.roles.includes("admin")) {
            return { error: "Unauthorized" };
        }

        const targetJudge = await Judge.findByPk(judgeId);
        if (!targetJudge) {
            return { error: "Judge not found" };
        }

        targetJudge.beatSaverIds = bsId;
        await targetJudge.save();
        return targetJudge.toJSON();
    }
);
// #endregion User Management

// #region Vote Management
export const resetVotes = command(
    z.object({
        category: z.string(),
        judgeId: z.number().optional(),
    }),
    async ({ category, judgeId }) => {
        const { judge } = await getJudgeFromEvent();
        if (!judge.roles.includes("admin")) {
            throw new Error("Unauthorized");
        }

        const submissionIds = await SortedSubmission.findAll({
            where: { category },
            attributes: ["id"],
        }).then((submissions) => submissions.map((submission) => submission.id));

        let whereOptions: WhereOptions<InferAttributes<JudgeVote>> = {
            submissionId: submissionIds,
        };
        if (judgeId !== undefined) {
            whereOptions.judgeId = judgeId;
        }

        let updated = await JudgeVote.update({ score: `-1` }, { where: whereOptions });

        return { success: true, count: updated[0] };
    }
);
// #endregion Vote Management

export const moveSubmission = command(
    z.object({
        submissionId: z.number(),
        newCategory: z.enum(SortedSubmissionsCategory),
    }),
    async ({ submissionId, newCategory }) => {
        const { judge } = await getJudgeFromEvent();
        if (!judge.roles.includes("admin")) {
            throw new Error("Unauthorized");
        }

        const submission = await SortedSubmission.findByPk(submissionId);
        if (!submission) {
            throw new Error("Submission not found");
        }

        submission.category = newCategory;
        await submission.save();
        let updated = await JudgeVote.destroy({ where: { submissionId } });
        return { submission: submission.toJSON(), deletedVotesCount: updated };
    }
);

export const deleteSortedSubmission = command(
    z.object({
        submissionId: z.number(),
    }),
    async ({ submissionId }) => {
        const { judge } = await getJudgeFromEvent();
        if (!judge.roles.includes("admin")) {
            return { error: "Unauthorized" };
        }

        const submission = await SortedSubmission.findByPk(submissionId);
        if (!submission) {
            return { error: "Submission not found" };
        }

        await JudgeVote.destroy({ where: { submissionId } });
        await submission.destroy();
        return { success: true };
    }
);

export const updateNullValues = command(async () => {
    const { judge } = await getJudgeFromEvent();
    if (!judge.roles.includes("admin")) {
        throw new Error("Unauthorized");
    }

    const hasNullValues = await SortedSubmission.findAll({
        where: {
            hash: null,
        },
    }).then((s) => s.filter((submission) => !isNameRequiredSortedSubmission(submission.category)));

    const mapIds = hasNullValues.map((submission) => submission.bsrId).filter((id) => id !== null);
    const mapData = await getBeatSaverMaps(mapIds);

    let updatedCount = 0;
    for (const submission of hasNullValues) {
        const map = mapData.find((m) => m.id === submission.bsrId);
        if (map) {
            let newHash = map.versions[0].hash;
            let involvedMappers: string[] = [map.uploader.id.toString()];
            if (map.collaborators) {
                involvedMappers.push(...map.collaborators.map((c) => c.id.toString()));
            }
            await submission.update({
                hash: newHash,
                involvedMappers: involvedMappers,
            });
            updatedCount++;
        }
    }

    return { success: true, updatedCount };
});

export const runInvolvedCheck = command(async () => {
    const { judge } = await getJudgeFromEvent();
    if (!judge.roles.includes("admin")) {
        throw new Error("Unauthorized");
    }

    const submissions = await SortedSubmission.findAll();
    const judges = await Judge.findAll();
    const judgeVotes = await JudgeVote.findAll();
    let updatedCount = 0;
    for (const submission of submissions) {
        if (!isNameRequiredSortedSubmission(submission.category)) {
            for (const judge of judges) {
                if (judgeVotes.some((v) => v.submissionId === submission.id && v.judgeId === judge.id)) {
                    continue;
                }

                let shouldVote = false;
                for (const involvedMappers of submission.involvedMappers) {
                    if (judge.beatSaverIds.includes(involvedMappers)) {
                        shouldVote = true;
                        break;
                    }
                }
                if (shouldVote) {
                    await JudgeVote.create({ submissionId: submission.id, judgeId: judge.id, score: `0.5` });
                    updatedCount++;
                }
            }
        }
    }

    return { success: true, updatedCount };
});

export const checkDuplicateVotes = command(
    z.object({
        shouldRemove: z.boolean(),
    }),
    async ({ shouldRemove }) => {
        const { judge } = await getJudgeFromEvent();
        if (!judge.roles.includes("admin")) {
            throw new Error("Unauthorized");
        }

        const votes = await JudgeVote.findAll();
        let duplicates: JudgeVote[] = [];
        let toRemove: JudgeVote[] = [];
        let count = 0;
        for (let vote of votes) {
            let duplicate = votes.find((v) => v.id !== vote.id && v.submissionId == vote.submissionId && v.judgeId == vote.judgeId);
            if (duplicate) {
                duplicates.push(vote);
                count++;
                if (vote.updatedAt < duplicate.updatedAt) {
                    toRemove.push(vote);
                } else {
                    toRemove.push(duplicate);
                }
            }
            toRemove = Array.from(new Set(toRemove));
            toRemove.forEach(async (v) => {
                if (shouldRemove) {
                    await v.destroy().catch((err) => {
                        Logger.error(`Error removing duplicate vote ${v.id}: ${err}`, `Admin`);
                    });
                }
            });
        }

        Logger.log(`User ${judge.id} found ${count} duplicate votes${shouldRemove ? " and removed duplicates" : ""}`, `Admin`);
        return { success: true, duplicateCount: count };
    }
);

export const getFinalVotes = command(
    z.object({
        category: z.enum(SortedSubmissionsCategory),
    }),
    async ({ category }) => {
        const { judge } = await getJudgeFromEvent();
        if (!judge.roles.includes("admin")) {
            throw new Error("Unauthorized");
        }

        Logger.log(`User ${judge.id} getting final votes for category ${category}`);

        // cant use contains cuz sqlite
        const judges = await Judge.findAll().then((judges) => judges.filter((j) => j.permittedCategories.includes(category)));
        const judgeCount = judges.length;

        const submissions = await SortedSubmission.findAll({
            where: {
                category,
            },
        });
        const judgeVotes = await JudgeVote.findAll({
            where: {
                judgeId: judges.map((j) => j.id),
                submissionId: submissions.map((s) => s.id),
            },
        });

        const results = [];

        for (const submission of submissions) {
            const votes = judgeVotes.filter((v) => v.submissionId === submission.id);
            const votesWithoutInvolved = votes.filter((v) => v.score !== `0.5`);

            const judgesCountMinusInvolved = judgeCount - (votes.length - votesWithoutInvolved.length);

            const totalScore = (votes.filter((v) => Number(v.score) === 1).length + votes.filter((v) => Number(v.score) === 0.5).length * 0.5) / judgeCount;
            const adjustedScore = votesWithoutInvolved.filter((v) => Number(v.score) === 1).length / judgesCountMinusInvolved;
            results.push({
                submission: submission,
                voteCount: votes.length,
                voteCountWithoutInvolved: votesWithoutInvolved.length,
                totalYes: votes.filter((v) => Number(v.score) === 1).length,
                totalScore: isNaN(totalScore) ? 0 : Math.round(totalScore * 100),
                adjustedScore: isNaN(adjustedScore) ? 0 : Math.round(adjustedScore * 100),
            });
        }

        results.sort((a, b) => b.adjustedScore - a.adjustedScore);
        let string = "| ID | Submission | Votes | Votes w/o Involved | Total Score | Adjusted Score |\n| --- | --- | --- | ---: | ---: | ---: |\n";
        let bsrCache = new Map<number, string>();
        switch (category) {
            case SortedSubmissionsCategory.LighterOfTheYear:
            case SortedSubmissionsCategory.MapperOfTheYear:
            case SortedSubmissionsCategory.RookieLighterOfTheYear:
            case SortedSubmissionsCategory.RookieMapperOfTheYear:
                let userIds = results.map((result) => result.submission.name!);
                let users = await getBeatSaverUsers(userIds);
                for (const result of results) {
                    let user = users.find((u) => u.id.toString() === result.submission.name);
                    if (user) {
                        bsrCache.set(result.submission.id, `[${user.id}] ${user.name.replaceAll("|", " ")}`);
                    }
                }
                break;
            case SortedSubmissionsCategory.PackOfTheYear:
                break;
            case SortedSubmissionsCategory.OST:
                for (const result of results) {
                    bsrCache.set(result.submission.id, `[${result.submission.name?.replaceAll(" |", "]")!}`);
                }
                break;
            default:
                let bsrKeys = results.map((result) => result.submission.bsrId!);
                let maps = await getBeatSaverMaps(bsrKeys);
                for (const result of results) {
                    let map = maps.find((m) => m.id === result.submission.bsrId);
                    if (map) {
                        bsrCache.set(result.submission.id, `[${map.id}] [${result.submission.difficulty}] [Mapped by: ${map.metadata.levelAuthorName}] ${map.name}`.replaceAll("|", " "));
                    }
                }
        }
        for (const result of results) {
            let submissionName = bsrCache.get(result.submission.id) ?? `Sorted Submission ${result.submission.id}`;
            string += `| ${result.submission.id} | ${submissionName} | ${result.totalYes}/${result.voteCount} | ${result.totalYes}/${result.voteCountWithoutInvolved} | ${result.totalScore} | ${result.adjustedScore} |\n`;
        }

        return string;
    }
);

//#region Public Voting Management
// get the config using the public route
export const setCategoryConfig = command(
    z.object({
        category: z.enum(SortedSubmissionsCategory),
        categoryConfig: iPublicVotingFinalistsConfigSchema.omit({ finalists: true }),
    }),
    async ({ category, categoryConfig }) => {
        const { judge } = await getJudgeFromEvent();
        if (!judge.roles.includes("admin")) {
            throw new Error("Unauthorized");
        }

        const config = PublicVotingConfig.getInstance();
        let currentCategoryConfig = config.getCategory(category);
        config.setCategory(category, {
            ...categoryConfig,
            finalists: currentCategoryConfig?.finalists ?? [],
        });

        config.saveConfig();
    }
);

export const addPVFinalist = command(
    z.object({
        category: z.enum(SortedSubmissionsCategory),
        finalist: iPublicVotingFinalistConfigSchema,
    }),
    async ({ category, finalist }) => {
        const { judge } = await getJudgeFromEvent();
        if (!judge.roles.includes("admin")) {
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
                verifiedVotingConfig: {
                    isCommunityOnly: false,
                    isRankedVoting: true,
                },
                finalists: [finalist],
            };
        }

        config.setCategory(category, categoryConfig);
        config.saveConfig();
    }
);

export const removePVFinalist = command(
    z.object({
        category: z.enum(SortedSubmissionsCategory),
        ssID: z.number(),
    }),
    async ({ category, ssID }) => {
        const { judge } = await getJudgeFromEvent();
        if (!judge.roles.includes("admin")) {
            throw new Error("Unauthorized");
        }

        const config = PublicVotingConfig.getInstance();
        let categoryConfig = config.getCategory(category);
        if (categoryConfig) {
            categoryConfig.finalists = categoryConfig.finalists.filter((f) => f.ssID !== ssID);
            config.setCategory(category, categoryConfig);
            config.saveConfig();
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
        if (!judge.roles.includes("admin")) {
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
            }
        }
    }
);
