import type { Anchor, BoundaryFile, BoundaryPointSchema } from "./data";
import type { z } from "zod";

type BoundaryPoint = z.infer<typeof BoundaryPointSchema>;

export interface ProjectedPoint {
  x: number;
  y: number;
}

export interface MapProjection {
  width: number;
  height: number;
  project: (lon: number, lat: number) => ProjectedPoint;
}

export function createCorridorProjection(
  boundary: BoundaryFile,
  anchors: readonly Anchor[],
  width = 880,
  height = 520,
  pad = 44,
): MapProjection {
  const ring = boundary.geometry.coordinates[0] ?? [];
  const lons: number[] = [];
  const lats: number[] = [];
  for (const [lon, lat] of ring) {
    lons.push(lon);
    lats.push(lat);
  }
  for (const pt of [...boundary.cityPoints, ...boundary.townPoints]) {
    lons.push(pt.lon);
    lats.push(pt.lat);
  }
  for (const a of anchors) {
    if (a.kind !== "front-range-peer") {
      lons.push(a.location.lon);
      lats.push(a.location.lat);
    }
  }

  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);

  const lonSpan = Math.max(0.01, maxLon - minLon);
  const latSpan = Math.max(0.01, maxLat - minLat);
  const midLatRad = ((minLat + maxLat) / 2) * (Math.PI / 180);
  const cosLat = Math.cos(midLatRad);

  const innerW = width - pad * 2;
  const innerH = height - pad * 2;
  const scaleX = innerW / (lonSpan * cosLat);
  const scaleY = innerH / latSpan;
  const scale = Math.min(scaleX, scaleY);

  const drawnW = lonSpan * cosLat * scale;
  const drawnH = latSpan * scale;
  const offsetX = (width - drawnW) / 2;
  const offsetY = (height - drawnH) / 2;

  return {
    width,
    height,
    project(lon: number, lat: number): ProjectedPoint {
      const x = offsetX + (lon - minLon) * cosLat * scale;
      const y = offsetY + (maxLat - lat) * scale;
      return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
    },
  };
}

export function polygonPath(boundary: BoundaryFile, proj: MapProjection): string {
  const ring = boundary.geometry.coordinates[0] ?? [];
  if (ring.length === 0) return "";
  return (
    ring
      .map(([lon, lat], i) => {
        const { x, y } = proj.project(lon, lat);
        return `${i === 0 ? "M" : "L"}${x} ${y}`;
      })
      .join(" ") + " Z"
  );
}

export function pointInsidePolygon([lon, lat]: [number, number], ring: readonly (readonly number[])[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const intersect = yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function plotCities(points: readonly BoundaryPoint[], proj: MapProjection) {
  return points.map((p) => ({ ...p, ...proj.project(p.lon, p.lat) }));
}
