import type { APIRoute } from "astro";
import { loadOrgsRaw } from "../../lib/data";

export const GET: APIRoute = () =>
  new Response(loadOrgsRaw(), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
