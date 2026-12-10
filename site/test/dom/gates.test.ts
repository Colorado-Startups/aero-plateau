// @vitest-environment jsdom
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const SITE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const DIST_DIR = path.join(SITE_DIR, "dist");
const ORIGIN = "https://aeroplateau.co";
const WORDS_LIMIT = 50;
const WEIGHT_LIMIT = 1600 * 1024;

function walkHtml(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return walkHtml(full);
    return entry.name.endsWith(".html") ? [full] : [];
  });
}

function builtPages() {
  return walkHtml(DIST_DIR)
    .map((file) => {
      const rel = path.relative(DIST_DIR, file).split(path.sep).join("/");
      const route = rel === "index.html" ? "/" : rel.endsWith("/index.html") ? `/${rel.slice(0, -10)}` : `/${rel}`;
      return { route, html: readFileSync(file, "utf8") };
    })
    .sort((a, b) => a.route.localeCompare(b.route));
}

const parse = (html: string) => new DOMParser().parseFromString(html, "text/html");

function internalRefs(html: string, route: string): string[] {
  const doc = parse(html);
  const raw: string[] = [];
  for (const el of doc.querySelectorAll("[href], [src]")) {
    for (const attr of ["href", "src"]) {
      const v = el.getAttribute(attr)?.trim();
      if (v) raw.push(v);
    }
  }
  const base = new URL(route, ORIGIN);
  return [
    ...new Set(
      raw
        .filter((r) => !r.startsWith("#") && !/^[a-z][a-z0-9+.-]*:/i.test(r) && !r.startsWith("//"))
        .map((r) => decodeURIComponent(new URL(r, base).pathname)),
    ),
  ];
}

function resolveRef(ref: string, exists: (rel: string) => boolean): string | null {
  const rel = ref.replace(/^\//, "");
  const candidates = ref.endsWith("/") ? [`${rel}index.html`] : [rel, `${rel}/index.html`, `${rel}.html`];
  return candidates.find((c) => c && exists(c)) ?? null;
}

function wordsBeforeAction(html: string): number {
  const main = parse(html).querySelector("main");
  if (!main) return 999;
  let words = 0;
  const skip = new Set(["SCRIPT", "STYLE", "TEMPLATE", "NOSCRIPT"]);
  const action = "a[href], button, input:not([type='hidden']), select, textarea";
  const walk = (node: Node): boolean => {
    if (node.nodeType === 3) {
      words += (node.textContent ?? "").split(/\s+/).filter(Boolean).length;
      return false;
    }
    if (node.nodeType !== 1) return false;
    const el = node as Element;
    if (el.matches(action)) return true;
    if (skip.has(el.tagName) || el.hasAttribute("hidden") || el.getAttribute("aria-hidden") === "true") return false;
    return Array.from(el.childNodes).some(walk);
  };
  Array.from(main.childNodes).some(walk);
  return words;
}

const ready = existsSync(DIST_DIR);

describe.skipIf(!ready)("DOM gates on built pages", () => {
  const pages = ready ? builtPages() : [];
  const exists = (rel: string) => existsSync(path.join(DIST_DIR, rel)) && statSync(path.join(DIST_DIR, rel)).isFile();
  const size = (rel: string) => statSync(path.join(DIST_DIR, rel)).size;

  it("builds all expected routes and static discovery files", () => {
    expect(pages.map((p) => p.route)).toEqual(
      expect.arrayContaining(["/", "/map/", "/directory/", "/sources/", "/about/", "/ai/", "/404.html"]),
    );
    for (const rel of [
      "llms.txt",
      "index.md",
      "robots.txt",
      "sitemap-index.xml",
      ".well-known/api-catalog",
      ".well-known/mcp/server-card.json",
      ".well-known/ai-catalog.json",
      "data/cs-regions.json",
      "data/anchors.json",
      "data/orgs.json",
      "data/index.json",
    ]) {
      expect(exists(rel), `${rel} should exist in dist/`).toBe(true);
    }
  });

  it.each(pages.map((p) => [p.route, p] as const))("%s passes DOM, CSP, link, image, and weight gates", (route, { html }) => {
    const doc = parse(html);
    expect(doc.documentElement.getAttribute("lang")).toBe("en");
    expect(doc.querySelectorAll("h1")).toHaveLength(1);
    const titles = Array.from(doc.querySelectorAll("title")).filter((t) => !t.closest("svg"));
    expect(titles).toHaveLength(1);
    expect(doc.querySelector("meta[name='description']")?.getAttribute("content")?.trim()).toBeTruthy();
    expect(doc.querySelector("link[rel='canonical']")?.getAttribute("href")).toMatch(/^https:\/\/aeroplateau\.co\//);
    expect(wordsBeforeAction(html)).toBeLessThanOrEqual(WORDS_LIMIT);

    const inlineScripts = Array.from(doc.querySelectorAll("script:not([src])")).filter((s) => {
      const t = (s.getAttribute("type") ?? "").toLowerCase();
      return (t === "" || t === "module" || t === "text/javascript" || t === "application/javascript") && s.textContent?.trim();
    });
    expect(inlineScripts).toEqual([]);

    for (const img of doc.querySelectorAll("img")) {
      expect(img.hasAttribute("alt")).toBe(true);
      expect(img.hasAttribute("width")).toBe(true);
      expect(img.hasAttribute("height")).toBe(true);
    }

    const broken = internalRefs(html, route).filter((r) => resolveRef(r, exists) === null);
    expect(broken).toEqual([]);

    const weightFiles = internalRefs(html, route)
      .map((r) => resolveRef(r, exists))
      .filter((f): f is string => f !== null && /\.(css|m?js|png|jpe?g|webp|svg|ico)$/i.test(f));
    const totalBytes = Buffer.byteLength(html) + [...new Set(weightFiles)].reduce((sum, f) => sum + size(f), 0);
    expect(totalBytes).toBeLessThanOrEqual(WEIGHT_LIMIT);
  });

  it("renders dynamic cs-regions.json counts, rank, and verified anchors on /", () => {
    const homeHtml = pages.find((p) => p.route === "/")?.html ?? "";
    expect(homeHtml).toContain("Rank #4 of 6");
    expect(homeHtml).toContain("96 sq mi");
    expect(homeHtml).toContain("1.01x Silicon Valley");
    expect(homeHtml).toContain("Centennial, Lone Tree, Greenwood Village");
    expect(homeHtml).toContain("Denver International Airport (DIA)");
    expect(homeHtml).toContain("Colorado Air and Space Port");
    expect(homeHtml).toContain("Buckley Space Force Base");
    expect(homeHtml).toContain("Centennial Airport (APA)");
    expect(homeHtml).toContain("Boom Supersonic");
    expect(homeHtml).toContain("United Launch Alliance (ULA)");
  });

  it("renders 7 AI apps with Antigravity config and 10 tools on /ai/", () => {
    const aiHtml = pages.find((p) => p.route === "/ai/")?.html ?? "";
    const doc = parse(aiHtml);
    expect(doc.querySelectorAll("[data-client]")).toHaveLength(7);
    expect(aiHtml).toContain("~/.gemini/config/mcp_config.json");
    expect(aiHtml).toContain("~/.config/devin/mcp_config.json");
    expect(aiHtml).toContain("serverUrl");
    expect(aiHtml).toContain("agy mcp add --type http aero-plateau https://aeroplateau.co/mcp");
    expect(aiHtml).toContain("region_overview");
    expect(aiHtml).toContain("data_sources");
  });
});
