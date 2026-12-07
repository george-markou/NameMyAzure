// Joins the CAF abbreviation list with the Naming Tool and azurecaf data, one row per resource type.
import caf from "../data/caf-abbreviations.json" with { type: "json" };
import namingTool from "../data/naming-tool-resourcetypes.json" with { type: "json" };
import azurecaf from "../data/azurecaf.json" with { type: "json" };

const lc = (s) => (s ?? "").toLowerCase();
const key = (ns) => lc(ns).replace(/^microsoft\./, "");

export function catalog() {
  const rows = [];
  for (const c of caf) {
    const nts = namingTool.filter((n) => lc(n.resource) === key(c.namespace));
    const same = nts.filter((n) => n.shortName === c.abbreviation);
    const picks = same.length ? same : nts.slice(0, 1);
    const tf = azurecaf.filter((t) => lc(t.namespace) === lc(c.namespace));
    const tfSame = tf.filter((t) => t.slug === c.abbreviation);
    const tfPick = tfSame[0] ?? azurecaf.find((t) => t.slug === c.abbreviation) ?? tf[0] ?? null;
    const variants = picks.length > 1 ? picks : [picks[0] ?? null];
    for (const nt of variants) {
      rows.push({
        category: c.category,
        resource: c.resource + (variants.length > 1 && nt?.property ? ` (${nt.property})` : ""),
        namespace: c.namespace,
        kind: c.kind,
        abbr: c.abbreviation,
        descriptive: !/^[a-z0-9-]+$/.test(c.abbreviation),
        nt: nt ? { shortName: nt.shortName, property: nt.property, min: nt.lengthMin, max: nt.lengthMax, regex: nt.regex, validText: nt.validText, scope: nt.scope } : null,
        tf: tfPick ? { name: tfPick.name, slug: tfPick.slug, max: tfPick.maxLength, dashes: tfPick.dashes, lowercase: tfPick.lowercase, scope: tfPick.scope } : null,
      });
    }
  }
  return rows;
}
