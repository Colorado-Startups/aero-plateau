import type { APIRoute } from "astro";
import { buildDataIndex } from "../../lib/data";

export const GET: APIRoute = () =>
  new Response(JSON.stringify(buildDataIndex(), null, 2) + "\n", {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
