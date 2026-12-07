// OpenAPI 3.1 description of the static JSON API.
import meta from "../data/meta.json" with { type: "json" };

const json = (schema, description, example) => ({
  description,
  content: { "application/json": { schema, ...(example ? { example } : {}) } },
});
const ref = (n) => ({ $ref: `#/components/schemas/${n}` });

export function openapi(serverUrl = "/") {
  return {
    openapi: "3.1.0",
    info: {
      title: "NameMyAzure API",
      version: "1.0.0",
      description: [
        "Read-only JSON API with the CAF-based Azure naming convention, official CAF abbreviations, region codes and naming rules.",
        "Every endpoint is a static file rebuilt when the upstream sources change, so it can be hosted anywhere and cached freely.",
        "",
        "**For Bicep and Terraform**, use `naming-data.json` with the ready-made modules: `/iac/bicep/naming.bicep` and `/iac/terraform/naming/main.tf`.",
        "Bicep can't call an HTTP API during a deployment, so the Bicep module reads a local copy of `naming-data.json` at compile time.",
        "",
        `Data fetched ${meta.fetchedAt}.`,
      ].join("\n"),
    },
    servers: [{ url: serverUrl }],
    tags: [
      { name: "IaC", description: "Compact data for Bicep and Terraform" },
      { name: "Resource types", description: "Abbreviations and rules per resource type" },
      { name: "Regions", description: "Region codes" },
      { name: "Private DNS", description: "Private DNS zones for private endpoints" },
      { name: "Reference", description: "Convention and source data" },
    ],
    paths: {
      "/api/v1/naming-data.json": {
        get: {
          tags: ["IaC"], operationId: "getNamingData", summary: "Compact naming data for the Bicep and Terraform modules",
          responses: { 200: json(ref("NamingData"), "Environments, region codes by ARM location, and per-type abbreviation, max length and hyphen rule.") },
        },
      },
      "/api/v1/resource-types.json": {
        get: {
          tags: ["Resource types"], operationId: "listResourceTypes", summary: "All resource types, keyed by CAF abbreviation",
          responses: { 200: json({ type: "object", additionalProperties: ref("ResourceType") }, "Map of type key to resource type.") },
        },
      },
      "/api/v1/resource-types/{key}.json": {
        get: {
          tags: ["Resource types"], operationId: "getResourceType", summary: "One resource type",
          parameters: [{ name: "key", in: "path", required: true, schema: { type: "string" }, example: "kv", description: "CAF abbreviation key, e.g. kv, st, vnet, vm-linux." }],
          responses: { 200: json(ref("ResourceType"), "The resource type."), 404: { description: "Unknown key." } },
        },
      },
      "/api/v1/regions.json": {
        get: {
          tags: ["Regions"], operationId: "listRegions", summary: "Region codes keyed by ARM location name",
          responses: { 200: json({ type: "object", additionalProperties: ref("Region") }, "Map of ARM location name to region codes.") },
        },
      },
      "/api/v1/regions/{location}.json": {
        get: {
          tags: ["Regions"], operationId: "getRegion", summary: "Codes for one region",
          parameters: [{ name: "location", in: "path", required: true, schema: { type: "string" }, example: "germanywestcentral", description: "ARM location name, or global." }],
          responses: { 200: json(ref("Region"), "The region's codes."), 404: { description: "Unknown location." } },
        },
      },
      "/api/v1/private-dns-zones.json": {
        get: {
          tags: ["Private DNS"], operationId: "listPrivateDnsZones", summary: "Private DNS zones for private endpoints (all clouds), with ALZ coverage",
          responses: { 200: json({ type: "array", items: ref("PrivateDnsZone") }, "Zones from Microsoft Learn, flagged where they need a region name or geo-code.") },
        },
      },
      "/api/v1/private-dns-zones/{location}.json": {
        get: {
          tags: ["Private DNS"], operationId: "getPrivateDnsZonesForRegion", summary: "Commercial zone names resolved for one region",
          description: "{regionName} is replaced with the ARM location name and {regionCode} with the Azure Backup geo-code.",
          parameters: [{ name: "location", in: "path", required: true, schema: { type: "string" }, example: "germanywestcentral" }],
          responses: { 200: json({ type: "object" }, "Zones for the region."), 404: { description: "Unknown location." } },
        },
      },
      "/api/v1/environments.json": {
        get: {
          tags: ["Reference"], operationId: "listEnvironments", summary: "Environment codes",
          responses: { 200: json({ type: "object", additionalProperties: { type: "string" } }, "Map of code to meaning.", { prd: "Production", dev: "Development" }) },
        },
      },
      "/api/v1/convention.json": {
        get: { tags: ["Reference"], operationId: "getConvention", summary: "The full convention (principles, pattern, hierarchy, examples)", responses: { 200: json({ type: "object" }, "Convention document.") } },
      },
      "/api/v1/caf-abbreviations.json": {
        get: { tags: ["Reference"], operationId: "listCafAbbreviations", summary: "Official CAF abbreviation list as published on Microsoft Learn", responses: { 200: json({ type: "array", items: ref("CafAbbreviation") }, "CAF abbreviations.") } },
      },
      "/api/v1/naming-rules.json": {
        get: { tags: ["Reference"], operationId: "listNamingRules", summary: "Microsoft Learn naming rules and restrictions", responses: { 200: json({ type: "array", items: ref("NamingRules") }, "Rules per resource provider namespace.") } },
      },
      "/api/v1/sources.json": {
        get: { tags: ["Reference"], operationId: "getSources", summary: "Where the data comes from and when it was fetched", responses: { 200: json({ type: "object" }, "Source metadata.") } },
      },
    },
    components: {
      schemas: {
        NamingData: {
          type: "object",
          required: ["version", "pattern", "environments", "regions", "types"],
          properties: {
            version: { type: "integer", example: 1 },
            generatedAt: { type: "string", format: "date-time" },
            pattern: { type: "string", example: "<type>-<workload>[-<component>]-<environment>-<region>[-<instance>]" },
            environments: { type: "object", additionalProperties: { type: "string" }, example: { prd: "Production" } },
            regions: { type: "object", additionalProperties: { type: "string" }, example: { germanywestcentral: "gwc", italynorth: "itn" } },
            types: {
              type: "object",
              additionalProperties: {
                type: "object",
                properties: {
                  abbr: { type: "string", example: "kv" },
                  max: { type: "integer", example: 24 },
                  dashes: { type: "boolean", description: "Whether hyphens are allowed." },
                  global: { type: "boolean", description: "Whether the name must be unique across Azure." },
                },
              },
            },
          },
        },
        ResourceType: {
          type: "object",
          properties: {
            abbreviation: { type: "string", example: "kv" },
            resource: { type: "string", example: "Key vault" },
            namespace: { type: "string", example: "Microsoft.KeyVault/vaults" },
            kind: { type: "string" },
            maxLength: { type: ["integer", "null"], example: 24 },
            minLength: { type: ["integer", "null"], example: 3 },
            dashes: { type: "boolean" },
            scope: { type: ["string", "null"], example: "global" },
            regex: { type: ["string", "null"], description: "Validation regex from the Azure Naming Tool." },
            note: { type: "string" },
          },
        },
        Region: {
          type: "object",
          properties: {
            name: { type: "string", example: "Germany West Central" },
            code: { type: "string", description: "Code used by the convention (falls back to the Naming Tool code).", example: "gwc" },
            convention: { type: ["string", "null"], example: "gwc" },
            namingTool: { type: ["string", "null"], example: "dewc" },
            backup: { type: ["string", "null"], example: "gwc" },
          },
        },
        PrivateDnsZone: {
          type: "object",
          properties: {
            zone: { type: "string", example: "privatelink.{regionCode}.backup.windowsazure.com" },
            cloud: { type: "string", enum: ["Commercial", "Government", "China"] },
            needsRegion: { type: ["string", "null"], enum: ["regionName", "regionCode", null], description: "regionName = ARM location name, regionCode = Azure Backup geo-code." },
            otherPlaceholders: { type: "array", items: { type: "string" } },
            recordsUseRegion: { description: "Set when the zone is global but its records include the region.", oneOf: [{ type: "boolean" }, { type: "string" }] },
            services: { type: "array", items: { type: "object", properties: { category: { type: "string" }, resource: { type: "string" }, namespace: { type: ["string", "null"] }, subresource: { type: "string" } } } },
            alzBicep: { type: "boolean" },
            alzTerraform: { type: "boolean" },
          },
        },
        CafAbbreviation: {
          type: "object",
          properties: { category: { type: "string" }, resource: { type: "string" }, namespace: { type: "string" }, kind: { type: ["string", "null"] }, abbreviation: { type: "string" } },
        },
        NamingRules: {
          type: "object",
          properties: {
            namespace: { type: "string", example: "Microsoft.KeyVault" },
            entities: { type: "array", items: { type: "object", properties: { entity: { type: "string" }, scope: { type: "string" }, length: { type: "string" }, validCharacters: { type: "string" } } } },
          },
        },
      },
    },
  };
}
