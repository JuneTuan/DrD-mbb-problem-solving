import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RUNTIME_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const schemaCache = new Map();

function pointer(pathParts) {
  if (!pathParts.length) return "/";
  return `/${pathParts.map((part) => String(part).replaceAll("~", "~0").replaceAll("/", "~1")).join("/")}`;
}

function actualType(value) {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  if (typeof value === "number" && Number.isInteger(value)) return "integer";
  return typeof value;
}

function matchesType(value, expected) {
  if (expected === "object") return value !== null && typeof value === "object" && !Array.isArray(value);
  if (expected === "array") return Array.isArray(value);
  if (expected === "number") return typeof value === "number" && Number.isFinite(value);
  if (expected === "integer") return typeof value === "number" && Number.isInteger(value);
  if (expected === "null") return value === null;
  return typeof value === expected;
}

function enumIncludes(values, candidate) {
  return values.some((value) => JSON.stringify(value) === JSON.stringify(candidate));
}

function validateNode(value, schema, pathParts, issues, maxIssues) {
  if (!schema || typeof schema !== "object" || issues.length >= maxIssues) return;

  if (schema.type) {
    const allowed = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!allowed.some((type) => matchesType(value, type))) {
      issues.push({ path: pointer(pathParts), keyword: "type", message: `expected ${allowed.join(" or ")}, received ${actualType(value)}` });
      return;
    }
  }

  if (Array.isArray(schema.enum) && !enumIncludes(schema.enum, value)) {
    issues.push({ path: pointer(pathParts), keyword: "enum", message: `must be one of ${schema.enum.map(String).join(", ")}` });
  }

  if (typeof value === "string") {
    if (Number.isInteger(schema.minLength) && value.length < schema.minLength) {
      issues.push({ path: pointer(pathParts), keyword: "minLength", message: `must contain at least ${schema.minLength} character(s)` });
    }
    if (Number.isInteger(schema.maxLength) && value.length > schema.maxLength) {
      issues.push({ path: pointer(pathParts), keyword: "maxLength", message: `must contain at most ${schema.maxLength} character(s)` });
    }
    if (schema.pattern && !(new RegExp(schema.pattern, "u")).test(value)) {
      issues.push({ path: pointer(pathParts), keyword: "pattern", message: `must match ${schema.pattern}` });
    }
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    if (typeof schema.minimum === "number" && value < schema.minimum) {
      issues.push({ path: pointer(pathParts), keyword: "minimum", message: `must be greater than or equal to ${schema.minimum}` });
    }
    if (typeof schema.maximum === "number" && value > schema.maximum) {
      issues.push({ path: pointer(pathParts), keyword: "maximum", message: `must be less than or equal to ${schema.maximum}` });
    }
  }

  if (Array.isArray(value)) {
    if (Number.isInteger(schema.minItems) && value.length < schema.minItems) {
      issues.push({ path: pointer(pathParts), keyword: "minItems", message: `must contain at least ${schema.minItems} item(s)` });
    }
    if (Number.isInteger(schema.maxItems) && value.length > schema.maxItems) {
      issues.push({ path: pointer(pathParts), keyword: "maxItems", message: `must contain at most ${schema.maxItems} item(s)` });
    }
    if (schema.items) {
      value.forEach((item, index) => validateNode(item, schema.items, [...pathParts, index], issues, maxIssues));
    }
  }

  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    const properties = schema.properties && typeof schema.properties === "object" ? schema.properties : {};
    for (const key of schema.required || []) {
      if (!Object.prototype.hasOwnProperty.call(value, key)) {
        issues.push({ path: pointer([...pathParts, key]), keyword: "required", message: "is required" });
      }
    }
    if (Number.isInteger(schema.minProperties) && Object.keys(value).length < schema.minProperties) {
      issues.push({ path: pointer(pathParts), keyword: "minProperties", message: `must contain at least ${schema.minProperties} propert(ies)` });
    }
    for (const [key, child] of Object.entries(value)) {
      if (Object.prototype.hasOwnProperty.call(properties, key)) {
        validateNode(child, properties[key], [...pathParts, key], issues, maxIssues);
      } else if (schema.additionalProperties === false) {
        issues.push({ path: pointer([...pathParts, key]), keyword: "additionalProperties", message: "is not allowed" });
      } else if (schema.additionalProperties && typeof schema.additionalProperties === "object") {
        validateNode(child, schema.additionalProperties, [...pathParts, key], issues, maxIssues);
      }
      if (issues.length >= maxIssues) break;
    }
  }
}

export class ContractValidationError extends Error {
  constructor(contract, issues) {
    const first = issues[0] || { path: "/", message: "contract is invalid" };
    const suffix = issues.length > 1 ? ` (+${issues.length - 1} more)` : "";
    super(`CONTRACT_INVALID ${contract} at ${first.path}: ${first.message}${suffix}`);
    this.name = "ContractValidationError";
    this.code = "CONTRACT_INVALID";
    this.contract = contract;
    this.issues = issues;
  }
}

export function validateSchema(value, schema, { contract = "contract", maxIssues = 20 } = {}) {
  const issues = [];
  validateNode(value, schema, [], issues, maxIssues);
  if (issues.length) throw new ContractValidationError(contract, issues);
  return value;
}

export async function loadContractSchema(contract) {
  if (!/^[a-z0-9.-]+$/u.test(contract)) throw new Error(`invalid contract identifier '${contract}'`);
  if (!schemaCache.has(contract)) {
    const filePath = path.join(RUNTIME_ROOT, "contracts", `${contract}.schema.json`);
    schemaCache.set(contract, JSON.parse(await fs.readFile(filePath, "utf8")));
  }
  return schemaCache.get(contract);
}

export async function validateContract(contract, value, options = {}) {
  return validateSchema(value, await loadContractSchema(contract), { contract, ...options });
}
