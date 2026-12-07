import c from "../../../data/name-rules.json";
const out = (x: unknown) => new Response(JSON.stringify(x, null, 1), { headers: { "content-type": "application/json" } });
export const GET = () => out(c);
