import type { RequestHandler } from "./$types";
import { z } from "zod";
import fs from "fs";
import { FINALIST_CONFIG_DIRECTORY } from "$app/env/private";

export const GET: RequestHandler = async ({ request, params }) => {
    let isValidImage = z.string().regex(/^[\d]{1,4}\.webp$/).safeParse(params.img);
    if (!isValidImage.success) {
        return new Response("Invalid image", { status: 400 });
    }

    if (!fs.existsSync(`${FINALIST_CONFIG_DIRECTORY}/img/${params.img}`)) {
        return new Response("Image not found", { status: 404 });
    }

    return new Response(fs.readFileSync(`${FINALIST_CONFIG_DIRECTORY}/img/${params.img}`), {
        headers: {
            "Content-Type": "image/webp",
            "Cache-Control": "public, immutable, max-age=31536000"
        }
    });
};
