import type { APIRoute } from "astro";

// Search engines and AI assistants are welcome: the content is public and MIT licensed.
export const GET: APIRoute = ({ site }) => {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  return new Response(`User-agent: *
Content-Signal: search=yes, ai-input=yes, ai-train=yes
Allow: /

Sitemap: ${new URL(`${base}/sitemap.xml`, site).href}
`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
