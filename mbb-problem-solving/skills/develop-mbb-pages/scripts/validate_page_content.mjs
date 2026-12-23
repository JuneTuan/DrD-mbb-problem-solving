#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { runPageContentGate } from "../../../runtime/lib/page-content-gate.mjs";

const PLUGIN_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

async function loadPluginManifest(root) {
  for (const dir of [".qoder-plugin", ".codex-plugin"]) {
    try {
      return JSON.parse(await fs.readFile(path.join(root, dir, "plugin.json"), "utf8"));
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  throw new Error("PLUGIN_MANIFEST_MISSING: no .qoder-plugin/plugin.json or .codex-plugin/plugin.json found");
}

function parseArgs(argv) {
  const args = {};
  for (let index = 0; index < argv.length; index += 1) {
    if (!argv[index].startsWith("--")) continue;
    const key = argv[index].slice(2);
    args[key] = argv[index + 1] && !argv[index + 1].startsWith("--") ? argv[++index] : true;
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));
if (!args.page) throw new Error("--page <vf-page-contract-v2.json> is required");
const pagePath = path.resolve(args.page);
const raw = await fs.readFile(pagePath);
const content = JSON.parse(raw.toString("utf8"));
const pluginManifest = await loadPluginManifest(PLUGIN_ROOT);
const receipt = await runPageContentGate(content, {
  raw,
  mode: args.mode || "review",
  validatorPluginVersion: pluginManifest.version,
});
if (args.out) {
  const outPath = path.resolve(args.out);
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, `${JSON.stringify(receipt, null, 2)}\n`);
}
console.log(JSON.stringify(receipt, null, 2));
if (receipt.decision !== "PASS") process.exitCode = 2;
