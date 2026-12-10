import type { APIRoute } from "astro";
import { CC0_URL, loadAeroPlateauRegion, REPO_URL, SITE_ORIGIN } from "../lib/data";
import { NAV_LINKS } from "../lib/nav";
import { twinPath, url } from "../lib/twins";

export function llmsTxt(): string {
  const region = loadAeroPlateauRegion();
  const lines = [
    "# Aero Plateau",
    "",
    `> ${region.summary} Rank #${region.activity.rank} of ${region.activity.totalRegions}, ${region.geography.areaSqMi} sq mi, core cities: ${region.cities.join(", ")}.`,
    "",
    "## Pages",
    "",
    `- [Home](${url("/index.md")}): Markdown twin of ${SITE_ORIGIN}/`,
    ...NAV_LINKS.map((l) => `- [${l.label}](${url(twinPath(l.href))}): Markdown twin of ${url(l.href)}`),
    "",
    "## Open data",
    "",
    `- [cs-regions.json](${url("/data/cs-regions.json")}): application/json, synced Colorado Startups 6-region data`,
    `- [anchors.json](${url("/data/anchors.json")}): application/json, aviation, spaceport, defense, and aerospace anchors`,
    `- [orgs.json](${url("/data/orgs.json")}): application/json, startups, resources, and events in Aero Plateau`,
    `- [index.json](${url("/data/index.json")}): application/json, data manifest and SHA-256 checksums`,
    "",
    "## Tools and discovery",
    "",
    `- [MCP server](${url("/mcp")}): stateless Streamable HTTP MCP server with 10 read-only tools`,
    `- [Server Card](${url("/.well-known/mcp/server-card.json")}): SEP-2127 MCP server card`,
    `- [API catalog](${url("/.well-known/api-catalog")}): RFC 9727 linkset`,
    `- [AI catalog](${url("/.well-known/ai-catalog.json")}): AI discovery catalog`,
    "",
    "## Optional",
    "",
    `- [Source repository](${REPO_URL}): source code and data workflows`,
    `- [CC0 1.0](${CC0_URL}): public domain dedication for Aero Plateau files`,
    "",
  ];
  return lines.join("\n");
}

export const GET: APIRoute = () =>
  new Response(llmsTxt(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
