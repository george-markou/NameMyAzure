// Serves the Bicep and Terraform modules from iac/ so people can download them from the site.
import type { APIRoute } from "astro";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = join(process.cwd(), "iac");
const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
export const getStaticPaths = () => walk(root).filter((f) => !/\.terraform|\.tfstate|\.lock/.test(f)).map((f) => ({ params: { file: relative(root, f).split("\\").join("/") }, props: { f } }));
export const GET: APIRoute = ({ props }) => new Response(readFileSync(props.f as string, "utf8"), { headers: { "content-type": "text/plain; charset=utf-8" } });
