// Checks every example in src/data/convention.json against the freshly fetched rules,
// and checks that the convention's abbreviations still exist in the CAF list.
// Prints a markdown report and appends it to data-changes.md when that file exists.
// Exit code 1 with --strict when anything fails (the scheduled workflow does not use --strict;
// it puts the report in the pull request instead).
import { readFileSync, appendFileSync, existsSync } from "node:fs";
import { conventionExamples } from "../src/lib/validate.mjs";

const read = (f) => JSON.parse(readFileSync(new URL(`../src/data/${f}`, import.meta.url), "utf8"));
const convention = read("convention.json");
const caf = read("caf-abbreviations.json");
const regions = read("regions.json");

const lines = ["## Convention check"];
const failed = conventionExamples(convention).filter((x) => x.result && !x.result.ok);
if (failed.length) {
  lines.push(`${failed.length} example name(s) break a rule in the current upstream data:`);
  for (const f of failed) lines.push(`- \`${f.name}\` (${f.what}): ${f.result.issues.map((i) => `${i.by}: ${i.text}`).join("; ")}`);
} else lines.push("All example names pass the current rules.");

const cafAbbr = new Set(caf.map((x) => x.abbreviation));
const missing = convention.resources.filter((r) => r.abbr !== "–" && !cafAbbr.has(r.abbr));
if (missing.length) lines.push("", "Abbreviations used by the convention that are no longer in the CAF list:", ...missing.map((r) => `- \`${r.abbr}\` (${r.resource})`));

const drift = convention.regions
  .filter((r) => r.armName)
  .map((r) => ({ r, x: regions.find((g) => g.armName === r.armName) }))
  .filter(({ r, x }) => !x || (x.namingTool !== r.code && x.backupGeoCode !== r.code));
if (drift.length) lines.push("", "Convention region codes that match neither the Naming Tool nor the Backup geo-code list:", ...drift.map(({ r, x }) => `- \`${r.code}\` ${r.name}: Naming Tool \`${x?.namingTool ?? "–"}\`, Backup \`${x?.backupGeoCode ?? "–"}\``));

const report = lines.join("\n");
console.log(report);
if (existsSync("data-changes.md") && readFileSync("data-changes.md", "utf8").trim()) appendFileSync("data-changes.md", "\n" + report + "\n");
if (process.argv.includes("--strict") && (failed.length || missing.length)) process.exit(1);
