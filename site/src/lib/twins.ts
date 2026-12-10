import { AI_CLIENTS, MCP_TOOLS_SUMMARY, MCP_URL } from "./ai";
import { CC0_URL, loadAeroPlateauRegion, loadAnchorsFile, loadOrgsFile, REPO_URL, SITE_ORIGIN } from "./data";
import { NAV_LINKS } from "./nav";

export const url = (path: string) => `${SITE_ORIGIN}${path}`;
export const twinPath = (href: string) => `${href}index.md`;

function footer(): string[] {
  return [
    "## Open data",
    "",
    `- [Regions snapshot](${url("/data/cs-regions.json")}): synced Colorado Startups regions data`,
    `- [Corridor anchors](${url("/data/anchors.json")}): aviation, spaceport, defense, and aerospace anchors`,
    `- [Organizations and events](${url("/data/orgs.json")}): startups, resources, and upcoming events`,
    `- [Data index](${url("/data/index.json")}): manifest with SHA-256 checksums`,
    `- [llms.txt](${url("/llms.txt")}): machine-readable site index`,
    "",
    `License: [CC0 1.0](${CC0_URL}) for Aero Plateau files. Colorado Startups open data is CC BY 4.0.`,
    "",
  ];
}

function buildHomeTwin(): string[] {
  const region = loadAeroPlateauRegion();
  const anchors = loadAnchorsFile().anchors;
  return [
    "# Aero Plateau",
    "",
    `> ${region.summary}`,
    "",
    `- Rank: #${region.activity.rank} of ${region.activity.totalRegions} (Activity score ${region.activity.score} as of ${region.activity.asOf})`,
    `- Footprint: ${region.geography.areaSqMi} sq mi, ${region.geography.spanMi} mi span (${region.geography.vsSiliconValley}x Silicon Valley)`,
    `- Core cities: ${region.cities.join(", ")}`,
    `- Nearby communities: ${region.nearby.join(", ")}`,
    `- 4-way counts: ${region.counts.startups} Startups, ${region.counts.investors} Investors, ${region.counts.events} Upcoming Events, ${region.counts.resources} Non-Investor Resources`,
    `- Corridor anchors (${anchors.length}): ${anchors.map((a) => a.name).join(", ")}`,
    "",
    "## Pages",
    "",
    ...NAV_LINKS.map((l) => `- [${l.label}](${url(twinPath(l.href))}): Markdown twin of ${url(l.href)}`),
    "",
    ...footer(),
  ];
}

function buildMapTwin(): string[] {
  const region = loadAeroPlateauRegion();
  const anchors = loadAnchorsFile().anchors;
  return [
    "# Map",
    "",
    `> Corridor map of Aero Plateau (${region.geography.areaSqMi} sq mi, ${region.geography.spanMi} mi span, ${region.geography.vsSiliconValley}x Silicon Valley).`,
    "",
    "## Bounding roads",
    "",
    ...region.geography.roads.map((r) => `- ${r}`),
    "",
    "## Plotted anchors",
    "",
    ...anchors.map((a) => `- **${a.name}** (${a.city}, ${a.location.lat}, ${a.location.lon}): ${a.summary}`),
    "",
    ...footer(),
  ];
}

function buildDirectoryTwin(): string[] {
  const { generated, orgs, events } = loadOrgsFile();
  const anchors = loadAnchorsFile().anchors;
  return [
    "# Directory",
    "",
    "> Verified aerospace anchors, startups, non-investor resources, and dated events snapshot across Aero Plateau.",
    "",
    "## Aerospace and corridor anchors",
    "",
    ...anchors.map((a) => `- [${a.name}](${a.sources[0].url}) (${a.city}): ${a.summary}`),
    "",
    "## Startups",
    "",
    ...orgs.filter((o) => o.category === "startup").map((o) => `- [${o.name}](${o.website}) (${o.city}, ${o.sector ?? "Startup"}): ${o.description}`),
    "",
    "## Non-investor resources",
    "",
    ...orgs.filter((o) => o.category === "resource").map((o) => `- [${o.name}](${o.website}) (${o.city}): ${o.description}`),
    "",
    `## Events snapshot (as of ${generated})`,
    "",
    ...events.map((e) => `- [${e.title}](${e.url}) (${e.city}, ${e.start})`),
    "",
    ...footer(),
  ];
}

function buildSourcesTwin(): string[] {
  const anchors = loadAnchorsFile().anchors;
  return [
    "# Sources",
    "",
    "> Every primary source, open-data feed, and license powering Aero Plateau.",
    "",
    `- [Colorado Startups Regions](https://coloradostartups.org/data/regions.json) (CC BY 4.0)`,
    `- [Source repository](${REPO_URL}) (CC0 1.0)`,
    "",
    "## Anchor sources",
    "",
    ...anchors.flatMap((a) => a.sources.map((s) => `- ${a.name}: [${s.title}](${s.url}) (read ${s.read})`)),
    "",
    ...footer(),
  ];
}

function buildAboutTwin(): string[] {
  const region = loadAeroPlateauRegion();
  return [
    "# About Aero Plateau",
    "",
    `> Built jointly by Colorado Startups and Colorado Compute for Colorado's High Plains aviation and aerospace corridor.`,
    "",
    `Aero Plateau covers ${region.cities.join(", ")} and nearby ${region.nearby.join(", ")}.`,
    "",
    `- Repository: [${REPO_URL}](${REPO_URL})`,
    `- Privacy: No cookies, no third-party analytics tracking.`,
    "",
    ...footer(),
  ];
}

function buildAiTwin(): string[] {
  return [
    "# Connect your AI to Aero Plateau",
    "",
    `> Stateless Streamable HTTP MCP server at ${MCP_URL}. Free, keyless, read-only, 10 tools.`,
    "",
    "## Tools",
    "",
    ...MCP_TOOLS_SUMMARY.map((t) => `- \`${t.name}\`: ${t.description}`),
    "",
    "## Clients",
    "",
    ...AI_CLIENTS.flatMap((c) => [
      `### ${c.name}`,
      "",
      ...(c.command ? ["```bash", c.command, "```", ""] : []),
      ...(c.steps ? c.steps.map((s, i) => `${i + 1}. ${s}`) : []),
      ...(c.configJson ? [`Config (${c.configFilename}):`, "", "```json", c.configJson, "```", ""] : []),
      c.note,
      "",
    ]),
    ...footer(),
  ];
}

export function buildAllTwins(): Map<string, string> {
  const entries: Array<[string, string[]]> = [
    ["/index.md", buildHomeTwin()],
    ["/map/index.md", buildMapTwin()],
    ["/directory/index.md", buildDirectoryTwin()],
    ["/sources/index.md", buildSourcesTwin()],
    ["/about/index.md", buildAboutTwin()],
    ["/ai/index.md", buildAiTwin()],
  ];
  return new Map(entries.map(([k, lines]) => [k, lines.join("\n")]));
}
