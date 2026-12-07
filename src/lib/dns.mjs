// Private DNS zones: Microsoft Learn list joined with the ALZ (AVM pattern) Bicep and Terraform lists.
import learn from "../data/private-dns-zones.json" with { type: "json" };
import alz from "../data/alz-private-dns-zones.json" with { type: "json" };
import regions from "../data/regions.json" with { type: "json" };

// {regionName} and {region} take the ARM location name; {regionCode} takes the Azure Backup geo-code.
export const PLACEHOLDERS = {
  regionName: { label: "Region name", source: "ARM location name", example: "germanywestcentral" },
  region: { label: "Region name", source: "ARM location name", example: "germanywestcentral" },
  regionCode: { label: "Geo-code", source: "Azure Backup geo-code list", example: "gwc" },
};
const placeholders = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);

export function zones() {
  const byKey = new Map();
  for (const row of learn) {
    // Learn writes {region} in a few rows where ALZ writes {regionName}; they mean the same thing.
    for (const zone of row.zones.map((z) => z.replaceAll("{region}", "{regionName}"))) {
      const k = `${row.cloud}|${zone}`;
      if (!byKey.has(k)) {
        const ph = placeholders(zone);
        byKey.set(k, {
          zone,
          cloud: row.cloud,
          needsRegion: ph.some((p) => p in PLACEHOLDERS) ? (ph.includes("regionCode") ? "regionCode" : "regionName") : null,
          otherPlaceholders: ph.filter((p) => !(p in PLACEHOLDERS)),
          recordsUseRegion: false,
          services: [],
          alzBicep: alz.bicep.includes(zone),
          alzTerraform: alz.terraform.includes(zone),
        });
      }
      const z = byKey.get(k);
      z.services.push({ category: row.category, resource: row.resource, namespace: row.namespace, subresource: row.subresource });
      // Zone without a region, but the records inside it carry one (Site Recovery, Automation, Batch).
      const i = row.zones.indexOf(zone);
      const fwd = row.forwarders[i] ?? (row.zones.length === 1 ? row.forwarders.join(" ") : "");
      if (!z.needsRegion && /\{(regionCode|regionName|region)\}/.test(fwd)) z.recordsUseRegion = fwd.match(/\{(regionCode|regionName|region)\}/)[1];
    }
  }
  return [...byKey.values()].sort((a, b) => a.zone.replace(/^[^a-z]+/, "").localeCompare(b.zone.replace(/^[^a-z]+/, "")));
}

// Zones in the ALZ lists that Learn doesn't list (commercial), and Learn zones ALZ leaves out.
export function alzGaps() {
  const learnZones = new Set(zones().filter((z) => z.cloud === "Commercial").map((z) => z.zone));
  const alzAll = new Set([...alz.bicep, ...alz.terraform]);
  return {
    notInAlz: [...learnZones].filter((z) => !alzAll.has(z)).sort(),
    notInLearn: [...alzAll].filter((z) => !learnZones.has(z)).sort(),
    bicepOnly: alz.bicep.filter((z) => !alz.terraform.includes(z)).sort(),
    terraformOnly: alz.terraform.filter((z) => !alz.bicep.includes(z)).sort(),
  };
}

export function resolveZone(zone, armName) {
  const r = regions.find((x) => x.armName === armName);
  return zone
    .replaceAll("{regionName}", armName)
    .replaceAll("{region}", armName)
    .replaceAll("{regionCode}", r?.backupGeoCode ?? "{regionCode}");
}

// Commercial zone names for one region, for the API.
export function zonesForRegion(armName) {
  const r = regions.find((x) => x.armName === armName);
  return {
    location: armName,
    name: r?.name ?? armName,
    geoCode: r?.backupGeoCode ?? null,
    zones: zones()
      .filter((z) => z.cloud === "Commercial")
      .map((z) => ({ template: z.zone, zone: resolveZone(z.zone, armName), regional: !!z.needsRegion, inAlz: z.alzBicep || z.alzTerraform, services: z.services.map((s) => `${s.resource} (${s.subresource})`) })),
  };
}
