import { namingData } from "../../../lib/api.mjs";
const out = (x: unknown) => new Response(JSON.stringify(x, null, 1), { headers: { "content-type": "application/json" } });
export const GET = () => out(namingData().environments);
