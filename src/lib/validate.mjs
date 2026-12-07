// Checks a name against the fetched rules: the Azure Naming Tool (length + regex),
// azurecaf (length + regex) and the Microsoft Learn naming rules (length text).
// Used by the site at build time and by scripts/check-examples.mjs in the pipeline.
import namingTool from "../data/naming-tool-resourcetypes.json" with { type: "json" };
import azurecaf from "../data/azurecaf.json" with { type: "json" };
import nameRules from "../data/name-rules.json" with { type: "json" };

const lc = (s) => (s ?? "").toLowerCase();

export function toRegex(src) {
  if (!src) return null;
  for (const flags of ["u", ""]) {
    try { return new RegExp(src, flags); } catch {}
  }
  return null;
}

// "Network/virtualNetworks" -> Naming Tool entry (optionally by property, e.g. "Windows").
export function namingToolEntry(key, property) {
  const all = namingTool.filter((r) => lc(r.resource) === lc(key));
  return all.find((r) => lc(r.property) === lc(property)) ?? all.find((r) => !r.property) ?? all[0] ?? null;
}

// azurecaf's own namespace metadata is incomplete, so examples name the Terraform resource ("tf").
export function azurecafEntry(tf) {
  return tf ? azurecaf.find((r) => r.name === tf) ?? null : null;
}

// Microsoft Learn naming rules: namespace "Microsoft.Network", entity "virtualNetworks/subnets".
export function learnRule(key) {
  const [prov, ...rest] = key.split("/");
  const ns = nameRules.find((n) => lc(n.namespace) === lc(`Microsoft.${prov}`));
  if (!ns) return null;
  const entity = lc(rest.join("/"));
  return { namespace: ns.namespace, ...(ns.entities.find((e) => lc(e.entity).replace(/\s/g, "") === entity) ?? {}) };
}

export function check(name, key, property, tf) {
  const nt = key ? namingToolEntry(key, property) : null;
  const caf = azurecafEntry(tf);
  const learn = key ? learnRule(key) : null;
  const issues = [];
  const len = name.length;

  if (nt) {
    if (nt.lengthMax && len > nt.lengthMax) issues.push({ by: "Azure Naming Tool", text: `${len} characters, max ${nt.lengthMax}` });
    if (nt.lengthMin && len < nt.lengthMin) issues.push({ by: "Azure Naming Tool", text: `${len} characters, min ${nt.lengthMin}` });
    const re = toRegex(nt.regex);
    if (re && !re.test(name)) issues.push({ by: "Azure Naming Tool", text: `doesn't match ${nt.regex}${nt.validText ? ` (${nt.validText})` : ""}` });
  }
  if (caf) {
    if (caf.maxLength && len > caf.maxLength) issues.push({ by: "azurecaf", text: `${len} characters, max ${caf.maxLength}` });
    const re = toRegex(caf.regex);
    if (re && !re.test(name)) issues.push({ by: "azurecaf", text: `doesn't match ${caf.regex}` });
  }
  if (name !== name.toLowerCase()) issues.push({ by: "Convention", text: "not all lowercase" });

  return {
    name,
    length: len,
    max: nt?.lengthMax ?? caf?.maxLength ?? null,
    namingTool: nt ? { shortName: nt.shortName, max: nt.lengthMax, scope: nt.scope } : null,
    azurecaf: caf ? { name: caf.name, slug: caf.slug, max: caf.maxLength, dashes: caf.dashes } : null,
    learn: learn?.length ? { length: learn.length, scope: learn.scope, chars: learn.validCharacters } : null,
    ok: issues.length === 0,
    issues,
  };
}

// Every example in the convention, flattened, so pages and the pipeline check the same list.
export function conventionExamples(c) {
  const out = [];
  for (const h of c.hierarchy) for (const e of h.examples) out.push({ section: "Hierarchy", what: h.level, name: e, key: h.check, property: h.property, tf: h.tf });
  for (const r of c.resources) out.push({ section: "Core resources", what: r.resource, name: r.example, key: r.check, property: r.property, tf: r.tf });
  for (const n of c.nested) for (const e of n.examples) out.push({ section: "Nested resources", what: n.resource, name: e, key: n.check, property: n.property, tf: n.tf });
  for (const p of c.backup.policies) for (const e of p.examples) out.push({ section: "Backup & DR", what: p.for, name: e, key: p.check, tf: p.tf });
  return out.map((x) => ({ ...x, result: x.key || x.tf ? check(x.name, x.key, x.property, x.tf) : null }));
}
