import c from "../../../data/caf-abbreviations.json";
const out = (x: unknown) => new Response(JSON.stringify(x, null, 1), { headers: { "content-type": "application/json" } });
export const GET = () => out(c);
