// /mcp: Aero Plateau's keyless, read-only MCP server (Stateless 2026 Streamable HTTP).
// wrangler.jsonc runs this Worker first only for /mcp; all other routes serve free static assets.
import {
  createMcpHandler,
  localhostAllowedHostnames,
  McpServer,
  originValidationResponse,
} from "@modelcontextprotocol/server";
import * as z from "zod";
import regionBoundary from "../../data/region-boundary.json";
import type { Anchor, CorridorEvent, CsRegion, Org } from "../src/lib/data";
import { applySecurityHeaders } from "./security-headers";

const SITE_HOSTS = ["aeroplateau.co", "www.aeroplateau.co"] as const;
const MAX_LIMIT = 50;
const READ_ONLY = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
} as const;

export interface Assets {
  fetch(request: Request): Promise<Response>;
}

export interface Env {
  ASSETS?: Assets;
}

export interface OpenData {
  regions: CsRegion[];
  anchors: Anchor[];
  orgs: Org[];
  events: CorridorEvent[];
  index: unknown;
}

const EMPTY_DATA: OpenData = {
  regions: [],
  anchors: [],
  orgs: [],
  events: [],
  index: null,
};

let cachedData: OpenData | null = null;

async function fetchJsonAsset(assets: Assets, path: string): Promise<any> {
  const res = await assets.fetch(new Request(`https://assets.invalid/data/${path}`));
  if (!res.ok) throw new Error(`/data/${path}: HTTP ${res.status}`);
  return res.json();
}

export async function loadOpenData(assets: Assets | undefined): Promise<OpenData> {
  if (!assets) return EMPTY_DATA;
  if (cachedData) return cachedData;
  try {
    const [regionsPayload, anchorsPayload, orgsPayload, indexPayload] = await Promise.all([
      fetchJsonAsset(assets, "cs-regions.json"),
      fetchJsonAsset(assets, "anchors.json"),
      fetchJsonAsset(assets, "orgs.json"),
      fetchJsonAsset(assets, "index.json"),
    ]);
    const regions = Array.isArray(regionsPayload) ? regionsPayload : regionsPayload.regions;
    if (!Array.isArray(regions) || !Array.isArray(anchorsPayload?.anchors) || !Array.isArray(orgsPayload?.orgs)) {
      throw new Error("/data/: unexpected payload shape");
    }
    const loaded: OpenData = {
      regions,
      anchors: anchorsPayload.anchors,
      orgs: orgsPayload.orgs,
      events: Array.isArray(orgsPayload.events) ? orgsPayload.events : [],
      index: indexPayload,
    };
    cachedData = loaded;
    return loaded;
  } catch (err: unknown) {
    console.error(JSON.stringify({ msg: "mcp: open data load failed", err: String(err) }));
    return EMPTY_DATA;
  }
}

export function resetOpenDataCache(): void {
  cachedData = null;
}

function words(input: string): string[] {
  return input.toLowerCase().normalize("NFKC").match(/[\p{L}\p{N}]{2,}/gu) ?? [];
}

function insidePolygon([lon, lat]: [number, number], ring: readonly number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const hit = yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (hit) inside = !inside;
  }
  return inside;
}

const ok = (payload: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(payload) }],
});

const notFound = (entity: string, searchTool: string) => ({
  ...ok({ error: `No ${entity} found with that id. Use ${searchTool} to list available records.` }),
  isError: true,
});

const INSTRUCTIONS = [
  "Aero Plateau (aeroplateau.co) covers Colorado's High Plains aviation and aerospace corridor from DIA and Colorado Air and Space Port through Buckley Space Force Base to Centennial Airport.",
  "This server is keyless, stateless, and read-only. It provides 10 tools over Aero Plateau open data under CC0 1.0 and Colorado Startups open data under CC BY 4.0.",
  "Region rank, area, cities, and 4-way counts are read dynamically from /data/cs-regions.json.",
].join(" ");

const limitSchema = z
  .int()
  .min(1)
  .max(MAX_LIMIT)
  .optional()
  .describe(`Maximum records to return (1 to ${MAX_LIMIT}; default 20)`);

const slugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100);

export function buildServer(data: OpenData): McpServer {
  const server = new McpServer(
    { name: "aero-plateau", title: "Aero Plateau", version: "1.0.0" },
    { instructions: INSTRUCTIONS, capabilities: { tools: { listChanged: false } } },
  );

  // 1. region_overview
  server.registerTool(
    "region_overview",
    {
      title: "Aero Plateau region overview",
      description: "Dynamic Aero Plateau stats from cs-regions.json: rank, activity score, 4-way counts, areaSqMi, spanMi, cities, nearby towns, and bounding roads.",
      inputSchema: z.object({}),
      annotations: READ_ONLY,
    },
    async () => {
      const region = data.regions.find((r) => r.id === "aero-plateau");
      if (!region) return notFound("region", "regions_ranking");
      return ok({
        ...region,
        rankBadge: `#${region.activity.rank} of ${region.activity.totalRegions}`,
        sourceUrl: "https://aeroplateau.co/data/cs-regions.json",
      });
    },
  );

  // 2. regions_ranking
  server.registerTool(
    "regions_ranking",
    {
      title: "Colorado Startups regions ranking",
      description: "All 6 Colorado Startups regions ranked #1 to #6 by activity score from cs-regions.json.",
      inputSchema: z.object({}),
      annotations: READ_ONLY,
    },
    async () => {
      const ranked = [...data.regions]
        .sort((a, b) => a.activity.rank - b.activity.rank)
        .map((r) => ({
          id: r.id,
          name: r.name,
          rank: r.activity.rank,
          totalRegions: r.activity.totalRegions,
          score: r.activity.score,
          counts: r.counts,
          areaSqMi: r.geography.areaSqMi,
          cities: r.cities,
          siteUrl: r.siteUrl ?? `https://coloradostartups.org${r.url}`,
        }));
      return ok({ total: ranked.length, regions: ranked });
    },
  );

  // 3. search_orgs
  server.registerTool(
    "search_orgs",
    {
      title: "Search Aero Plateau organizations",
      description: "Search Aero Plateau startups and non-investor resources from Colorado Startups open data by keyword, category, and city.",
      inputSchema: z.object({
        query: z.string().max(200).optional().describe("Keywords to match in name, sector, city, or description"),
        category: z.enum(["startup", "resource"]).optional().describe("Filter to startup or resource"),
        city: z.string().max(80).optional().describe("City name such as Centennial, Watkins, Englewood, Greenwood Village, or Parker"),
        limit: limitSchema,
      }),
      annotations: READ_ONLY,
    },
    async ({ query, category, city, limit }) => {
      const q = [...new Set(words(query ?? ""))];
      const cityLower = city?.trim().toLowerCase();
      const hits = data.orgs
        .filter((o) => (!category || o.category === category) && (!cityLower || o.city.toLowerCase() === cityLower))
        .map((o) => {
          const hay = words(`${o.name} ${o.city} ${o.sector ?? ""} ${o.resourceType ?? ""} ${o.description}`);
          const score = q.filter((w) => hay.some((token) => token.startsWith(w))).length;
          return { o, score };
        })
        .filter((h) => q.length === 0 || h.score > 0)
        .sort((a, b) => b.score - a.score || a.o.name.localeCompare(b.o.name));
      return ok({
        total: hits.length,
        orgs: hits.slice(0, limit ?? 20).map((h) => h.o),
      });
    },
  );

  // 4. get_org
  server.registerTool(
    "get_org",
    {
      title: "Get one Aero Plateau organization",
      description: "Return full record and primary source URLs for one startup or resource in Aero Plateau by id.",
      inputSchema: z.object({
        id: slugSchema.describe("Organization slug such as 'true-anomaly' or 'centennial-airport'"),
      }),
      annotations: READ_ONLY,
    },
    async ({ id }) => {
      const org = data.orgs.find((o) => o.id === id);
      return org ? ok(org) : notFound("organization", "search_orgs");
    },
  );

  // 5. list_anchors
  server.registerTool(
    "list_anchors",
    {
      title: "List Aero Plateau corridor anchors",
      description: "List verified aviation, spaceport, defense, and aerospace company anchors along the Aero Plateau corridor.",
      inputSchema: z.object({
        kind: z
          .enum(["airport-gateway", "spaceport", "defense-space", "airport-hub", "aerospace-company", "front-range-peer"])
          .optional()
          .describe("Anchor category filter"),
        city: z.string().max(80).optional().describe("Filter by city such as Centennial, Aurora, Watkins, Denver, or Louisville"),
        limit: limitSchema,
      }),
      annotations: READ_ONLY,
    },
    async ({ kind, city, limit }) => {
      const cityLower = city?.trim().toLowerCase();
      const rows = data.anchors.filter(
        (a) => (!kind || a.kind === kind) && (!cityLower || a.city.toLowerCase() === cityLower),
      );
      return ok({
        total: rows.length,
        anchors: rows.slice(0, limit ?? 20),
      });
    },
  );

  // 6. get_anchor
  server.registerTool(
    "get_anchor",
    {
      title: "Get one corridor anchor",
      description: "Return full verified details, coordinates, and primary sources for one Aero Plateau anchor by id.",
      inputSchema: z.object({
        id: slugSchema.describe("Anchor slug such as 'boom-supersonic', 'united-launch-alliance', 'buckley-space-force-base'"),
      }),
      annotations: READ_ONLY,
    },
    async ({ id }) => {
      const anchor = data.anchors.find((a) => a.id === id);
      return anchor ? ok(anchor) : notFound("anchor", "list_anchors");
    },
  );

  // 7. corridor_cities
  server.registerTool(
    "corridor_cities",
    {
      title: "Aero Plateau core and nearby cities",
      description: "List core cities and nearby communities in Aero Plateau from cs-regions.json with anchor and organization counts per city.",
      inputSchema: z.object({}),
      annotations: READ_ONLY,
    },
    async () => {
      const region = data.regions.find((r) => r.id === "aero-plateau");
      if (!region) return notFound("region", "regions_ranking");
      const countFor = (city: string) => ({
        orgs: data.orgs.filter((o) => o.city.toLowerCase() === city.toLowerCase()).length,
        anchors: data.anchors.filter((a) => a.city.toLowerCase() === city.toLowerCase()).length,
      });
      return ok({
        coreCities: region.cities.map((name) => ({ name, ...countFor(name) })),
        nearbyCommunities: region.nearby.map((name) => ({ name, ...countFor(name) })),
      });
    },
  );

  // 8. check_corridor_boundary
  server.registerTool(
    "check_corridor_boundary",
    {
      title: "Check Aero Plateau boundary loop",
      description: "Return the named bounding roads and geography stats from cs-regions.json. Optionally pass lat and lon to test if a coordinate is inside the loop.",
      inputSchema: z.object({
        lat: z.number().min(-90).max(90).optional(),
        lon: z.number().min(-180).max(180).optional(),
      }),
      annotations: READ_ONLY,
    },
    async ({ lat, lon }) => {
      const region = data.regions.find((r) => r.id === "aero-plateau");
      const ring = regionBoundary.geometry.coordinates[0] ?? [];
      const pointCheck =
        lat !== undefined && lon !== undefined ? { insideLoop: insidePolygon([lon, lat], ring), query: { lat, lon } } : {};
      return ok({
        region: "aero-plateau",
        geography: region?.geography ?? null,
        method: regionBoundary.method,
        note: regionBoundary.note,
        ...pointCheck,
      });
    },
  );

  // 9. list_events
  server.registerTool(
    "list_events",
    {
      title: "List Aero Plateau upcoming events",
      description: "List non-expired startup and community events in Aero Plateau from Colorado Startups open data.",
      inputSchema: z.object({
        from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe("Earliest date YYYY-MM-DD"),
        to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe("Latest date YYYY-MM-DD"),
        includePast: z.boolean().optional().describe("Include events whose end timestamp has already passed (default false)"),
      }),
      annotations: READ_ONLY,
    },
    async ({ from, to, includePast }) => {
      const nowMs = Date.now();
      const filtered = data.events.filter((ev) => {
        const endMs = Date.parse(ev.end);
        if (!includePast && Number.isFinite(endMs) && endMs <= nowMs) return false;
        const day = ev.start.slice(0, 10);
        if (from && day < from) return false;
        if (to && day > to) return false;
        return true;
      });
      return ok({ total: filtered.length, events: filtered });
    },
  );

  // 10. data_sources
  server.registerTool(
    "data_sources",
    {
      title: "Aero Plateau open data sources and manifest",
      description: "Return the open data file manifest, SHA-256 checksums, discovery endpoints, and license attribution.",
      inputSchema: z.object({}),
      annotations: READ_ONLY,
    },
    async () =>
      ok({
        manifest: data.index,
        discovery: {
          llmsTxt: "https://aeroplateau.co/llms.txt",
          apiCatalog: "https://aeroplateau.co/.well-known/api-catalog",
          serverCard: "https://aeroplateau.co/.well-known/mcp/server-card.json",
          aiCatalog: "https://aeroplateau.co/.well-known/ai-catalog.json",
        },
        licenses: {
          site: "https://creativecommons.org/publicdomain/zero/1.0/",
          coloradoStartupsOpenData: "https://creativecommons.org/licenses/by/4.0/",
        },
      }),
  );

  return server;
}

function finalize(response: Response, hostname: string): Response {
  const headers = new Headers(response.headers);
  applySecurityHeaders(headers, hostname);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();

    if (url.pathname !== "/mcp") {
      if (!env.ASSETS) {
        return finalize(new Response("Not found", { status: 404 }), host);
      }
      return finalize(await env.ASSETS.fetch(request), host);
    }

    const allowedHosts = [...SITE_HOSTS, ...localhostAllowedHostnames()];
    if (!allowedHosts.includes(host) && !host.endsWith(".workers.dev")) {
      return finalize(
        Response.json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Host not allowed" } }, { status: 403 }),
        host,
      );
    }

    const rejected = originValidationResponse(request, [...SITE_HOSTS, host]);
    if (rejected) return finalize(rejected, host);

    if (request.method === "GET") {
      const accept = request.headers.get("Accept") ?? "";
      if (accept.includes("text/html")) {
        return finalize(new Response(null, { status: 303, headers: { Location: "/ai/" } }), host);
      }
      return finalize(new Response(null, { status: 405, headers: { Allow: "POST" } }), host);
    }

    try {
      const data = await loadOpenData(env.ASSETS);
      const res = await createMcpHandler(() => buildServer(data), {
        legacy: "stateless",
        responseMode: "json",
        maxRequestBodySize: 64 * 1024,
        onerror: (err) => console.error(JSON.stringify({ msg: "mcp error", err: err.message })),
      }).fetch(request);
      return finalize(res, host);
    } catch (err) {
      console.error(JSON.stringify({ msg: "mcp failed", err: String(err) }));
      return finalize(
        Response.json({ jsonrpc: "2.0", id: null, error: { code: -32603, message: "unavailable" } }, { status: 503 }),
        host,
      );
    }
  },
};
