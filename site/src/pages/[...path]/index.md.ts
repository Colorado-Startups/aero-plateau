import type { APIRoute } from "astro";
import { buildAllTwins } from "../../lib/twins";

const param = (path: string) => path.replace(/^\/|\/?index\.md$/g, "") || undefined;

export const getStaticPaths = () =>
  [...buildAllTwins().keys()].map((path) => ({ params: { path: param(path) } }));

export const GET: APIRoute = ({ params }) => {
  const key = `/${params.path ? `${params.path}/` : ""}index.md`;
  const body = buildAllTwins().get(key);
  if (!body) return new Response("Not found", { status: 404 });
  return new Response(body, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
};
