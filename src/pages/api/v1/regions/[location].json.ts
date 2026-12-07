import type { APIRoute } from "astro";
import { regionCodes } from "../../../../lib/api.mjs";
const out = (x: unknown) => new Response(JSON.stringify(x, null, 1), { headers: { "content-type": "application/json" } });
export const getStaticPaths = () => Object.entries(regionCodes()).map(([location, r]) => ({ params: { location }, props: { r } }));
export const GET: APIRoute = ({ props }) => out(props.r);
