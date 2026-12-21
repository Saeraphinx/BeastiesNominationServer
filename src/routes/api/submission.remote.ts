import { form, getRequestEvent, query } from "$app/server";
import { z } from "zod";
import { SubmissionCategory, CharacteristicEnum, DifficultyEnum, RequestSubmissionStatus } from "#lib/shared/goodies.ts";
import { SessionHelper } from "#lib/server/auth.ts";
import { SESSION_COOKIE_NAME } from "$app/env/private";
import { Submission } from "#lib/server/database.ts";

export const submitMap = form(
    z.object({
        category: z.enum(SubmissionCategory),
        name: z.string().min(1).max(100).optional(),
        bsrId: z.string().optional().optional(),
        characteristic: z.enum(CharacteristicEnum).optional(),
        difficulty: z.enum(DifficultyEnum).optional(),
    }),
    async (data, issue) => {
        const event = getRequestEvent();
        const user = event.locals.user;

        if (!user) {
            return { success: false, message: ErrorStringKeys.NotLoggedIn };
        }

        switch (Submission.validateSubmission(data)) {
            case RequestSubmissionStatus.Invalid:
                return { success: false, message: ErrorStringKeys.InvalidSubmission };
            case RequestSubmissionStatus.InvalidCategory:
                return { success: false, message: ErrorStringKeys.InvalidCategory };
            case RequestSubmissionStatus.RateLimited:
                return { success: false, message: ErrorStringKeys.RateLimited };
            case RequestSubmissionStatus.OldKey:
                return { success: false, message: ErrorStringKeys.OldKey };
        }

        const submissionResult = await Submission.sendSubmission(user.id, user.service, data);
        switch (submissionResult) {
            case RequestSubmissionStatus.Invalid:
                return { success: false, message: ErrorStringKeys.InvalidSubmission };
            case RequestSubmissionStatus.InvalidCategory:
                return { success: false, message: ErrorStringKeys.InvalidCategory };
            case RequestSubmissionStatus.AlreadyVoted:
                return { success: false, message: ErrorStringKeys.AlreadyVoted };
            case RequestSubmissionStatus.RateLimited:
                return { success: false, message: ErrorStringKeys.RateLimited };
            case RequestSubmissionStatus.OldKey:
                return { success: false, message: ErrorStringKeys.OldKey };
            case RequestSubmissionStatus.Success:
                return { success: true, message: ErrorStringKeys.Success };
            default:
                return { success: false, message: ErrorStringKeys.InvalidRequest };
        }
    }
);

enum ErrorStringKeys {
    NotLoggedIn = "homepage.form.response.notLoggedIn",
    InvalidRequest = "homepage.form.response.invalidRequest",
    InvalidCategory = "homepage.form.response.invalidCategory",
    RateLimited = "homepage.form.response.rateLimited",
    OldKey = "homepage.form.response.oldKey",
    InvalidSubmission = "homepage.form.response.invalidSubmission",
    AlreadyVoted = "homepage.form.response.alreadyVoted",
    Success = "homepage.form.response.success",
}

export const getCounts = query(async () => {
    return await Submission.getNominationCount();
});
