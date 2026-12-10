import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { GET as getLlms, llmsTxt } from "../../src/pages/llms.txt";
import { GET as getRobots, ROBOTS } from "../../src/pages/robots.txt";
import { GET as getSecurityTxt, securityTxt } from "../../src/pages/.well-known/security.txt";
import { renderHeadersFile } from "../../worker/security-headers";

const siteDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const repoDir = path.resolve(siteDir, "..");
const readSite = (rel: string) => readFileSync(path.join(siteDir, rel), "utf8");

function walkFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "dist" || entry.name === ".astro" || entry.name === ".git") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else if (/\.(md|astro|ts|js|json|jsonc|css|yml|yaml)$/i.test(entry.name)) out.push(full);
  }
  return out;
}

describe("headers, discovery files, and dash hygiene", () => {
  it("keeps public/_headers in exact parity with worker/security-headers.ts", () => {
    expect(readSite("public/_headers")).toBe(renderHeadersFile());
    expect(readSite("public/_headers")).toContain("https://aero-plateau-site.coloradostartups.workers.dev/*\n  X-Robots-Tag: noindex");
  });

  it("publishes valid RFC 9727 api-catalog, SEP-2127 server-card.json, and ai-catalog.json", () => {
    const apiCatalog = JSON.parse(readSite("public/.well-known/api-catalog"));
    expect(apiCatalog.linkset[0].service[0].href).toBe("https://aeroplateau.co/mcp");

    const serverCard = JSON.parse(readSite("public/.well-known/mcp/server-card.json"));
    expect(serverCard.name).toBe("io.github.Colorado-Startups/aero-plateau");
    expect(serverCard.remotes[0]).toEqual({ type: "streamable-http", url: "https://aeroplateau.co/mcp" });

    const aiCatalog = JSON.parse(readSite("public/.well-known/ai-catalog.json"));
    expect(aiCatalog.entries[0].url).toBe("https://aeroplateau.co/.well-known/mcp/server-card.json");
  });

  it("serves robots.txt, llms.txt, and RFC 9116 security.txt", async () => {
    const robotsRes = await getRobots({} as Parameters<typeof getRobots>[0]);
    expect(await robotsRes.text()).toBe(ROBOTS);
    expect(ROBOTS).toContain("Sitemap: https://aeroplateau.co/sitemap-index.xml");

    const llmsRes = await getLlms({} as Parameters<typeof getLlms>[0]);
    expect(await llmsRes.text()).toBe(llmsTxt());
    expect(llmsTxt()).toContain("https://aeroplateau.co/data/cs-regions.json");
    expect(llmsTxt()).toContain("https://aeroplateau.co/mcp");

    const secTxt = securityTxt(new Date("2026-12-10T00:00:00Z"));
    expect(secTxt).toContain("Canonical: https://aeroplateau.co/.well-known/security.txt");
    const secRes = await getSecurityTxt({} as Parameters<typeof getSecurityTxt>[0]);
    expect(secRes.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
  });

  it("contains zero em dashes or en dashes across repo source and data files", () => {
    const files = [...walkFiles(path.join(repoDir, "data")), ...walkFiles(path.join(siteDir, "src")), ...walkFiles(path.join(siteDir, "public"))];
    expect(files.length).toBeGreaterThan(10);
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      expect(text, `${file} contains em dash`).not.toContain("\u2014");
      expect(text, `${file} contains en dash`).not.toContain("\u2013");
    }
    expect(existsSync(path.join(repoDir, "data/cs-regions.json"))).toBe(true);
  });
});
