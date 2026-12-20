import type { Characteristic, Difficulty, IPublicVotingConfig, IPublicVotingFinalistsConfig } from "../shared/goodies";
import { FINALIST_CONFIG_DIRECTORY } from "$app/env/private";
import fs from "fs";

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
        }

        this.config = JSON.parse(fs.readFileSync(`${FINALIST_CONFIG_DIRECTORY}/config.json`, "utf-8"));
        this.finalistConfig = JSON.parse(fs.readFileSync(`${FINALIST_CONFIG_DIRECTORY}/finalists.json`, "utf-8")) || [];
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
    }

    public readConfig(): void {
        this.config = JSON.parse(fs.readFileSync(`${FINALIST_CONFIG_DIRECTORY}/config.json`, "utf-8"));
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
}
