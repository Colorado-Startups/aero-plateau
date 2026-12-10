import { describe, expect, it } from "vitest";
import {
  buildDataIndex,
  loadAeroPlateauRegion,
  loadAnchorsFile,
  loadBoundary,
  loadOrgsFile,
  loadRegions,
} from "../../src/lib/data";
import { createCorridorProjection, pointInsidePolygon, polygonPath } from "../../src/lib/map";

describe("Aero Plateau data layer", () => {
  it("reads region metrics dynamically from data/cs-regions.json", () => {
    const regions = loadRegions();
    expect(regions).toHaveLength(6);
    const ap = loadAeroPlateauRegion();
    expect(ap.id).toBe("aero-plateau");
    expect(ap.cities).toEqual(["Centennial", "Lone Tree", "Greenwood Village"]);
    expect(ap.activity.rank).toBe(4);
    expect(ap.activity.totalRegions).toBe(6);
    expect(ap.counts.startups).toBe(6);
    expect(ap.counts.investors).toBe(0);
    expect(ap.counts.resources).toBe(5);
    expect(ap.geography.areaSqMi).toBeGreaterThan(0);
    expect(ap.geography.roads.length).toBeGreaterThan(0);
  });

  it("validates anchors, orgs, events, and SHA-256 data index", () => {
    const anchors = loadAnchorsFile();
    expect(anchors.anchors.length).toBeGreaterThanOrEqual(8);
    const ids = new Set(anchors.anchors.map((a) => a.id));
    expect(ids.has("denver-international-airport")).toBe(true);
    expect(ids.has("colorado-air-and-space-port")).toBe(true);
    expect(ids.has("buckley-space-force-base")).toBe(true);
    expect(ids.has("centennial-airport")).toBe(true);
    expect(ids.has("boom-supersonic")).toBe(true);
    expect(ids.has("united-launch-alliance")).toBe(true);
    expect(ids.has("bye-aerospace")).toBe(true);
    expect(ids.has("true-anomaly")).toBe(true);

    const orgs = loadOrgsFile();
    expect(orgs.orgs.filter((o) => o.category === "startup")).toHaveLength(6);
    expect(orgs.orgs.filter((o) => o.category === "resource")).toHaveLength(5);

    const index = buildDataIndex();
    expect(index.files).toHaveLength(3);
    for (const file of index.files) {
      expect(file.sha256).toMatch(/^[a-f0-9]{64}$/);
      expect(file.bytes).toBeGreaterThan(0);
    }
  });

  it("projects the corridor boundary and tests point-in-polygon accurately", () => {
    const boundary = loadBoundary();
    const anchors = loadAnchorsFile().anchors;
    const proj = createCorridorProjection(boundary, anchors);
    const d = polygonPath(boundary, proj);
    expect(d.startsWith("M")).toBe(true);
    expect(d.endsWith(" Z")).toBe(true);

    const ring = boundary.geometry.coordinates[0];
    // Buckley Space Force Base (-104.7517, 39.7017) is inside the loop; DIA (-104.6737, 39.8561) is north of I-70.
    expect(pointInsidePolygon([-104.7517, 39.7017], ring)).toBe(true);
    expect(pointInsidePolygon([-104.6737, 39.8561], ring)).toBe(false);
  });
});
