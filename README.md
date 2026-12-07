# NameMyAzure

A static Astro site that helps people name Azure resources:

- **Name builder** (home page): pick a resource type, workload, environment and region; get a name checked against Azure's length and character rules.
- **Guidelines**: the CAF-based convention from the "Azure Naming Convention" deck (principles, pattern, environment and region codes, hierarchy, nested resources, backup policies, exceptions, governance).
- **Examples**: every example from the convention, re-checked against the current rules on every build.
- **Abbreviations**: all official CAF abbreviations next to the Azure Naming Tool short name and the azurecaf (Terraform) slug.
- **Region codes**: Azure Naming Tool codes vs Azure Backup geo-codes, with the convention's codes and where they come from.
- **Naming rules**: length, characters and scope per resource type from Microsoft Learn.
- **Private DNS zones**: every private endpoint zone from Microsoft Learn, which ones need `{regionName}` (ARM name) or `{regionCode}` (Azure Backup geo-code), and how the ALZ Bicep/Terraform zone lists compare.
- **Sources**: where each list lives and when it was last fetched.
- **API**: read-only JSON API under `/api/v1/` with an OpenAPI 3.1 spec (`/api/v1/openapi.json`) and Swagger UI at `/api`.

## Bicep and Terraform modules

`iac/bicep/naming.bicep` exports `name()`, `nameInfo()` and `regionCode()` user-defined functions (Bicep CLI 0.31+).
`iac/terraform/naming` is a module with a `names` map output. Both read `naming-data.json` (written by `npm run build-iac`,
which `npm run fetch-data` runs too); the Terraform module can read the live API instead with `data_url`.
Bicep can't call HTTP during a deployment, so it always uses the local file. Both are served from the site under `/iac/`.

## Run it

```sh
npm ci
npm run dev            # http://localhost:4321
npm run build          # static site in dist/ (serve over HTTP)
npm run build:offline  # dist-offline/: plain HTML that opens from disk
```

Node 20 or later.

## Data pipeline

`npm run fetch-data` downloads the sources and writes normalized JSON to `src/data/`:

| Source | File | Fetched from |
| --- | --- | --- |
| CAF abbreviation recommendations (Microsoft Learn) | `caf-abbreviations.json` | MicrosoftDocs/cloud-adoption-framework (Markdown source of the Learn page) |
| Naming rules and restrictions (Microsoft Learn) | `name-rules.json` | MicrosoftDocs/azure-docs |
| Azure Backup geo-code mapping (Microsoft Learn) | `regions.json` | MicrosoftDocs/azure-docs |
| Azure Naming Tool `resourcetypes.json` | `naming-tool-resourcetypes.json` | Azure/AzureNamingTool |
| Azure Naming Tool `resourcelocations.json` | `regions.json` | Azure/AzureNamingTool |
| aztfmod/azurecaf `resourceDefinition.json` | `azurecaf.json` | aztfmod/terraform-provider-azurecaf |
| Private endpoint private DNS zone values (Microsoft Learn) | `private-dns-zones.json` | MicrosoftDocs/azure-docs |
| ALZ / AVM private-link-private-dns-zones (Bicep) | `alz-private-dns-zones.json` | Azure/bicep-registry-modules |
| ALZ / AVM private-link-private-dns-zones (Terraform) | `alz-private-dns-zones.json` | Azure/terraform-azurerm-avm-ptn-network-private-link-private-dns-zones |

The Learn pages are read from their Markdown source on GitHub rather than scraped from HTML, which is far more stable.
The script refuses to write if a source looks truncated, and writes `data-changes.md` listing added, removed and changed entries.

`npm run check-examples` checks every example in `src/data/convention.json` against the fetched rules, and checks that the
convention's abbreviations and region codes still exist upstream. Add `--strict` to make it fail the build.

`src/data/convention.json` is hand-maintained (the deck's content). The pipeline never overwrites it.

### GitHub Actions

- `.github/workflows/refresh-data.yml`: every Monday (and on demand) fetches the data, runs the checks and a build, and opens or updates a pull request `Refresh Azure naming data` with the change summary. Needs *Settings → Actions → General → Allow GitHub Actions to create pull requests*.
- `.github/workflows/deploy.yml`: builds and tests every push and pull request; pushes to `main` are published to **Cloudflare Pages** with Wrangler. Pull requests never see the Cloudflare secrets.
- `.github/dependabot.yml`: weekly updates for the pinned actions and npm packages.

### Cloudflare Pages setup (one time)

1. In Cloudflare, create a Pages project with **Direct Upload** (not Git-connected; GitHub Actions does the upload), e.g. `namemyazure`.
2. Create an API token with only **Account → Cloudflare Pages → Edit**.
3. In GitHub, *Settings → Secrets and variables → Actions*: secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`; variables `CF_PAGES_PROJECT` (project name) and optionally `SITE_URL` (your custom domain, used in the OpenAPI spec).
4. Push to `main`.
5. Add the custom domain (e.g. `namemyazure.com`) under the Pages project's *Custom domains*, then set `SITE_URL` to it.

Static files on Cloudflare Pages are free with no request or bandwidth limit, so the site and the JSON API scale without throttling.
`dist/_headers` sets the security headers (CSP, HSTS, nosniff, frame denial) and CORS/caching for `/api/v1/*`.

## Security

See [SECURITY.md](SECURITY.md).
