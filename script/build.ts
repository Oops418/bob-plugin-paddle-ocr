#!/usr/bin/env -S deno run -A

import { emptyDir } from "@std/fs";
import { join } from "@std/path";
import AdmZip from "adm-zip";
import * as esbuild from "esbuild";

const ROOT_DIR = Deno.cwd();
const DIST_DIR = join(ROOT_DIR, "dist");
const SRC_DIR = join(ROOT_DIR, "src");

type PluginInfo = {
  identifier?: string;
  version?: string;
  summary?: string;
  homepage?: string;
  minBobVersion?: string;
};

type AppcastVersion = {
  version: string;
  desc: string;
  sha256: string;
  url: string;
  minBobVersion?: string;
  timestamp: number;
};

type Appcast = {
  identifier: string;
  versions: AppcastVersion[];
};

async function sha256File(path: string): Promise<string> {
  const bytes = await Deno.readFile(path);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function getReleaseUrl(
  pluginInfo: PluginInfo,
  version: string,
  packageName: string,
): string {
  const homepage = pluginInfo.homepage;
  if (!homepage) {
    throw new Error(
      "The 'homepage' field is required to generate appcast.json.",
    );
  }

  const githubMatch = homepage.match(
    /^https:\/\/github\.com\/([^/]+\/[^/]+)\/?$/,
  );
  if (githubMatch) {
    return `https://github.com/${
      githubMatch[1]
    }/releases/download/v${version}/${packageName}`;
  }

  throw new Error(
    "Unable to infer release download URL from info.json homepage.",
  );
}

async function writeAppcast(
  pluginInfo: PluginInfo,
  packagePath: string,
  packageName: string,
): Promise<void> {
  if (!pluginInfo.identifier) {
    throw new Error("The 'identifier' field was not found in info.json!");
  }
  if (!pluginInfo.version) {
    throw new Error("The 'version' field was not found in info.json!");
  }

  const appcastPath = join(ROOT_DIR, "appcast.json");
  const versionEntry: AppcastVersion = {
    version: pluginInfo.version,
    desc: `Release v${pluginInfo.version}`,
    sha256: await sha256File(packagePath),
    url: getReleaseUrl(pluginInfo, pluginInfo.version, packageName),
    timestamp: Date.now(),
  };

  if (pluginInfo.minBobVersion) {
    versionEntry.minBobVersion = pluginInfo.minBobVersion;
  }

  let existingVersions: AppcastVersion[] = [];
  try {
    const existingAppcast = JSON.parse(
      await Deno.readTextFile(appcastPath),
    ) as Appcast;
    if (
      existingAppcast.identifier &&
      existingAppcast.identifier !== pluginInfo.identifier
    ) {
      throw new Error(
        "Existing appcast.json identifier does not match info.json.",
      );
    }
    if (Array.isArray(existingAppcast.versions)) {
      existingVersions = existingAppcast.versions.filter((entry) =>
        entry.version !== pluginInfo.version
      );
    }
  } catch (error) {
    if (!(error instanceof Deno.errors.NotFound)) throw error;
  }

  const appcast: Appcast = {
    identifier: pluginInfo.identifier,
    versions: [versionEntry, ...existingVersions],
  };

  await Deno.writeTextFile(
    appcastPath,
    `${JSON.stringify(appcast, null, 2)}\n`,
  );
  console.log(`Generated appcast.json -> ${appcastPath}`);
}

async function main() {
  const release = Deno.args.includes("--release");

  console.log("Starting to build Bob plugin...\n");

  try {
    const infoPath = join(ROOT_DIR, "info.json");
    const infoContent = await Deno.readTextFile(infoPath);
    const pluginInfo = JSON.parse(infoContent) as PluginInfo;
    const version = pluginInfo.version;

    if (!version) {
      throw new Error("The 'version' field was not found in info.json!");
    }
    console.log(`Current version: v${version}`);
    if (release) {
      console.log(`Release mode enabled: appcast.json will be generated.`);
    }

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
    const staticFiles = [
      { src: "info.json", dest: "info.json", required: true },
      {
        src: join("src", "assets", "icon.png"),
        dest: "icon.png",
        required: true,
      },
    ];
    for (const file of staticFiles) {
      const srcPath = join(ROOT_DIR, file.src);
      const destPath = join(DIST_DIR, file.dest);
      try {
        await Deno.copyFile(srcPath, destPath);
        console.log(`   + Successfully copied: ${file.src} -> ${file.dest}`);
      } catch (_e) {
        if (file.required) {
          throw new Error(
            `Fatal error: Required '${file.src}' file is missing!`,
          );
        }
        console.warn(
          `   ! Note: Optional file '${file.src}' not found, skipped.`,
        );
      }
    }

    const packageName = `bob-plugin-paddle-ocr@${version}.bobplugin`;
    const packagePath = join(ROOT_DIR, packageName);

    console.log(`\nPackaging artifact: ${packageName}...`);
    const zip = new AdmZip();

    zip.addLocalFolder(DIST_DIR);
    zip.writeZip(packagePath);

    console.log(`Build complete! Plugin generated at: ${packagePath}`);

    if (release) {
      await writeAppcast(pluginInfo, packagePath, packageName);
    }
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
