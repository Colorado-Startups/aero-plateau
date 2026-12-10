import { createHash } from "node:crypto";
import { z } from "zod";
import csRegionsRaw from "../../../data/cs-regions.json?raw";
import anchorsRaw from "../../../data/anchors.json?raw";
import orgsRaw from "../../../data/orgs.json?raw";
import boundaryRaw from "../../../data/region-boundary.json?raw";

export const SITE_ORIGIN = "https://aeroplateau.co";
export const REPO_URL = "https://github.com/Colorado-Startups/aero-plateau";
export const BOARD_URL = "https://github.com/orgs/Colorado-Startups/projects/25";
export const CS_REGIONS_SOURCE_URL = "https://coloradostartups.org/data/regions.json";
export const CC0_URL = "https://creativecommons.org/publicdomain/zero/1.0/";
export const CC_BY_4_URL = "https://creativecommons.org/licenses/by/4.0/";

export const CsRegionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  summary: z.string().min(1),
  url: z.string().min(1),
  cities: z.array(z.string().min(1)).min(1),
  nearby: z.array(z.string().min(1)).default([]),
  resources: z.array(z.string().min(1)).default([]),
  siteUrl: z.url().optional(),
  repoUrl: z.url().optional(),
  boardUrl: z.url().optional(),
  mcpUrl: z.url().optional(),
  counts: z.object({
    startups: z.number().int().nonnegative(),
    investors: z.number().int().nonnegative(),
    events: z.number().int().nonnegative(),
    resources: z.number().int().nonnegative(),
  }),
  activity: z.object({
    score: z.number().int().nonnegative(),
    rank: z.number().int().positive(),
    totalRegions: z.number().int().positive(),
    formula: z.string().min(1),
    asOf: z.string().min(1),
  }),
  geography: z.object({
    areaSqMi: z.number().positive(),
    spanMi: z.number().positive(),
    vsSiliconValley: z.number().positive(),
    roads: z.array(z.string().min(1)).min(1),
  }),
});

export type CsRegion = z.infer<typeof CsRegionSchema>;

export const SourceRefSchema = z.object({
  title: z.string().min(1),
  url: z.url(),
  read: z.string().min(1),
});

export const AnchorSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  kind: z.enum(["airport-gateway", "spaceport", "defense-space", "airport-hub", "aerospace-company", "front-range-peer"]),
  city: z.string().min(1),
  corridorRole: z.string().min(1),
  insideBoundary: z.boolean(),
  summary: z.string().min(1),
  location: z.object({
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
    precision: z.string().min(1),
  }),
  sources: z.array(SourceRefSchema).min(1),
});

export type Anchor = z.infer<typeof AnchorSchema>;

export const AnchorsFileSchema = z.object({
  generated: z.string().min(1),
  region: z.literal("aero-plateau"),
  license: z.url(),
  anchors: z.array(AnchorSchema).min(1),
});

export const OrgSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  category: z.enum(["startup", "resource"]),
  city: z.string().min(1),
  sector: z.string().optional(),
  foundedYear: z.number().int().optional(),
  groups: z.array(z.string()).optional(),
  stage: z.string().optional(),
  substage: z.string().optional(),
  resourceType: z.string().optional(),
  website: z.url(),
  description: z.string().min(1),
  sources: z.array(z.url()).min(1),
});

export type Org = z.infer<typeof OrgSchema>;

export const EventSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  start: z.string().min(1),
  end: z.string().min(1),
  city: z.string().min(1),
  location: z.string().min(1),
  inPerson: z.boolean(),
  url: z.url(),
  source: z.url(),
});

export type CorridorEvent = z.infer<typeof EventSchema>;

export const OrgsFileSchema = z.object({
  generated: z.string().min(1),
  region: z.literal("aero-plateau"),
  sourceAttribution: z.object({
    provider: z.string().min(1),
    url: z.url(),
    license: z.url(),
  }),
  orgs: z.array(OrgSchema).min(1),
  events: z.array(EventSchema).default([]),
});

export const BoundaryPointSchema = z.object({
  name: z.string().min(1),
  lon: z.number(),
  lat: z.number(),
});

export const BoundaryFileSchema = z.object({
  id: z.literal("aero-plateau"),
  name: z.string().min(1),
  cityPoints: z.array(BoundaryPointSchema).min(1),
  townPoints: z.array(BoundaryPointSchema).default([]),
  geometry: z.object({
    type: z.literal("Polygon"),
    coordinates: z.array(z.array(z.tuple([z.number(), z.number()]))).min(1),
  }),
  method: z.string().min(1),
  note: z.string().min(1),
  sourceUrl: z.url(),
});

export type BoundaryFile = z.infer<typeof BoundaryFileSchema>;

export function loadRegionsRaw(): string {
  return csRegionsRaw;
}

export function loadAnchorsRaw(): string {
  return anchorsRaw;
}

export function loadOrgsRaw(): string {
  return orgsRaw;
}

export function loadBoundaryRaw(): string {
  return boundaryRaw;
}

export function loadRegions(): CsRegion[] {
  const parsed = JSON.parse(loadRegionsRaw()) as unknown;
  const list = Array.isArray(parsed) ? parsed : (parsed as { regions?: unknown }).regions;
  return z.array(CsRegionSchema).min(1).parse(list);
}

export function loadAeroPlateauRegion(): CsRegion {
  const regions = loadRegions();
  const found = regions.find((r) => r.id === "aero-plateau");
  if (!found) throw new Error("aero-plateau missing from data/cs-regions.json");
  return found;
}

export function loadAnchorsFile() {
  return AnchorsFileSchema.parse(JSON.parse(loadAnchorsRaw()));
}

export function loadOrgsFile() {
  return OrgsFileSchema.parse(JSON.parse(loadOrgsRaw()));
}

export function loadBoundary(): BoundaryFile {
  return BoundaryFileSchema.parse(JSON.parse(loadBoundaryRaw()));
}

export interface DataIndexEntry {
  path: string;
  url: string;
  mediaType: string;
  bytes: number;
  sha256: string;
  description: string;
}

export function buildDataIndex() {
  const region = loadAeroPlateauRegion();
  const anchors = loadAnchorsFile();
  const orgs = loadOrgsFile();
  const files: Array<{ path: string; raw: string; description: string }> = [
    {
      path: "/data/cs-regions.json",
      raw: loadRegionsRaw(),
      description: "Colorado Startups six-region dataset synced from coloradostartups.org/data/regions.json",
    },
    {
      path: "/data/anchors.json",
      raw: loadAnchorsRaw(),
      description: "Verified aviation, spaceport, defense, and aerospace company anchors along the Aero Plateau corridor",
    },
    {
      path: "/data/orgs.json",
      raw: loadOrgsRaw(),
      description: "Aero Plateau startups, non-investor resources, and upcoming events from Colorado Startups open data",
    },
  ];
  const entries: DataIndexEntry[] = files.map((f) => ({
    path: f.path,
    url: `${SITE_ORIGIN}${f.path}`,
    mediaType: "application/json",
    bytes: Buffer.byteLength(f.raw, "utf8"),
    sha256: createHash("sha256").update(f.raw, "utf8").digest("hex"),
    description: f.description,
  }));
  return {
    generated: anchors.generated,
    region: region.id,
    rank: `#${region.activity.rank} of ${region.activity.totalRegions}`,
    counts: region.counts,
    geography: region.geography,
    countsSummary: {
      regions: loadRegions().length,
      anchors: anchors.anchors.length,
      orgs: orgs.orgs.length,
      events: orgs.events.length,
    },
    license: CC0_URL,
    upstreamAttribution: orgs.sourceAttribution,
    files: entries,
  };
}
