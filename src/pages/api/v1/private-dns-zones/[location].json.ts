import type { APIRoute } from "astro";
import regions from "../../../../data/regions.json";
import { zonesForRegion } from "../../../../lib/dns.mjs";
const out = (x: unknown) => new Response(JSON.stringify(x, null, 1), { headers: { "content-type": "application/json" } });
export const getStaticPaths = () => regions.map((r) => ({ params: { location: r.armName } }));
export const GET: APIRoute = ({ params }) => out(zonesForRegion(params.location!));
