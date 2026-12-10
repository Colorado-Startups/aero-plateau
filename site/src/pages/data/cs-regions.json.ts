import type { APIRoute } from "astro";
import { loadRegionsRaw } from "../../lib/data";

export const GET: APIRoute = () =>
  new Response(loadRegionsRaw(), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
