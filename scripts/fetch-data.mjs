// Fetches the current Azure naming data from Microsoft Learn and GitHub and writes
// normalized JSON into src/data/. Also writes data-changes.md, a human-readable
// summary of what changed since the last run (used as the pull request body).
//
// Usage: node scripts/fetch-data.mjs            (Node 20+, no dependencies)
//        GITHUB_TOKEN=... raises the GitHub API rate limit for "last updated" lookups.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";

const DATA = new URL("../src/data/", import.meta.url);
const RAW = "https://raw.githubusercontent.com";

export const SOURCES = {
  cafAbbreviations: {
    title: "Abbreviation recommendations for Azure resources (CAF)",
    owner: "Microsoft Learn",
    page: "https://learn.microsoft.com/azure/cloud-adoption-framework/ready/azure-best-practices/resource-abbreviations",
    repo: "MicrosoftDocs/cloud-adoption-framework",
    path: "docs/ready/azure-best-practices/resource-abbreviations.md",
    min: 200,
  },
  nameRules: {
    title: "Naming rules and restrictions for Azure resources",
    owner: "Microsoft Learn",
    page: "https://learn.microsoft.com/azure/azure-resource-manager/management/resource-name-rules",
    repo: "MicrosoftDocs/azure-docs",
    path: "articles/azure-resource-manager/management/resource-name-rules.md",
    min: 200,
  },
  backupGeoCodes: {
    title: "Azure Backup geo-code mapping",
    owner: "Microsoft Learn",
    page: "https://learn.microsoft.com/azure/backup/scripts/geo-code-list",
    repo: "MicrosoftDocs/azure-docs",
    path: "articles/backup/scripts/geo-code-list.md",
    min: 50,
  },
  namingToolResourceTypes: {
    title: "Azure Naming Tool resourcetypes.json",
    owner: "GitHub · Azure/AzureNamingTool",
    page: "https://github.com/Azure/AzureNamingTool/blob/main/src/repository/resourcetypes.json",
    repo: "Azure/AzureNamingTool",
    path: "src/repository/resourcetypes.json",
    min: 200,
  },
  namingToolLocations: {
    title: "Azure Naming Tool resourcelocations.json",
    owner: "GitHub · Azure/AzureNamingTool",
    page: "https://github.com/Azure/AzureNamingTool/blob/main/src/repository/resourcelocations.json",
    repo: "Azure/AzureNamingTool",
    path: "src/repository/resourcelocations.json",
    min: 50,
  },
  azurecaf: {
    title: "aztfmod/azurecaf resourceDefinition.json (Terraform)",
    owner: "GitHub · aztfmod/terraform-provider-azurecaf",
    page: "https://github.com/aztfmod/terraform-provider-azurecaf/blob/main/resourceDefinition.json",
    repo: "aztfmod/terraform-provider-azurecaf",
    path: "resourceDefinition.json",
    min: 200,
  },
  privateDnsZones: {
    title: "Azure Private Endpoint private DNS zone values",
    owner: "Microsoft Learn",
    page: "https://learn.microsoft.com/azure/private-link/private-endpoint-dns",
    repo: "MicrosoftDocs/azure-docs",
    path: "articles/private-link/private-endpoint-dns.md",
    min: 80,
  },
  alzBicepDnsZones: {
    title: "ALZ / AVM Bicep pattern: private-link-private-dns-zones",
    owner: "GitHub · Azure/bicep-registry-modules",
    page: "https://github.com/Azure/bicep-registry-modules/tree/main/avm/ptn/network/private-link-private-dns-zones",
    repo: "Azure/bicep-registry-modules",
    path: "avm/ptn/network/private-link-private-dns-zones/main.bicep",
    min: 40,
  },
  alzTerraformDnsZones: {
    title: "ALZ / AVM Terraform pattern: private-link-private-dns-zones",
    owner: "GitHub · Azure/terraform-azurerm-avm-ptn-network-private-link-private-dns-zones",
    page: "https://github.com/Azure/terraform-azurerm-avm-ptn-network-private-link-private-dns-zones",
    repo: "Azure/terraform-azurerm-avm-ptn-network-private-link-private-dns-zones",
    path: "variables.tf",
    min: 40,
  },
};
for (const s of Object.values(SOURCES)) s.url = `${RAW}/${s.repo}/main/${s.path}`;

// ---------- helpers ----------
const ALLOWED_HOSTS = new Set(["raw.githubusercontent.com"]);
const get = async (url) => {
  if (!ALLOWED_HOSTS.has(new URL(url).hostname)) throw new Error(`Refusing to fetch from ${url}`);
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { headers: { "user-agent": "namemyazure-data-fetch" } });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const text = await r.text();
      if (text.length > 10_000_000) throw new Error(`response too large (${text.length} bytes)`);
      return text;
    } catch (e) {
      if (i >= 3) throw new Error(`${url}: ${e.message}`);
      await new Promise((ok) => setTimeout(ok, 2000 * i));
    }
  }
};

// Last commit that touched the file, so the site can show "source last changed".
const lastCommit = async (s) => {
  const headers = { accept: "application/vnd.github+json", "user-agent": "namemyazure-data-fetch" };
  if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  try {
    const r = await fetch(`https://api.github.com/repos/${s.repo}/commits?path=${encodeURIComponent(s.path)}&per_page=1`, { headers });
    if (!r.ok) return null;
    const [c] = await r.json();
    return c ? { sha: c.sha.slice(0, 7), date: c.commit.committer.date, url: c.html_url } : null;
  } catch {
    return null;
  }
};

const frontMatterDate = (md) => md.match(/^ms\.date:\s*(\S+)/m)?.[1] ?? null;
const clean = (s) =>
  s
    .replace(/<\/?br\s*\/?>/gi, " ")
    .replace(/<\/?b>/gi, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\*\*/g, "")
    .replace(/\s+/g, " ")
    .trim();
const unticks = (s) => s.replace(/`/g, "").trim();
const armName = (n) => n.toLowerCase().replace(/[^a-z0-9]/g, "");
const stripQuotes = (s) => (s ?? "").replace(/^["`]|["`]$/g, "");

// Splits a markdown table row, respecting `code spans` that contain pipes.
const cells = (line) => {
  const row = line.replace(/^>\s?/, "").trim().replace(/^\|/, "").replace(/\|$/, "");
  const out = [];
  let cur = "", tick = false;
  for (let i = 0; i < row.length; i++) {
    const ch = row[i];
    if (ch === "`") tick = !tick;
    if (ch === "\\" && row[i + 1] === "|") { cur += "|"; i++; continue; }
    if (ch === "|" && !tick) { out.push(cur.trim()); cur = ""; continue; }
    cur += ch;
  }
  out.push(cur.trim());
  return out;
};
const isRow = (l) => /^(>\s*)?\|/.test(l.trim());
const isSep = (l) => /^(>\s*)?\|\s*:?-{2,}/.test(l.trim());

// ---------- parsers ----------
function parseCafAbbreviations(md) {
  const items = [];
  let category = null;
  for (const line of md.split("\n")) {
    const h = line.match(/^##\s+(.+)/);
    if (h) { category = h[1].trim(); continue; }
    if (!isRow(line) || isSep(line)) continue;
    const c = cells(line);
    if (c.length < 3 || /^resource$/i.test(c[0])) continue;
    const nsCell = c[1];
    const ns = unticks(nsCell.replace(/\(.*\)/, "")).replace(/^Microsoft\./, "Microsoft.");
    const kind = nsCell.match(/\(kind:\s*`?([^`)]+)`?\)/i)?.[1] ?? null;
    items.push({ category, resource: clean(c[0]), namespace: ns, kind, abbreviation: unticks(c[2]) });
  }
  return items;
}

function parseNameRules(md) {
  const namespaces = [];
  let cur = null;
  for (const line of md.split("\n")) {
    const h = line.match(/^##\s+(Microsoft\.\S+)/);
    if (h) { cur = { namespace: h[1], entities: [] }; namespaces.push(cur); continue; }
    if (/^##\s/.test(line)) { cur = null; continue; }
    if (!cur || !isRow(line) || isSep(line)) continue;
    const c = cells(line);
    if (c.length < 4 || /^entity$/i.test(c[0])) continue;
    cur.entities.push({ entity: clean(c[0]).replace(/\s*\/\s*/g, "/"), scope: clean(c[1]), length: clean(c[2]), validCharacters: clean(c[3]) });
  }
  return namespaces.filter((n) => n.entities.length);
}

// Learn private endpoint DNS page: one row per resource type + subresource, per cloud.
function parsePrivateDnsZones(md) {
  const rows = [];
  let cloud = null, category = null;
  const split = (c) => clean(c.replace(/<sup>.*?<\/sup>/gi, "").replace(/<\/?br\s*\/?>/gi, "\n")).split(/\s{1}(?=\S+\.\S)/).map((x) => x.trim()).filter(Boolean);
  for (const line of md.split("\n")) {
    const h2 = line.match(/^##\s+(Commercial|Government|China)\b/);
    if (h2) { cloud = h2[1]; category = null; continue; }
    if (/^##\s/.test(line)) { cloud = null; continue; }
    const h3 = line.match(/^###\s+(.+)/);
    if (h3) { category = h3[1].trim(); continue; }
    if (!cloud || !isRow(line) || isSep(line)) continue;
    const c = cells(line);
    if (c.length < 4 || /^private link resource type$/i.test(c[0])) continue;
    const res = clean(c[0]);
    const ns = res.match(/\(([^)]*\/[^)]*)\)/)?.[1] ?? null;
    rows.push({
      cloud, category,
      resource: res.replace(/\s*\([^)]*\/[^)]*\)\s*/, "").trim(),
      namespace: ns,
      subresource: clean(c[1]),
      zones: split(c[2]),
      forwarders: split(c[3]),
    });
  }
  return rows;
}

const zoneStrings = (text, re) => [...new Set([...text.matchAll(re)].map((m) => m[1]))];

function parseBackupGeoCodes(md) {
  return [...md.matchAll(/GeoCode="([^"]+)"\s+RegionName="([^"]+)"/g)].map((m) => ({ code: m[1].toLowerCase(), name: m[2].trim() }));
}

function normalizeNamingTool(json) {
  return json.map((r) => ({
    resource: r.resource,
    property: r.property || null,
    shortName: r.ShortName,
    scope: r.scope,
    lengthMin: Number(r.lengthMin) || null,
    lengthMax: Number(r.lengthMax) || null,
    validText: r.validText || null,
    regex: r.regx || null,
    staticValues: r.staticValues || null,
  }));
}

function normalizeAzurecaf(json) {
  return json.map((r) => ({
    name: r.name,
    slug: r.slug,
    resource: r.official?.resource ?? null,
    namespace: r.official?.resource_provider_namespace ?? null,
    minLength: r.min_length,
    maxLength: r.max_length,
    dashes: !!r.dashes,
    lowercase: !!r.lowercase,
    scope: r.scope,
    // azurecaf stores Go-escaped regexes ("\\\\(" for a literal paren); unescape once for JavaScript.
    regex: stripQuotes(r.validation_regex).replace(/\\\\/g, "\\"),
  }));
}

// Region merge (based on the regions thread's build-regions.mjs): Naming Tool vs Backup geo-codes.
function buildRegions(nt, bk, convention) {
  const byKey = new Map();
  const row = (name) => {
    const k = armName(name);
    if (!byKey.has(k)) byKey.set(k, { name, armName: k, namingTool: null, backupGeoCode: null, backupAltCodes: [] });
    return byKey.get(k);
  };
  for (const r of nt) row(r.name).namingTool = r.shortName.toLowerCase();
  for (const r of bk) {
    const x = row(r.name);
    if (x.backupGeoCode === null) x.backupGeoCode = r.code;
    else if (x.backupGeoCode !== r.code) x.backupAltCodes.push(r.code);
  }
  const ours = new Map((convention?.regions ?? []).filter((r) => r.armName).map((r) => [r.armName, r]));
  const ntCode = new Map([...byKey.values()].filter((r) => r.namingTool).map((r) => [r.namingTool, r.name]));
  const bkCode = new Map([...byKey.values()].filter((r) => r.backupGeoCode).map((r) => [r.backupGeoCode, r.name]));
  return [...byKey.values()]
    .map((r) => {
      const status = r.namingTool && r.backupGeoCode ? (r.namingTool === r.backupGeoCode ? "match" : "differs") : r.namingTool ? "namingToolOnly" : "backupOnly";
      const collisions = [];
      if (r.namingTool && bkCode.has(r.namingTool) && bkCode.get(r.namingTool) !== r.name) collisions.push({ code: r.namingTool, list: "backup", means: bkCode.get(r.namingTool) });
      if (r.backupGeoCode && ntCode.has(r.backupGeoCode) && ntCode.get(r.backupGeoCode) !== r.name) collisions.push({ code: r.backupGeoCode, list: "namingTool", means: ntCode.get(r.backupGeoCode) });
      const o = ours.get(r.armName);
      const out = { ...r, status, ourCode: o?.code ?? null, ourRole: o?.role ?? null, collisions };
      if (!out.backupAltCodes.length) delete out.backupAltCodes;
      if (!out.collisions.length) delete out.collisions;
      return out;
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

// ---------- change summary ----------
const readJson = (name) => (existsSync(new URL(name, DATA)) ? JSON.parse(readFileSync(new URL(name, DATA), "utf8")) : null);
function diff(label, before, after, key, show) {
  if (!before) return [`### ${label}\nFirst import: ${after.length} entries.`];
  const b = new Map(before.map((x) => [key(x), x]));
  const a = new Map(after.map((x) => [key(x), x]));
  const added = [...a.keys()].filter((k) => !b.has(k));
  const removed = [...b.keys()].filter((k) => !a.has(k));
  const changed = [...a.keys()].filter((k) => b.has(k) && JSON.stringify(a.get(k)) !== JSON.stringify(b.get(k)));
  if (!added.length && !removed.length && !changed.length) return [];
  const lines = [`### ${label}`];
  const list = (t, ks, m) => ks.length && lines.push(`**${t} (${ks.length})**`, ...ks.slice(0, 40).map((k) => `- ${show(m.get(k), k)}`), ks.length > 40 ? `- …and ${ks.length - 40} more` : "");
  list("Added", added, a);
  list("Removed", removed, b);
  list("Changed", changed.map((k) => k), { get: (k) => ({ before: b.get(k), after: a.get(k) }) });
  return lines.filter((l) => l !== "" && l !== 0);
}

// ---------- main ----------
const raw = {};
await Promise.all(Object.entries(SOURCES).map(async ([k, s]) => { raw[k] = await get(s.url); }));
const commits = {};
await Promise.all(Object.entries(SOURCES).map(async ([k, s]) => { commits[k] = await lastCommit(s); }));

const convention = JSON.parse(readFileSync(new URL("convention.json", DATA), "utf8"));
const out = {
  "caf-abbreviations.json": parseCafAbbreviations(raw.cafAbbreviations),
  "name-rules.json": parseNameRules(raw.nameRules),
  "naming-tool-resourcetypes.json": normalizeNamingTool(JSON.parse(raw.namingToolResourceTypes)),
  "azurecaf.json": normalizeAzurecaf(JSON.parse(raw.azurecaf)),
};
const backup = parseBackupGeoCodes(raw.backupGeoCodes);
out["private-dns-zones.json"] = parsePrivateDnsZones(raw.privateDnsZones);
out["alz-private-dns-zones.json"] = {
  bicep: zoneStrings(raw.alzBicepDnsZones, /^\s*'([^']*privatelink[^']*)'\s*$/gm),
  terraform: zoneStrings(raw.alzTerraformDnsZones, /zone_name\s*=\s*"([^"]+)"/g),
};
const locations = JSON.parse(raw.namingToolLocations);
out["regions.json"] = buildRegions(locations, backup, convention);

// Sanity checks: refuse to overwrite good data with a broken or truncated download.
const counts = {
  cafAbbreviations: out["caf-abbreviations.json"].length,
  nameRules: out["name-rules.json"].reduce((n, x) => n + x.entities.length, 0),
  backupGeoCodes: backup.length,
  namingToolResourceTypes: out["naming-tool-resourcetypes.json"].length,
  namingToolLocations: locations.length,
  azurecaf: out["azurecaf.json"].length,
  privateDnsZones: out["private-dns-zones.json"].length,
  alzBicepDnsZones: out["alz-private-dns-zones.json"].bicep.length,
  alzTerraformDnsZones: out["alz-private-dns-zones.json"].terraform.length,
};
const bad = Object.entries(counts).filter(([k, n]) => n < SOURCES[k].min);
if (bad.length) {
  console.error("Refusing to write, sources look truncated or the format changed:", bad);
  process.exit(1);
}

const changes = [
  ...diff("CAF abbreviations", readJson("caf-abbreviations.json"), out["caf-abbreviations.json"], (x) => `${x.namespace}|${x.kind ?? ""}|${x.resource}`, (x, k) => (x.before ? `${k.split("|")[2]}: \`${x.before.abbreviation}\` → \`${x.after.abbreviation}\`` : `${x.resource} (\`${x.namespace}\`) → \`${x.abbreviation}\``)),
  ...diff("Naming rules", readJson("name-rules.json")?.flatMap((n) => n.entities.map((e) => ({ ...e, ns: n.namespace }))), out["name-rules.json"].flatMap((n) => n.entities.map((e) => ({ ...e, ns: n.namespace }))), (x) => `${x.ns}/${x.entity}`, (x, k) => (x.before ? `${k}: length ${x.before.length} → ${x.after.length}` : `${x.ns}/${x.entity}: ${x.length}`)),
  ...diff("Azure Naming Tool resource types", readJson("naming-tool-resourcetypes.json"), out["naming-tool-resourcetypes.json"], (x) => `${x.resource}|${x.property ?? ""}`, (x, k) => (x.before ? `${k.replace("|", " ")}: \`${x.before.shortName}\` → \`${x.after.shortName}\`` : `${x.resource} → \`${x.shortName}\``)),
  ...diff("azurecaf resource definitions", readJson("azurecaf.json"), out["azurecaf.json"], (x) => x.name, (x, k) => (x.before ? `${k}: slug \`${x.before.slug}\` → \`${x.after.slug}\`, max ${x.before.maxLength} → ${x.after.maxLength}` : `${x.name} → \`${x.slug}\``)),
  ...diff("Private DNS zones (Microsoft Learn)", readJson("private-dns-zones.json"), out["private-dns-zones.json"], (x) => `${x.cloud}|${x.resource}|${x.subresource}`, (x, k) => (x.before ? `${k.split("|").slice(1).join(" / ")} (${k.split("|")[0]}): ${x.before.zones.join(", ")} → ${x.after.zones.join(", ")}` : `${x.resource} / ${x.subresource} (${x.cloud}): ${x.zones.join(", ")}`)),
  ...diff("Private DNS zones (ALZ Bicep)", readJson("alz-private-dns-zones.json")?.bicep.map((z) => ({ z })), out["alz-private-dns-zones.json"].bicep.map((z) => ({ z })), (x) => x.z, (x, k) => k),
  ...diff("Private DNS zones (ALZ Terraform)", readJson("alz-private-dns-zones.json")?.terraform.map((z) => ({ z })), out["alz-private-dns-zones.json"].terraform.map((z) => ({ z })), (x) => x.z, (x, k) => k),
  ...diff("Region codes", readJson("regions.json"), out["regions.json"], (x) => x.armName, (x, k) => (x.before ? `${k}: Naming Tool \`${x.before.namingTool}\` → \`${x.after.namingTool}\`, Backup \`${x.before.backupGeoCode}\` → \`${x.after.backupGeoCode}\`` : `${x.name}: Naming Tool \`${x.namingTool}\`, Backup \`${x.backupGeoCode}\``)),
];

const now = new Date().toISOString();
const meta = {
  fetchedAt: now,
  sources: Object.fromEntries(
    Object.entries(SOURCES).map(([k, s]) => [k, {
      title: s.title, owner: s.owner, page: s.page, url: s.url, count: counts[k],
      sha256: createHash("sha256").update(raw[k]).digest("hex").slice(0, 16),
      docDate: frontMatterDate(raw[k]),
      lastCommit: commits[k],
    }]),
  ),
};
const prevMeta = readJson("meta.json");
const unchanged = prevMeta && Object.entries(meta.sources).every(([k, s]) => prevMeta.sources?.[k]?.sha256 === s.sha256);

if (unchanged) {
  console.log("No upstream changes since", prevMeta.fetchedAt);
  writeFileSync("data-changes.md", "");
  process.exit(0);
}
for (const [file, data] of Object.entries(out)) writeFileSync(new URL(file, DATA), JSON.stringify(data, null, 1) + "\n");
writeFileSync(new URL("meta.json", DATA), JSON.stringify(meta, null, 1) + "\n");

const body = [
  `Upstream Azure naming data changed (fetched ${now}).`,
  "",
  changes.length ? changes.join("\n") : "Source files changed, but no entries the site uses were added, removed or changed (formatting or text only).",
  "",
  "Check the deck's own codes and examples on the Examples page before merging: `npm run check-examples`.",
].join("\n");
writeFileSync("data-changes.md", body + "\n");
console.log(counts);
console.log(changes.length ? "Changes summarized in data-changes.md" : "Sources changed, no entry-level changes");
