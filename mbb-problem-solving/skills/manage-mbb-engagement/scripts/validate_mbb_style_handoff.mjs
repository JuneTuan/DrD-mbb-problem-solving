#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { loadAndValidateMbbDeckHandoff } from "../../../runtime/lib/handoff-validator.mjs";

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
if (!args.handoff) throw new Error("--handoff <mbb-deck-handoff.json> is required");
const { audit } = await loadAndValidateMbbDeckHandoff(args.handoff);
if (args.out) {
  const outPath = path.resolve(args.out);
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, JSON.stringify(audit, null, 2));
}
console.log(JSON.stringify(audit, null, 2));
