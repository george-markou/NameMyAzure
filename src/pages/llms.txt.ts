import type { APIRoute } from "astro";
import convention from "../data/convention.json";
import { PAGES, SITE_DESCRIPTION, AUTHOR, REPO } from "../lib/site.mjs";

// llms.txt (https://llmstxt.org): a plain-text map of the site for AI assistants and agents.
export const GET: APIRoute = ({ site }) => {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  const url = (p: string) => new URL(base + p, site).href;
  const pages = PAGES.map((p) => `- [${p.title}](${url(p.path)}): ${p.summary}`).join("\n");
  const pattern = convention.pattern
    .map((p: any, i: number) => (p.optional ? `[-<${p.label.toLowerCase()}>]` : `${i ? "-" : ""}<${p.label.toLowerCase()}>`))
    .join("");
  const example = convention.pattern.map((p: any) => p.part).join("-");
  const envs = convention.environments.map((e: any) => `\`${e.code}\` (${e.meaning})`).join(", ");
  return new Response(`# NameMyAzure

> ${SITE_DESCRIPTION}

NameMyAzure follows the Microsoft Cloud Adoption Framework (CAF). Names use the pattern \`${pattern}\`, for example \`${example}\`. Environment codes: ${envs}. Some resource types don't allow hyphens or have short length limits; the name builder and the naming rules page show the exceptions.

Data comes from Microsoft Learn (CAF abbreviations, naming rules, Azure Backup geo-codes, private endpoint DNS zones), the Azure Naming Tool, aztfmod/azurecaf and the Azure Landing Zone modules. It is a community project by ${AUTHOR.name}, ${AUTHOR.jobTitle}, and not an official Microsoft site. Check critical names against Microsoft Learn.

## Pages

${pages}

## Machine-readable data

- [OpenAPI 3.1 spec](${url("/api/v1/openapi.json")}): describes every endpoint below.
- [Resource types](${url("/api/v1/resource-types.json")}): abbreviation, length and character rules per Azure resource type.
- [CAF abbreviations](${url("/api/v1/caf-abbreviations.json")})
- [Naming rules](${url("/api/v1/naming-rules.json")})
- [Regions](${url("/api/v1/regions.json")}): region codes and Azure Backup geo-codes.
- [Environments](${url("/api/v1/environments.json")})
- [Private DNS zones](${url("/api/v1/private-dns-zones.json")})
- [Convention](${url("/api/v1/convention.json")}): the full naming convention as JSON.
- [Naming data](${url("/api/v1/naming-data.json")}): everything the Bicep and Terraform modules need, in one file.

## Optional

- [Source code and issues](${REPO})
`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
