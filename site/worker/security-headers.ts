// Single source of truth for Aero Plateau HTTP security headers.
// Both site/worker/mcp.ts and site/public/_headers use this exact header set.

export const CSP_DIRECTIVES: readonly string[] = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
];

export const CSP_VALUE = CSP_DIRECTIVES.join("; ");

export const SECURITY_HEADERS: ReadonlyArray<readonly [string, string]> = [
  ["Content-Security-Policy", CSP_VALUE],
  ["Strict-Transport-Security", "max-age=31536000; includeSubDomains"],
  ["X-Content-Type-Options", "nosniff"],
  ["X-Frame-Options", "DENY"],
  ["Referrer-Policy", "strict-origin-when-cross-origin"],
  ["Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()"],
  ["Cross-Origin-Opener-Policy", "same-origin"],
  ["Cross-Origin-Resource-Policy", "cross-origin"],
  ["Content-Signal", "search=yes, ai-input=yes, ai-train=yes"],
];

export function applySecurityHeaders(headers: Headers, hostname?: string): Headers {
  for (const [name, value] of SECURITY_HEADERS) {
    headers.set(name, value);
  }
  if (hostname && hostname.toLowerCase().endsWith(".workers.dev")) {
    headers.set("X-Robots-Tag", "noindex");
  } else {
    headers.delete("X-Robots-Tag");
  }
  return headers;
}

const DISCOVERY_CORS: ReadonlyArray<readonly [string, string]> = [
  ["Access-Control-Allow-Origin", "*"],
  ["Access-Control-Allow-Methods", "GET, HEAD, OPTIONS"],
  ["Access-Control-Expose-Headers", "ETag"],
  ["Cache-Control", "public, max-age=3600"],
];

export const PATH_HEADERS: ReadonlyArray<readonly [string, ReadonlyArray<readonly [string, string]>]> = [
  ["https://aero-plateau-site.coloradostartups.workers.dev/*", [["X-Robots-Tag", "noindex"]]],
  ["/data/*", [["Access-Control-Allow-Origin", "*"]]],
  ["/*.geojson", [["Content-Type", "application/geo+json; charset=utf-8"]]],
  ["/*.md", [["Content-Type", "text/markdown; charset=utf-8"]]],
  [
    "/.well-known/api-catalog",
    [
      ["Content-Type", 'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"'],
      ...DISCOVERY_CORS,
    ],
  ],
  [
    "/.well-known/mcp/server-card.json",
    [["Content-Type", "application/mcp-server-card+json; charset=utf-8"], ...DISCOVERY_CORS],
  ],
  [
    "/.well-known/ai-catalog.json",
    [["Content-Type", "application/ai-catalog+json; charset=utf-8"], ...DISCOVERY_CORS],
  ],
  ["/.well-known/security.txt", [["Content-Type", "text/plain; charset=utf-8"]]],
];

export function renderHeadersFile(): string {
  const lines = [
    "# Generated from site/worker/security-headers.ts; test/unit/headers.test.ts enforces parity.",
    "/*",
  ];
  for (const [name, value] of SECURITY_HEADERS) {
    lines.push(`  ${name}: ${value}`);
  }
  for (const [path, headers] of PATH_HEADERS) {
    lines.push(path);
    for (const [name, value] of headers) {
      lines.push(`  ${name}: ${value}`);
    }
  }
  return `${lines.join("\n")}\n`;
}
