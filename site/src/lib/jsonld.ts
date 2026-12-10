import { CC0_URL, loadAeroPlateauRegion, REPO_URL, SITE_ORIGIN } from "./data";

export type JsonLdNode = Record<string, unknown>;

const abs = (path: string) => new URL(path, SITE_ORIGIN).href;

export const ORG_ID = `${SITE_ORIGIN}/#org`;
export const WEBSITE_ID = `${SITE_ORIGIN}/#website`;
export const PLACE_ID = `${SITE_ORIGIN}/#region`;

export function siteJsonLd(): JsonLdNode[] {
  const region = loadAeroPlateauRegion();
  return [
    {
      "@type": "WebSite",
      "@id": WEBSITE_ID,
      name: "Aero Plateau",
      url: abs("/"),
      description: region.summary,
      inLanguage: "en",
      publisher: { "@id": ORG_ID },
      creator: [
        { "@type": "Organization", name: "Colorado Startups", url: "https://coloradostartups.org" },
        { "@type": "Organization", name: "Colorado Compute", url: "https://coloradoai.us" },
      ],
      license: CC0_URL,
    },
    {
      "@type": "Organization",
      "@id": ORG_ID,
      name: "Aero Plateau",
      url: abs("/"),
      description: region.summary,
      logo: abs("/art/aero-plateau-512.png"),
      image: abs("/art/aero-plateau.jpg"),
      areaServed: { "@id": PLACE_ID },
      sameAs: [REPO_URL, "https://coloradostartups.org/regions/aero-plateau/"],
    },
    {
      "@type": "Place",
      "@id": PLACE_ID,
      name: "Aero Plateau",
      description: region.summary,
      address: { "@type": "PostalAddress", addressRegion: "CO", addressCountry: "US" },
      containsPlace: region.cities.map((name) => ({ "@type": "City", name })),
    },
  ];
}

export function dataCatalogJsonLd(): JsonLdNode {
  return {
    "@type": "DataCatalog",
    "@id": abs("/data/#catalog"),
    name: "Aero Plateau Open Data",
    url: abs("/sources/"),
    license: CC0_URL,
    publisher: { "@id": ORG_ID },
    dataset: [
      { "@type": "Dataset", name: "Colorado Startups Regions", url: abs("/data/cs-regions.json"), license: "https://creativecommons.org/licenses/by/4.0/" },
      { "@type": "Dataset", name: "Aero Plateau Corridor Anchors", url: abs("/data/anchors.json"), license: CC0_URL },
      { "@type": "Dataset", name: "Aero Plateau Organizations and Events", url: abs("/data/orgs.json"), license: "https://creativecommons.org/licenses/by/4.0/" },
      { "@type": "Dataset", name: "Aero Plateau Data Index", url: abs("/data/index.json"), license: CC0_URL },
    ],
  };
}

export function serializeJsonLd(nodes: JsonLdNode[]): string {
  return JSON.stringify({ "@context": "https://schema.org", "@graph": nodes }).replaceAll("<", "\\u003c");
}
