// Builds the compact naming data used by the API and by the Bicep and Terraform modules.
import convention from "../data/convention.json" with { type: "json" };
import regions from "../data/regions.json" with { type: "json" };
import meta from "../data/meta.json" with { type: "json" };
import { catalog } from "./catalog.mjs";
import { toRegex, learnRule } from "./validate.mjs";

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// One entry per resource type, keyed by CAF abbreviation. Where one abbreviation covers variants with
// different rules (vm Windows/Linux), the plain key gets the strictest rules and each variant gets its own key.
export function resourceTypes() {
  const rows = catalog().filter((t) => !t.descriptive);
  const out = {};
  const entry = (t) => {
    // Microsoft Learn is the authority; the Naming Tool regex and azurecaf fill the gaps.
    const learn = learnRule(t.namespace.replace(/^Microsoft\./i, ""));
    const len = learn?.length?.match(/^(\d+)\s*-\s*(\d+)$/);
    const chars = (learn?.validCharacters ?? "").toLowerCase();
    const re = toRegex(t.nt?.regex);
    const dashes = learn?.validCharacters
      ? /hyphen/.test(chars) && !/(can't|cannot|no) (use |contain )?hyphens/.test(chars)
      : re ? re.test("abcd-efgh1") : (t.tf?.dashes ?? true);
    return {
      abbreviation: t.abbr,
      resource: t.resource,
      namespace: t.namespace,
      ...(t.kind ? { kind: t.kind } : {}),
      maxLength: len ? Number(len[2]) : (t.nt?.max ?? t.tf?.max ?? null),
      minLength: len ? Number(len[1]) : (t.nt?.min ?? null),
      dashes,
      scope: learn?.scope ?? t.nt?.scope ?? t.tf?.scope ?? null,
      regex: t.nt?.regex ?? null,
    };
  };
  const byAbbr = Object.groupBy(rows, (t) => t.abbr);
  for (const [abbr, list] of Object.entries(byAbbr)) {
    const entries = list.map(entry);
    const strictest = [...entries].sort((a, b) => (a.maxLength ?? 1e9) - (b.maxLength ?? 1e9) || Number(a.dashes) - Number(b.dashes))[0];
    out[abbr] = { ...strictest, ...(entries.length > 1 ? { note: `Strictest of: ${entries.map((e) => e.resource).join(", ")}` } : {}) };
    if (entries.length > 1) {
      list.forEach((t, i) => {
        const variant = t.nt?.property ?? t.kind ?? t.resource;
        out[`${abbr}-${slug(variant)}`] = entries[i];
      });
    }
  }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
}

// Region codes keyed by ARM location name (what resourceGroup().location / azurerm locations return).
export function regionCodes() {
  const out = {};
  for (const r of regions) {
    out[r.armName] = {
      name: r.name,
      code: r.ourCode ?? r.namingTool ?? r.backupGeoCode,
      convention: r.ourCode,
      namingTool: r.namingTool,
      backup: r.backupGeoCode,
    };
  }
  const glb = convention.regions.find((r) => !r.armName);
  if (glb) out.global = { name: glb.name, code: glb.code, convention: glb.code, namingTool: null, backup: null };
  return out;
}

// Everything the IaC modules need, in one small file.
export function namingData() {
  return {
    version: 1,
    generatedAt: meta.fetchedAt,
    pattern: "<type>-<workload>[-<component>]-<environment>-<region>[-<instance>]",
    environments: Object.fromEntries(convention.environments.map((e) => [e.code, e.meaning])),
    regions: Object.fromEntries(Object.entries(regionCodes()).map(([k, v]) => [k, v.code])),
    types: Object.fromEntries(
      Object.entries(resourceTypes()).map(([k, t]) => [k, { abbr: t.abbreviation, max: t.maxLength ?? 260, dashes: t.dashes, global: /global/i.test(t.scope ?? "") }]),
    ),
  };
}
