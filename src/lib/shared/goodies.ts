import { z } from "zod";

export const submissionEndDate = new Date(`16 Dec 2026 00:00:00 UTC`);
export const votingEndDate = new Date(`31 Dec 2026 00:00:00 UTC`);

export type Difficulty = `Easy` | `Normal` | `Hard` | `Expert` | `ExpertPlus` | `All`;
export enum DifficultyEnum {
    Easy = `Easy`,
    Normal = `Normal`,
    Hard = `Hard`,
    Expert = `Expert`,
    ExpertPlus = `ExpertPlus`,
    All = `All`,
}
export type Characteristic = `Standard` | `OneSaber` | `NoArrows` | `90Degree` | `360Degree` | `Lightshow` | `Lawless` | `Other` | `All`;
export type FilterStatus = `Accepted` | `Rejected` | `Duplicate` | `RejectedDuplicate` | `Ignored`;

export enum CharacteristicEnum {
    Standard = `Standard`,
    OneSaber = `OneSaber`,
    NoArrows = `NoArrows`,
    NinetyDegree = `90Degree`,
    ThreeSixtyDegree = `360Degree`,
    Lightshow = `Lightshow`,
    Lawless = `Lawless`,
    Other = `Other`,
    All = `All`,
}

export enum SubmissionCategory {
    OST = `Gen-OST`,
    NonStandardMap = `Gen-NonStandard`, //360,90,one saber, na
    FullSpreadMap = `Gen-FullSpread`,

    Lightshow = `Mods-Lightshow`,
    VivifyLightshow = `Mods-VivifyLightshow`,
    GameplayModchart = `Mods-GameplayModchart`,

    RankedMap = `Ranked-RankedMap`,

    BalancedMap = `Style-Balanced`,
    TechMap = `Style-Tech`,
    ExtremeMap = `Style-Extreme`,
    SpeedMap = `Style-Speed`,
    DanceMap = `Style-Dance`,
    FitnessMap = `Style-Fitness`,
    ChallengeMap = `Style-Challenge`,
    AccMap = `Style-Acc`,
    PoodleMap = `Style-Poodle`,
    WildcardMap = `Style-Wildcard`,

    PackOfTheYear = `OTY-Pack`,
    MapOfTheYear = `OTY-Map`,
    ModdedMapOfTheYear = `OTY-ModdedMap`,
    MapperOfTheYear = `OTY-Mapper`,
    LighterOfTheYear = `OTY-Lighter`,
    RookieLighterOfTheYear = `OTY-RookieLighter`,
    RookieMapperOfTheYear = `OTY-RookieMapper`,
}

export type NominationCount = {
    Total: number;
    MapOfTheYear: number;
    MapperOfTheYear: number;
    ModdedMapOfTheYear: number;
    LighterOfTheYear: number;
    RookieMapperOfTheYear: number;
    RookieLighterOfTheYear: number;
    PackOfTheYear: number;
    OSTMap: number;
    NonStandardMap: number;
    FullSpreadMap: number;
    Lightshow: number;
    GameplayModchart: number;
    //ArtMap: number;
    RankedMap: number;
    BalancedMap: number;
    TechMap: number;
    SpeedMap: number;
    DanceMap: number;
    FitnessMap: number;
    ChallengeMap: number;
    AccMap: number;
    PoodleMap: number;
    WildcardMap: number;
};

export enum NominationStatusResponse {
    Accepted,
    AlreadyVoted,
    InvalidCategory,
    Invalid,
}
// #endregion

export enum SortedSubmissionsCategory {
    OST = `Gen-OST`,
    NonStandardMap = `Gen-NonStandard`, //360,90,one saber, na
    FullSpreadMap = `Gen-FullSpread`,

    LightshowVanilla = `Lightshow-Vanilla`,
    //LightshowVanillaPlus = `Lightshow-VanillaPlus`,
    LightshowChroma = `Lightshow-Chroma`,
    LightshowChromaPlus = `Lightshow-ChromaPlus`,
    LightshowVivify = `Lightshow-Vivify`,

    Modchart = `Mods-GameplayModchart`,
    //ArtMap = `Mods-ArtMap`,

    RankedMapBLLessThan8 = `Ranked-BLLessThan8`,
    RankedMapBL8To12 = `Ranked-BL8To12`,
    RankedMapBL12Plus = `Ranked-BL12Plus`,
    RankedMapSSLessThan8 = `Ranked-SSLessThan8`,
    RankedMapSS8To12 = `Ranked-SS8To12`,
    RankedMapSS12Plus = `Ranked-SS12Plus`,

    BalancedMap = `Style-Balanced`,
    TechMap = `Style-Tech`,
    ExtremeMap = `Style-Extreme`,
    SpeedMap = `Style-Speed`,
    DanceMap = `Style-Dance`,
    FitnessMap = `Style-Fitness`,
    ChallengeMap = `Style-Challenge`,
    AccMap = `Style-Acc`,
    PoodleMap = `Style-Poodle`,
    WildcardMap = `Style-Wildcard`,

    PackOfTheYear = `OTY-Pack`,
    MapOfTheYear = `OTY-Map`,
    ModdedMapOfTheYear = `OTY-ModdedMap`,
    MapperOfTheYear = `OTY-Mapper`,
    LighterOfTheYear = `OTY-Lighter`,
    RookieLighterOfTheYear = `OTY-RookieLighter`,
    RookieMapperOfTheYear = `OTY-RookieMapper`,
}

export enum RequestSubmissionStatus {
    Invalid,
    InvalidCategory,
    RateLimited,
    OldKey,
    AlreadyVoted,
    Success,
}

// yoink thankies bstoday
export function validateEnumValue<T extends object>(value: any, enumType: T): value is T[keyof T] {
    if (Object.values(enumType).includes(value)) {
        return true;
    }
    return false;
}

export function isNameRequired(category: string): boolean {
    return (
        category == SubmissionCategory.PackOfTheYear ||
        category == SubmissionCategory.MapperOfTheYear ||
        category == SubmissionCategory.LighterOfTheYear ||
        category == SubmissionCategory.RookieMapperOfTheYear ||
        category == SubmissionCategory.RookieLighterOfTheYear ||
        category == SubmissionCategory.OST
    );
}

export function isDiffCharRequired(category: string): boolean {
    return (
        category != SubmissionCategory.PackOfTheYear &&
        category != SubmissionCategory.MapperOfTheYear &&
        category != SubmissionCategory.LighterOfTheYear &&
        category != SubmissionCategory.RookieMapperOfTheYear &&
        category != SubmissionCategory.RookieLighterOfTheYear &&
        category != SubmissionCategory.FullSpreadMap &&
        category != SubmissionCategory.MapOfTheYear &&
        category != SubmissionCategory.ModdedMapOfTheYear
    );
}

export function isNameRequiredSortedSubmission(category: string): boolean {
    return (
        category == SortedSubmissionsCategory.PackOfTheYear ||
        category == SortedSubmissionsCategory.MapperOfTheYear ||
        category == SortedSubmissionsCategory.LighterOfTheYear ||
        category == SortedSubmissionsCategory.RookieMapperOfTheYear ||
        category == SortedSubmissionsCategory.RookieLighterOfTheYear ||
        category == SortedSubmissionsCategory.OST
    );
}

export function isDiffCharRequiredSortedSubmission(category: string): boolean {
    return (
        category != SortedSubmissionsCategory.PackOfTheYear &&
        category != SortedSubmissionsCategory.MapperOfTheYear &&
        category != SortedSubmissionsCategory.LighterOfTheYear &&
        category != SortedSubmissionsCategory.RookieMapperOfTheYear &&
        category != SortedSubmissionsCategory.RookieLighterOfTheYear &&
        category != SortedSubmissionsCategory.FullSpreadMap &&
        category != SortedSubmissionsCategory.OST &&
        category != SortedSubmissionsCategory.MapOfTheYear &&
        category != SortedSubmissionsCategory.ModdedMapOfTheYear
    );
}

// #region voting
export enum CardType {
    User = `user`,
    Playlist = `playlist`,
    Map = `map`,
    OST = `ost`
}
export enum MadeByString {
    Mapped = `mappedby`,
    Organized = `organizedby`,
    Lit = "litby",
    Made = "madeby"
}

export const iPublicVotingConfigSchema = z.object({
    votingEnabled: z.boolean(),
    votingStartDate: z.date(),
    votingEndDate: z.date(),
});

export const iPublicVotingFinalistConfigSchema = z.object({
    ssID: z.number(),
    bsr: z
        .string()
        .min(5)
        .max(5)
        .regex(/^[1234567890abcdef]+$/).optional(),
    name: z.string(),
    artist: z.string().optional(),
    mapper: z.string(),
    characteristic: z.enum(CharacteristicEnum).optional(),
    difficulty: z.enum(DifficultyEnum).optional(),
    preview: z.string().min(5).max(5).or(z.url()).optional()
});

export const iPublicVotingFinalistsConfigSchema = z.object({
    categoryCode: z.enum(Object.values(SortedSubmissionsCategory)),
    orderNumber: z.number(),
    verifiedVotingConfig: z.object({
        isCommunityOnly: z.boolean(),
        isRankedVoting: z.boolean(),
    }),
    madeByString: z.enum(MadeByString).optional(),
    cardType: z.enum(CardType),
    finalists: z.array(iPublicVotingFinalistConfigSchema),
});
export type IPublicVotingConfig = z.infer<typeof iPublicVotingConfigSchema>;
export type IPublicVotingFinalistConfig = z.infer<typeof iPublicVotingFinalistConfigSchema>;
export type IPublicVotingFinalistsConfig = z.infer<typeof iPublicVotingFinalistsConfigSchema>;

// #endregion voting
