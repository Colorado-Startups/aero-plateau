import type { APIRoute } from "astro";

export const ROBOTS = [
  "User-agent: *",
  "Content-Signal: search=yes, ai-input=yes, ai-train=yes",
  "Allow: /",
  "",
  "Sitemap: https://aeroplateau.co/sitemap-index.xml",
  "",
].join("\n");

export const GET: APIRoute = () =>
  new Response(ROBOTS, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
