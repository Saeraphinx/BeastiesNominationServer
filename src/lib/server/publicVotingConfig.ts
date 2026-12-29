import { SortedSubmissionsCategory, type Characteristic, type Difficulty, type IPublicVotingConfig, type IPublicVotingFinalistsConfig } from "../shared/goodies";
import { FINALIST_CONFIG_DIRECTORY } from "$app/env/private";
import fs from "fs";
import type { BSMap, BSPlaylist, BSUser } from "../shared/beatsaverTypes";
import { SortedSubmission } from "./database";
import { getBeatSaverPlaylists } from "../../routes/api/judging.remote";
import { getMap, getPlaylist, getUser } from "../shared/getMap";
import type { URL } from "url";
import Sharp from "sharp";

export class PublicVotingConfig {
    public config: IPublicVotingConfig;
    public finalistConfig: IPublicVotingFinalistsConfig[];

    private static _instance: PublicVotingConfig;
    private constructor() {
        if (PublicVotingConfig._instance) {
            throw new Error("Use getInstance() to get the singleton instance.");
        }

        if (!fs.existsSync(FINALIST_CONFIG_DIRECTORY)) {
            fs.mkdirSync(FINALIST_CONFIG_DIRECTORY, { recursive: true });
            fs.writeFileSync(
                `${FINALIST_CONFIG_DIRECTORY}/config.json`,
                JSON.stringify(
                    {
                        votingEnabled: false,
                        votingStartDate: new Date(),
                        votingEndDate: new Date(),
                    },
                    null,
                    4
                )
            );
            fs.writeFileSync(`${FINALIST_CONFIG_DIRECTORY}/finalists.json`, JSON.stringify([], null, 4));
            fs.mkdirSync(`${FINALIST_CONFIG_DIRECTORY}/img`, { recursive: true });
        }

        this.config = JSON.parse(fs.readFileSync(`${FINALIST_CONFIG_DIRECTORY}/config.json`, "utf-8"));
        this.config.votingStartDate = new Date(this.config.votingStartDate); // these get stringified when saved to JSON
        this.config.votingEndDate = new Date(this.config.votingEndDate); // these get stringified when saved to JSON
        let _finalistConfig = JSON.parse(fs.readFileSync(`${FINALIST_CONFIG_DIRECTORY}/finalists.json`, "utf-8"));
        let categories = [];
        for (const category of _finalistConfig) {
            if (`verifiedVotingConfig` in category) {
                if (category.verifiedVotingConfig?.isRankedVoting === true) {
                    category.isRankedVoting = true;
                }
            }
            categories.push(category);
        }
        this.finalistConfig = categories;

    }

    public static getInstance(): PublicVotingConfig {
        if (!this._instance) {
            PublicVotingConfig._instance = new PublicVotingConfig();
        }
        return PublicVotingConfig._instance;
    }

    public saveConfig(): void {
        fs.writeFileSync(`${FINALIST_CONFIG_DIRECTORY}/config.json`, JSON.stringify(this.config, null, 4));
        fs.writeFileSync(`${FINALIST_CONFIG_DIRECTORY}/finalists.json`, JSON.stringify(this.finalistConfig || [], null, 4));
        let ssIds = [];
        for (const category of this.finalistConfig) {
            for (const finalist of category.finalists) {
                ssIds.push(finalist.ssID);
            }
        }

        for (const ssId of ssIds) {
            if (!fs.existsSync(`${FINALIST_CONFIG_DIRECTORY}/img/${ssId}.webp`)) {
                console.log(`Missing image for SS ID: ${ssId}`);
                this.downloadImage(ssId);
            }
        }
    }

    public readConfig(): void {
        this.config = JSON.parse(fs.readFileSync(`${FINALIST_CONFIG_DIRECTORY}/config.json`, "utf-8"));
        this.config.votingStartDate = new Date(this.config.votingStartDate); // these get stringified when saved to JSON
        this.config.votingEndDate = new Date(this.config.votingEndDate); // these get stringified when saved to JSON
        this.finalistConfig = JSON.parse(fs.readFileSync(`${FINALIST_CONFIG_DIRECTORY}/finalists.json`, "utf-8"));
    }

    public getCategory(categoryCode: string): IPublicVotingFinalistsConfig | undefined {
        return this.finalistConfig.find((fc) => fc.categoryCode === categoryCode);
    }

    public setCategory(categoryCode: string, data: IPublicVotingFinalistsConfig): void {
        let categoryConfig = this.getCategory(categoryCode);
        let newConfig = this.finalistConfig.filter((fc) => fc.categoryCode !== categoryCode);
        newConfig.push(data);
        this.finalistConfig = newConfig;
    }

    public async downloadImage(ssID: number): Promise<void> {
        if (fs.existsSync(`${FINALIST_CONFIG_DIRECTORY}/img/${ssID}.webp`)) {
            console.log(`Image for SS ID: ${ssID} already exists`);
            return;
        }

        console.log(`Downloading image for SS ID: ${ssID}`);
        let imageUrl: string = "";
        let ssData = await SortedSubmission.findByPk(ssID);
        if (!ssData) {
            console.log(`No submission found for SS ID: ${ssID}`);
            return;
        }

        switch (ssData.category) {
            case SortedSubmissionsCategory.OST:
                return;
            case SortedSubmissionsCategory.PackOfTheYear:
                await getPlaylist(ssData.name!).then((playlist) => {
                    imageUrl = playlist.playlist.playlistImage;
                });
                break;
            case SortedSubmissionsCategory.MapperOfTheYear:
            case SortedSubmissionsCategory.LighterOfTheYear:
            case SortedSubmissionsCategory.RookieMapperOfTheYear:
            case SortedSubmissionsCategory.RookieLighterOfTheYear:
                await getUser(ssData.name!).then((user) => {
                    imageUrl = user.avatar;
                });
                break;
            default:
                await getMap(ssData.bsrId!).then((map) => {
                    imageUrl = map.versions[0].coverURL;
                });
                break;
        }

        if (!imageUrl || imageUrl === "") {
            console.log(`Failed to get image url for SS ID: ${ssID}`);
            return;
        }

        const response = await fetch(imageUrl);
        if (!response.ok) {
            console.log(`Failed to download image for SS ID: ${ssID}`);
            return;
        }
        const buffer = await response.arrayBuffer();
        let sharp = new Sharp(buffer);
        await sharp.webp().toFile(`${FINALIST_CONFIG_DIRECTORY}/img/${ssID}.webp`).then(() => {
            console.log(`Downloaded image for SS ID: ${ssID}`);
        });
    }
}
