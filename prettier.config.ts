import { type Config } from "prettier";

const config: Config = {
    trailingComma: `es5`,
    useTabs: false,
    tabWidth: 2,
    semi: true,
    printWidth: 256,
    plugins: ["prettier-plugin-svelte", "prettier-plugin-tailwindcss"],
    overrides: [
        {
            files: "*.svelte",
            options: {
                parser: "svelte",
                tabWidth: 2,
                useTabs: false,
            },
        },
        {
            files: "*.css",
            options: {
                parser: "css",
                tabWidth: 2,
                useTabs: false,
            },
        },
        {
            files: "*.ts",
            options: {
                parser: "typescript",
                tabWidth: 4,
                useTabs: false,
            },
        },
    ],
    tailwindStylesheet: "./src/app.css",
};

export default config;
