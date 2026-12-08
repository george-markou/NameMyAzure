# NameMyAzure

Name Azure resources the Cloud Adoption Framework (CAF) way. NameMyAzure is a free, open-source static site that builds resource names, checks them against Azure's naming rules, and puts the official and community naming lists side by side.

> **Disclaimer.** NameMyAzure is a personal community project. It is **not** an official Microsoft site and is not affiliated with, endorsed by or supported by Microsoft. Azure, Microsoft Learn and related names are trademarks of Microsoft. The data comes from public sources and can lag behind Azure, so check names against [Microsoft Learn](https://learn.microsoft.com/azure/azure-resource-manager/management/resource-name-rules) before you use them in production. The software is provided "as is", without warranty of any kind (see [LICENSE](LICENSE)).

## What's in it

| Page | What it does |
| --- | --- |
| **Name builder** | Pick a resource type, workload, environment and region. You get a name checked against Azure's length and character rules. |
| **Guidelines** | The CAF-based convention: principles, the name pattern, environment and region codes, hierarchy, nested resources, backup policies and exceptions. |
| **Examples** | Every example from the convention, re-checked against the current Azure rules on every build. |
| **Abbreviations** | All official CAF abbreviations next to the Azure Naming Tool short name and the azurecaf (Terraform) slug. |
| **Region codes** | Microsoft has no official region abbreviation list. This page compares the two lists that exist (Azure Naming Tool and Azure Backup geo-codes) and shows which codes the convention uses. |
| **Naming rules** | Length, allowed characters and scope for every resource type, from Microsoft Learn. |
| **Private DNS** | Every private endpoint DNS zone, which ones need a region name or geo-code, and how the Azure Landing Zone (ALZ) Bicep and Terraform lists compare. |
| **Sources** | Where each list lives and when it last changed. |
| **API** | A read-only JSON API under `/api/v1/` with an OpenAPI 3.1 spec and Swagger UI at `/api`. |

## Feedback, bugs and ideas

Issues are welcome. [Open an issue](../../issues/new/choose) and pick the type that fits:

- **Bug report**: something on the site, the API or the IaC modules is broken or looks wrong.
- **Data or naming issue**: a wrong or missing abbreviation, region code, naming rule or private DNS zone.
- **Feature request**: a new page, resource type, option or integration.

Please search [existing issues](../../issues) first. For security problems, don't open a public issue; see [SECURITY.md](SECURITY.md).

Pull requests are welcome too. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Use it from Bicep or Terraform

- `iac/bicep/naming.bicep` exports `name()`, `nameInfo()` and `regionCode()` user-defined functions (Bicep CLI 0.31 or later).
- `iac/terraform/naming` is a module with a `names` map output.

Both read `naming-data.json`, which `npm run build-iac` writes. The Terraform module can read the live API instead if you set `data_url`. Bicep can't make HTTP calls during a deployment, so it always uses the local file. Examples are in `iac/bicep/example.bicep` and `iac/terraform/example/`. The site also serves both modules under `/iac/`.

## Run it locally

Requires Node 20 or later.

```sh
npm ci
npm run dev            # http://localhost:4321
npm run build          # static site in dist/
npm run build:offline  # dist-offline/: plain HTML that opens from disk
```

## Where the data comes from

`npm run fetch-data` downloads the sources below and writes normalized JSON to `src/data/`. It also writes `data-changes.md`, which lists added, removed and changed entries.

| Source | File |
| --- | --- |
| CAF abbreviation recommendations (Microsoft Learn) | `caf-abbreviations.json` |
| Naming rules and restrictions (Microsoft Learn) | `name-rules.json` |
| Azure Backup geo-code mapping (Microsoft Learn) | `regions.json` |
| Azure Naming Tool `resourcetypes.json` and `resourcelocations.json` | `naming-tool-resourcetypes.json`, `regions.json` |
| aztfmod/azurecaf `resourceDefinition.json` | `azurecaf.json` |
| Private endpoint private DNS zone values (Microsoft Learn) | `private-dns-zones.json` |
| ALZ / AVM private-link-private-dns-zones (Bicep and Terraform) | `alz-private-dns-zones.json` |

The Microsoft Learn pages are read from their Markdown source in the MicrosoftDocs GitHub repos rather than scraped from HTML. The script refuses to write anything if a source looks truncated.

`npm run check-examples` checks every example in `src/data/convention.json` against the fetched rules, and checks that the convention's abbreviations and region codes still exist upstream. Add `--strict` to make it fail on any problem.

`src/data/convention.json` holds the convention itself and is maintained by hand. `fetch-data` never overwrites it.

## Hosting

The site is fully static and runs on Cloudflare Workers static assets (see `wrangler.jsonc`). There is no server code, database or user data.

## License and author

[MIT](LICENSE) © 2026 George Markou, [Microsoft MVP (Azure Hybrid & Migration)](https://mvp.microsoft.com/en-US/MVP/profile/2c9695a8-d1c4-4a8d-b0f3-8a20955fedbd).

[LinkedIn](https://www.linkedin.com/in/george-markou-06111617/) · [GitHub](https://github.com/george-markou) · [YouTube: Cloud Technology Tuesdays](https://www.youtube.com/@cloudtechnologytuesdays3876)
