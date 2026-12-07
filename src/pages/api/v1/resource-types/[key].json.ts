import type { APIRoute } from "astro";
import { resourceTypes } from "../../../../lib/api.mjs";
const out = (x: unknown) => new Response(JSON.stringify(x, null, 1), { headers: { "content-type": "application/json" } });
export const getStaticPaths = () => Object.entries(resourceTypes()).map(([key, t]) => ({ params: { key }, props: { t } }));
export const GET: APIRoute = ({ props }) => out(props.t);
