import { openapi } from "../../../lib/openapi.mjs";
const out = (x: unknown) => new Response(JSON.stringify(x, null, 1), { headers: { "content-type": "application/json" } });
const server = (process.env.SITE_URL ?? "") + (process.env.BASE_PATH ?? "").replace(/\/$/, "") || "/";
export const GET = () => out(openapi(server));
