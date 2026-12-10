import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it } from "vitest";
import worker, { resetOpenDataCache, type Assets } from "../../worker/mcp";

const DIST_DATA_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../dist/data");

const mockAssets: Assets = {
  async fetch(req: Request): Promise<Response> {
    const pathname = new URL(req.url).pathname;
    const filename = pathname.replace(/^\/data\//, "");
    const target = path.join(DIST_DATA_DIR, filename);
    if (!existsSync(target)) return new Response("Not found", { status: 404 });
    return new Response(readFileSync(target, "utf8"), {
      status: 200,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  },
};

const HEADERS = {
  "Content-Type": "application/json",
  Accept: "application/json, text/event-stream",
};

function rpc(method: string, params: unknown = {}, id = 1): string {
  return JSON.stringify({ jsonrpc: "2.0", id, method, params });
}

async function rpcJson(res: Response): Promise<any> {
  const text = await res.text();
  if (res.headers.get("Content-Type")?.includes("text/event-stream")) {
    const line = text.split("\n").find((l) => l.startsWith("data: "));
    return JSON.parse(line!.slice(6));
  }
  return JSON.parse(text);
}

describe("Aero Plateau /mcp Worker", () => {
  beforeEach(() => {
    resetOpenDataCache();
  });

  it("handles initialize and lists 10 read-only tools", async () => {
    const initRes = await worker.fetch(
      new Request("https://aeroplateau.co/mcp", {
        method: "POST",
        headers: HEADERS,
        body: rpc("initialize", {
          protocolVersion: "2026-07-28",
          capabilities: {},
          clientInfo: { name: "vitest", version: "1.0.0" },
        }),
      }),
      { ASSETS: mockAssets },
    );
    expect(initRes.status).toBe(200);
    const initBody = await rpcJson(initRes);
    expect(initBody.result.serverInfo.name).toBe("aero-plateau");
    expect(initRes.headers.get("Content-Security-Policy")).toContain("default-src 'self'");
    expect(initRes.headers.get("Strict-Transport-Security")).toBe("max-age=31536000; includeSubDomains");
    expect(initRes.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(initRes.headers.get("X-Robots-Tag")).toBeNull();

    const listRes = await worker.fetch(
      new Request("https://aeroplateau.co/mcp", {
        method: "POST",
        headers: HEADERS,
        body: rpc("tools/list"),
      }),
      { ASSETS: mockAssets },
    );
    expect(listRes.status).toBe(200);
    const listBody = await rpcJson(listRes);
    const tools = listBody.result.tools as Array<{
      name: string;
      inputSchema: { dependentRequired?: Record<string, string[]> };
      annotations: { readOnlyHint: boolean };
    }>;
    expect(tools.map((t) => t.name).sort()).toEqual([
      "check_corridor_boundary",
      "corridor_cities",
      "data_sources",
      "get_anchor",
      "get_org",
      "list_anchors",
      "list_events",
      "region_overview",
      "regions_ranking",
      "search_orgs",
    ]);
    for (const tool of tools) {
      expect(tool.annotations.readOnlyHint).toBe(true);
    }
    const boundaryTool = tools.find((t) => t.name === "check_corridor_boundary");
    expect(boundaryTool?.inputSchema.dependentRequired).toEqual({
      lat: ["lon"],
      lon: ["lat"],
    });
  });

  it("executes all 10 tools against built /data/*.json", async () => {
    const calls: Array<[string, Record<string, unknown>, (data: any) => void]> = [
      ["region_overview", {}, (d) => expect(d.rankBadge).toBe("#4 of 6")],
      ["regions_ranking", {}, (d) => expect(d.total).toBe(6)],
      ["search_orgs", { query: "True Anomaly" }, (d) => expect(d.orgs[0].id).toBe("true-anomaly")],
      ["get_org", { id: "true-anomaly" }, (d) => expect(d.name).toBe("True Anomaly")],
      ["list_anchors", { city: "Centennial" }, (d) => expect(d.total).toBeGreaterThanOrEqual(4)],
      ["get_anchor", { id: "boom-supersonic" }, (d) => expect(d.name).toBe("Boom Supersonic")],
      ["corridor_cities", {}, (d) => expect(d.coreCities.map((c: any) => c.name)).toEqual(["Centennial", "Lone Tree", "Greenwood Village"])],
      ["check_corridor_boundary", { lat: 39.7017, lon: -104.7517 }, (d) => expect(d.insideLoop).toBe(true)],
      ["list_events", {}, (d) => expect(d.total).toBeGreaterThanOrEqual(1)],
      ["data_sources", {}, (d) => expect(d.discovery.serverCard).toBe("https://aeroplateau.co/.well-known/mcp/server-card.json")],
    ];

    for (const [name, args, check] of calls) {
      const res = await worker.fetch(
        new Request("https://aeroplateau.co/mcp", {
          method: "POST",
          headers: HEADERS,
          body: rpc("tools/call", { name, arguments: args }),
        }),
        { ASSETS: mockAssets },
      );
      expect(res.status).toBe(200);
      const body = await rpcJson(res);
      expect(body.result.isError).toBeFalsy();
      check(JSON.parse(body.result.content[0].text));
    }
  });

  it("enforces GET 303/405, Origin 403, Host 403, and X-Robots-Tag ONLY on *.workers.dev", async () => {
    const htmlGet = await worker.fetch(
      new Request("https://aeroplateau.co/mcp", { method: "GET", headers: { Accept: "text/html" } }),
      { ASSETS: mockAssets },
    );
    expect(htmlGet.status).toBe(303);
    expect(htmlGet.headers.get("Location")).toBe("/ai/");
    expect(htmlGet.headers.get("X-Robots-Tag")).toBeNull();

    const nonHtmlGet = await worker.fetch(
      new Request("https://aeroplateau.co/mcp", { method: "GET", headers: { Accept: "application/json" } }),
      { ASSETS: mockAssets },
    );
    expect(nonHtmlGet.status).toBe(405);
    expect(nonHtmlGet.headers.get("Allow")).toBe("POST");

    const badOrigin = await worker.fetch(
      new Request("https://aeroplateau.co/mcp", {
        method: "POST",
        headers: { ...HEADERS, Origin: "https://evil.example" },
        body: rpc("tools/list"),
      }),
      { ASSETS: mockAssets },
    );
    expect(badOrigin.status).toBe(403);
    expect(badOrigin.headers.get("Content-Security-Policy")).toContain("default-src 'self'");

    const badHost = await worker.fetch(
      new Request("https://evil.example/mcp", {
        method: "POST",
        headers: HEADERS,
        body: rpc("tools/list"),
      }),
      { ASSETS: mockAssets },
    );
    expect(badHost.status).toBe(403);

    const workersDev = await worker.fetch(
      new Request("https://aero-plateau-site.coloradostartups.workers.dev/mcp", {
        method: "POST",
        headers: HEADERS,
        body: rpc("tools/list"),
      }),
      { ASSETS: mockAssets },
    );
    expect(workersDev.status).toBe(200);
    expect(workersDev.headers.get("X-Robots-Tag")).toBe("noindex");
    expect(workersDev.headers.get("X-Frame-Options")).toBe("DENY");
  });

  it("recovers cleanly when a cold asset load fails and filters expired events", async () => {
    let failFirst = true;
    const flakyAssets: Assets = {
      async fetch(req: Request): Promise<Response> {
        if (failFirst) {
          failFirst = false;
          return new Response("boom", { status: 503 });
        }
        return mockAssets.fetch(req);
      },
    };

    const first = await worker.fetch(
      new Request("https://aeroplateau.co/mcp", {
        method: "POST",
        headers: HEADERS,
        body: rpc("tools/call", { name: "region_overview", arguments: {} }),
      }),
      { ASSETS: flakyAssets },
    );
    expect(first.status).toBe(503);
    const firstBody = await first.json();
    expect(firstBody.error.code).toBe(-32603);

    const second = await worker.fetch(
      new Request("https://aeroplateau.co/mcp", {
        method: "POST",
        headers: HEADERS,
        body: rpc("tools/call", { name: "region_overview", arguments: {} }),
      }),
      { ASSETS: flakyAssets },
    );
    expect(second.status).toBe(200);
    expect(JSON.parse((await rpcJson(second)).result.content[0].text).rankBadge).toBe("#4 of 6");

    const unpaired = await worker.fetch(
      new Request("https://aeroplateau.co/mcp", {
        method: "POST",
        headers: HEADERS,
        body: rpc("tools/call", { name: "check_corridor_boundary", arguments: { lat: 39.7 } }),
      }),
      { ASSETS: mockAssets },
    );
    expect(unpaired.status).toBe(200);
    const unpairedResult = (await rpcJson(unpaired)).result;
    expect(unpairedResult.isError).toBe(true);
    expect(unpairedResult.content[0].text).toContain("Provide both lat and lon together.");

    const pastOnlyAssets: Assets = {
      async fetch(req: Request): Promise<Response> {
        const res = await mockAssets.fetch(req);
        if (new URL(req.url).pathname === "/data/orgs.json") {
          const payload = await res.json();
          payload.events.push({
            id: "past-event",
            title: "Past Meetup",
            start: "2020-01-01T18:00:00-07:00",
            end: "2020-01-01T20:00:00-07:00",
            city: "Centennial",
            location: "Centennial",
            inPerson: true,
            url: "https://example.org/",
            source: "https://example.org/",
          });
          return new Response(JSON.stringify(payload), { status: 200 });
        }
        return res;
      },
    };
    resetOpenDataCache();
    const upcomingRes = await worker.fetch(
      new Request("https://aeroplateau.co/mcp", {
        method: "POST",
        headers: HEADERS,
        body: rpc("tools/call", { name: "list_events", arguments: {} }),
      }),
      { ASSETS: pastOnlyAssets },
    );
    const upcomingData = JSON.parse((await rpcJson(upcomingRes)).result.content[0].text);
    expect(upcomingData.events.some((e: any) => e.id === "past-event")).toBe(false);
  });

  it("rejects malformed JSON with 400 and oversized bodies with 413", async () => {
    const badJson = await worker.fetch(
      new Request("https://aeroplateau.co/mcp", { method: "POST", headers: HEADERS, body: "{" }),
      { ASSETS: mockAssets },
    );
    expect(badJson.status).toBe(400);

    const tooBig = await worker.fetch(
      new Request("https://aeroplateau.co/mcp", { method: "POST", headers: HEADERS, body: "x".repeat(65 * 1024) }),
      { ASSETS: mockAssets },
    );
    expect(tooBig.status).toBe(413);
  });
});
