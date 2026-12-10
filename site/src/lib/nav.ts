export interface NavLink {
  href: string;
  label: string;
}

export const NAV_LINKS: readonly NavLink[] = [
  { href: "/map/", label: "Map" },
  { href: "/directory/", label: "Directory" },
  { href: "/sources/", label: "Sources" },
  { href: "/about/", label: "About" },
  { href: "/ai/", label: "AI / MCP" },
];
