#!/usr/bin/env -S deno run -A

import { join } from "@std/path";

const ROOT_DIR = Deno.cwd();
const DIST_DIR = join(ROOT_DIR, "dist");

async function main() {
    console.log("Starting clean task...\n");
    let cleanedItems = 0;

    try {
        try {
            await Deno.remove(DIST_DIR, { recursive: true });
            console.log(`Removed directory: ./dist`);
            cleanedItems++;
        } catch (error) {
            if (!(error instanceof Deno.errors.NotFound)) throw error;
            console.log(`Directory ./dist does not exist, skipping.`);
        }

        for await (const entry of Deno.readDir(ROOT_DIR)) {
            if (entry.isFile && entry.name.endsWith(".bobplugin")) {
                await Deno.remove(join(ROOT_DIR, entry.name));
                console.log(`Removed plugin file: ${entry.name}`);
                cleanedItems++;
            }
        }

        if (cleanedItems === 0) {
            console.log(`\nWorkspace is already clean!`);
        } else {
            console.log(`\nClean task finished successfully!`);
        }

    } catch (error) {
        if (error instanceof Error) {
            console.error(`\nClean failed:`, error.message);
        }
        Deno.exit(1);
    }
}

if (import.meta.main) {
    await main();
}
