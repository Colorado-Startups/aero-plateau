import { SITE_ORIGIN } from "./data";

export const MCP_SERVER_ID = "aero-plateau";
export const MCP_URL = `${SITE_ORIGIN}/mcp`;

export interface AiClientCard {
  id: string;
  name: string;
  effort: "One command" | "Guided setup";
  command?: string;
  steps?: readonly string[];
  configFilename?: string;
  configJson?: string;
  note: string;
  docsUrl: string;
}

export const AI_CLIENTS: readonly AiClientCard[] = [
  {
    id: "antigravity",
    name: "Google Antigravity & Gemini",
    effort: "One command",
    command: `agy mcp add --type http ${MCP_SERVER_ID} ${MCP_URL}`,
    configFilename: "~/.gemini/config/mcp_config.json",
    configJson: JSON.stringify(
      {
        mcpServers: {
          [MCP_SERVER_ID]: {
            serverUrl: MCP_URL,
          },
        },
      },
      null,
      2,
    ),
    note: `Antigravity reads ~/.gemini/config/mcp_config.json with "serverUrl". Gemini CLI also works via: gemini mcp add -t http ${MCP_SERVER_ID} ${MCP_URL}`,
    docsUrl: "https://github.com/google-gemini/gemini-cli/blob/main/docs/tools/mcp-server.md",
  },
  {
    id: "claude",
    name: "Claude (Web & Desktop)",
    effort: "Guided setup",
    steps: [
      "Open Customize > Connectors > + Add > Add custom connector",
      "Name it Aero Plateau and paste https://aeroplateau.co/mcp",
      "Authentication: No sign in, then click Add",
    ],
    note: "Custom connectors work in both claude.ai and Claude Desktop without an API key.",
    docsUrl: "https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp",
  },
  {
    id: "claude-code",
    name: "Claude Code",
    effort: "One command",
    command: `claude mcp add --transport http ${MCP_SERVER_ID} ${MCP_URL}`,
    note: "Adds Aero Plateau as a keyless read-only Streamable HTTP server.",
    docsUrl: "https://code.claude.com/docs/en/mcp",
  },
  {
    id: "opencode",
    name: "OpenCode",
    effort: "One command",
    command: `opencode mcp add ${MCP_SERVER_ID} --url ${MCP_URL}`,
    configFilename: "opencode.json",
    configJson: JSON.stringify(
      {
        $schema: "https://opencode.ai/config.json",
        mcp: {
          servers: {
            [MCP_SERVER_ID]: {
              type: "remote",
              url: MCP_URL,
              oauth: false,
            },
          },
        },
      },
      null,
      2,
    ),
    note: "Supports open-weight and frontier models in OpenCode CLI and Desktop.",
    docsUrl: "https://opencode.ai/docs/mcp-servers",
  },
  {
    id: "devin",
    name: "Devin Desktop",
    effort: "One command",
    command: `devin mcp add -s user ${MCP_SERVER_ID} ${MCP_URL}`,
    configFilename: "~/.config/devin/mcp_config.json",
    configJson: JSON.stringify(
      {
        mcpServers: {
          [MCP_SERVER_ID]: {
            url: MCP_URL,
            transport: "http",
          },
        },
      },
      null,
      2,
    ),
    note: "Works in Devin Desktop and Devin CLI with zero authentication.",
    docsUrl: "https://docs.devin.ai",
  },
  {
    id: "zed",
    name: "Zed Desktop",
    effort: "Guided setup",
    steps: [
      "Open Settings > AI > MCP Servers",
      "Click Add Server > Add Remote Server",
      "Name it aero-plateau and paste https://aeroplateau.co/mcp",
    ],
    configFilename: "settings.json",
    configJson: JSON.stringify(
      {
        context_servers: {
          [MCP_SERVER_ID]: {
            url: MCP_URL,
          },
        },
      },
      null,
      2,
    ),
    note: "Zed stores remote Streamable HTTP MCP servers under context_servers.",
    docsUrl: "https://zed.dev/docs/ai/mcp",
  },
  {
    id: "copilot",
    name: "Copilot Desktop",
    effort: "Guided setup",
    steps: [
      "Open Chat > Customizations > MCP Servers",
      "Click Add Server and choose HTTP (Streamable HTTP)",
      "Paste https://aeroplateau.co/mcp and save to Global or workspace config",
    ],
    configFilename: ".mcp.json",
    configJson: JSON.stringify(
      {
        mcpServers: {
          [MCP_SERVER_ID]: {
            type: "http",
            url: MCP_URL,
            tools: ["*"],
          },
        },
      },
      null,
      2,
    ),
    note: "Works in VS Code Copilot Chat and GitHub Copilot CLI.",
    docsUrl: "https://code.visualstudio.com/docs/agents/reference/mcp-configuration",
  },
];

export const MCP_TOOLS_SUMMARY: ReadonlyArray<{ name: string; description: string }> = [
  { name: "region_overview", description: "Dynamic Aero Plateau stats, rank, area, cities, and 4-way counts from cs-regions.json." },
  { name: "regions_ranking", description: "All 6 Colorado Startups regions ranked #1 to #6 by activity score." },
  { name: "search_orgs", description: "Search startups and non-investor resources in Aero Plateau by keyword, category, or city." },
  { name: "get_org", description: "Full record and primary sources for one Aero Plateau organization by id." },
  { name: "list_anchors", description: "List airports, spaceports, defense bases, and aerospace anchors along the corridor." },
  { name: "get_anchor", description: "Full verified record and primary source citations for one corridor anchor by id." },
  { name: "corridor_cities", description: "Core cities and nearby communities with organization and anchor counts per city." },
  { name: "check_corridor_boundary", description: "Bounding road loop and point-in-polygon check for a lat/lon coordinate." },
  { name: "list_events", description: "Upcoming Aero Plateau startup events filtered by optional date range." },
  { name: "data_sources", description: "Open data file manifest, SHA-256 checksums, licenses, and upstream attribution." },
];
