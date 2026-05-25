#!/usr/bin/env -S deno run -A

import { emptyDir } from "@std/fs";
import { join } from "@std/path";
import AdmZip from "adm-zip";
import * as esbuild from "esbuild";

const ROOT_DIR = Deno.cwd();
const DIST_DIR = join(ROOT_DIR, "dist");
const SRC_DIR = join(ROOT_DIR, "src");

async function main() {
    console.log("Starting to build Bob plugin...\n");

    try {
        const infoPath = join(ROOT_DIR, "info.json");
        const infoContent = await Deno.readTextFile(infoPath);
        const pluginInfo = JSON.parse(infoContent);
        const version = pluginInfo.version;

        if (!version) throw new Error("The 'version' field was not found in info.json!");
        console.log(`Current version: v${version}`);

        console.log(`Cleaning and preparing staging directory: ${DIST_DIR}`);
        await emptyDir(DIST_DIR);

        console.log(`Compiling TypeScript code...`);
        await esbuild.build({
            entryPoints: [join(SRC_DIR, "entry.ts")],
            bundle: true,
            platform: "node",
            format: "cjs",
            outfile: join(DIST_DIR, "main.js"),
            minify: true,
            treeShaking: true,
        });
        console.log(`Code compilation successful -> dist/main.js`);

        console.log(`Copying static resources...`);
        const staticFiles = ["info.json"];
        for (const file of staticFiles) {
            const srcPath = join(ROOT_DIR, file);
            const destPath = join(DIST_DIR, file);
            try {
                await Deno.copyFile(srcPath, destPath);
                console.log(`   + Successfully copied: ${file}`);
            } catch (_e) {
                if (file === "info.json") {
                    throw new Error("Fatal error: Required 'info.json' file is missing!");
                }
                console.warn(`   ! Note: Optional file '${file}' not found, skipped.`);
            }
        }

        const packageName = `paddle-ocr-v${version}.bobplugin`;
        const packagePath = join(ROOT_DIR, packageName);

        console.log(`\nPackaging artifact: ${packageName}...`);
        const zip = new AdmZip();

        zip.addLocalFolder(DIST_DIR);
        zip.writeZip(packagePath);

        console.log(`Build complete! Plugin generated at: ${packagePath}`);

    } catch (error) {
        if (error instanceof Error) {
            console.error(`\nBuild failed:`, error.message);
        }
        Deno.exit(1);
    } finally {
        await esbuild.stop();
    }
}

if (import.meta.main) {
    await main();
}
