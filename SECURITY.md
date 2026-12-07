# Security notes

The site is fully static: no server code, no database, no user input that reaches a server, no cookies, no secrets in the code.

## Site
- **Content-Security-Policy** on every page (meta tag) and as a real header on Cloudflare (`dist/_headers`): `default-src 'none'`, scripts only from the site itself or inline scripts allowed by SHA-256 hash (no `unsafe-inline`, no `eval`), no third-party hosts, `frame-ancestors 'none'`, `base-uri`/`form-action`/`object-src` locked. Generated at build by `scripts/add-csp.mjs`.
- Other headers on Cloudflare: HSTS, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`.
- Upstream text is rendered through Astro's automatic escaping. Data embedded for the browser is in `<script type="application/json">` with `<`, `>` and `&` escaped (`src/lib/safe-json.mjs`), and the name builder builds its messages with `textContent`, never `innerHTML`.
- No third-party scripts, fonts or analytics. Swagger UI is bundled from npm, its call to the public swagger.io validator is turned off, and "Try it out" only allows GET.

## API
- Static JSON files, GET only, no parameters reach any code, no authentication needed because all data is public.
- `Access-Control-Allow-Origin: *` on `/api/v1/*` and `/iac/*` so Terraform, scripts and other sites can read it; nothing private is served.

## Pipeline
- Actions are pinned to full commit SHAs; Dependabot keeps them current.
- Workflows default to no token permissions; each job asks only for what it needs (`contents: read` to build; `contents`/`pull-requests: write` only for the refresh PR; Cloudflare secrets only in the deploy job on `main`, never on pull requests).
- `actions/checkout` runs with `persist-credentials: false`; `npm ci --ignore-scripts` skips install scripts; `npm audit` fails the build on high-severity issues in runtime dependencies.
- The fetch script only downloads from `raw.githubusercontent.com`, caps response size, refuses to write if a source looks truncated, and only ever writes JSON data. Upstream changes arrive as a pull request for a person to review; nothing goes live without a merge.

## IaC modules
- The Bicep module reads a local JSON file at compile time; no network access during deployment.
- The Terraform module uses the bundled file by default. If `data_url` is set it must be `https://`, and the plan fails if the response isn't valid naming data. Pin to your own copy of the site if you don't want a third party to influence names.

## What would need a real server
Nothing today. A per-request name generator (POST with parameters) or usage analytics would need Cloudflare Workers / Pages Functions; the Workers free plan allows 100,000 requests a day.
