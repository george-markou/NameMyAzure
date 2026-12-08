// Site-wide facts used by the layout, sitemap.xml, robots.txt and llms.txt.
export const SITE_NAME = "NameMyAzure";
export const SITE_DESCRIPTION =
  "Free Azure resource name generator and CAF naming convention reference: resource abbreviations, region codes, naming rules, private endpoint DNS zones, a JSON API and Bicep/Terraform modules.";

export const AUTHOR = {
  name: "George Markou",
  jobTitle: "Microsoft MVP (Azure Hybrid & Migration)",
  mvp: "https://mvp.microsoft.com/en-US/MVP/profile/2c9695a8-d1c4-4a8d-b0f3-8a20955fedbd",
  linkedin: "https://www.linkedin.com/in/george-markou-06111617/",
  github: "https://github.com/george-markou",
  youtube: "https://www.youtube.com/@cloudtechnologytuesdays3876",
};
export const REPO = "https://github.com/george-markou/NameMyAzure";

// Every HTML page, in sitemap and llms.txt order. Paths end in "/" because that's the URL the host serves.
export const PAGES = [
  { path: "/", title: "Azure resource name generator", summary: "Build an Azure resource name from resource type, workload, environment, region and instance, and check it against Azure's length and character rules." },
  { path: "/guidelines/", title: "Azure naming convention guidelines", summary: "A CAF-based Azure naming convention: principles, the name pattern, environment and region codes, hierarchy, nested resources, backup policies, exceptions and governance." },
  { path: "/examples/", title: "Azure naming convention examples", summary: "Every example name from the convention, checked against the current Azure Naming Tool, azurecaf and Microsoft Learn rules." },
  { path: "/abbreviations/", title: "Azure resource abbreviations (CAF)", summary: "Every official Cloud Adoption Framework abbreviation for Azure resource types, with the Azure Naming Tool short name and the Terraform azurecaf slug." },
  { path: "/regions/", title: "Azure region abbreviations and codes", summary: "Short codes for every Azure region: Azure Naming Tool codes and Azure Backup geo-codes side by side, and which codes the convention uses." },
  { path: "/rules/", title: "Azure naming rules and restrictions", summary: "Length, allowed characters and uniqueness scope for every Azure resource type, from Microsoft Learn." },
  { path: "/private-dns-zones/", title: "Azure private endpoint DNS zones", summary: "Private DNS zone names for Azure private endpoints, which zones need a region name or geo-code, and how the Azure Landing Zone (ALZ) Bicep and Terraform lists compare with Microsoft Learn." },
  { path: "/sources/", title: "Azure naming data sources", summary: "Where the official and machine-readable Azure naming lists live and when each last changed." },
  { path: "/api/", title: "Azure naming API, Bicep and Terraform modules", summary: "A read-only JSON API with an OpenAPI 3.1 spec, plus ready-made Bicep and Terraform naming modules." },
];
