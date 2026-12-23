import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RUNTIME_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const HANDOFF_CONTRACT_FILES = Object.freeze({
  vf_page_contract: "vf-page-contract-v2.schema.json",
  deck_composition: "deck-composition-v1.schema.json",
  mbb_deck_handoff: "mbb-deck-handoff-v1.schema.json",
  page_content_gate_receipt: "page-content-gate-receipt-v1.schema.json",
});

export async function getHandoffContractFingerprints() {
  const entries = await Promise.all(Object.entries(HANDOFF_CONTRACT_FILES).map(async ([key, file]) => {
    const bytes = await fs.readFile(path.join(RUNTIME_ROOT, "contracts", file));
    return [key, crypto.createHash("sha256").update(bytes).digest("hex")];
  }));
  const gatePolicy = await fs.readFile(path.join(RUNTIME_ROOT, "registry", "page-content-gate-policy-v1.json"));
  return { ...Object.fromEntries(entries), page_content_gate_policy: crypto.createHash("sha256").update(gatePolicy).digest("hex") };
}
