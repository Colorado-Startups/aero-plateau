import type { APIRoute } from "astro";
import { loadAnchorsRaw } from "../../lib/data";

export const GET: APIRoute = () =>
  new Response(loadAnchorsRaw(), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
