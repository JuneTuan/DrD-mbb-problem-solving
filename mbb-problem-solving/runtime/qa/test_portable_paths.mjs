#!/usr/bin/env node
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const pluginRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const textExtensions = new Set([".json", ".md", ".mjs", ".js", ".py", ".yaml", ".yml"]);
const forbidden = [
  { label: "machine-specific macOS user path", pattern: new RegExp("/" + "Users/", "u") },
  { label: "ephemeral private temporary path", pattern: new RegExp("/private/" + "tmp/", "u") },
  { label: "ephemeral macOS application path", pattern: new RegExp("/var/" + "folders/", "u") },
  { label: "machine-specific Windows user path", pattern: /[A-Za-z]:\\\\Users\\\\/u },
];

async function walk(directory) {
  const files = [];
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walk(target));
    else if (entry.isFile() && textExtensions.has(path.extname(entry.name))) files.push(target);
  }
  return files;
}

const violations = [];
for (const file of await walk(pluginRoot)) {
  const content = await fs.readFile(file, "utf8");
  for (const rule of forbidden) {
    if (rule.pattern.test(content)) violations.push(`${path.relative(pluginRoot, file)}: ${rule.label}`);
  }
}

assert.deepEqual(violations, [], `packaged plugin contains non-portable paths:\n${violations.join("\n")}`);
console.log("Portable-path test passed: packaged text assets contain no machine-specific or ephemeral absolute paths.");
