import type { APIRoute } from "astro";
import { REPO_URL, SITE_ORIGIN } from "../../lib/data";

const DAY_MS = 86_400_000;

export function securityTxt(built: Date): string {
  const expires = new Date((Math.floor(built.getTime() / DAY_MS) + 364) * DAY_MS).toISOString();
  return [
    "# RFC 9116",
    `Contact: ${REPO_URL}/security/advisories/new`,
    `Expires: ${expires}`,
    "Preferred-Languages: en",
    `Canonical: ${SITE_ORIGIN}/.well-known/security.txt`,
    `Policy: ${REPO_URL}/blob/main/SECURITY.md`,
    "",
  ].join("\n");
}

export const GET: APIRoute = () =>
  new Response(securityTxt(new Date()), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
