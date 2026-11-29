import { createFileRoute } from "@tanstack/react-router";
import { breadcrumb, jsonLdScript, SITE } from "@/lib/seo";
import { PageGateauxCategorie } from "@/components/gateaux/PageGateaux";

// Page construite comme la Pâtisserie Tunisienne : contenu réglé dans l'admin (Gâteaux).
export const Route = createFileRoute("/gateaux/gateaux-de-voyage")({
  head: () => ({
    meta: [
      { title: "Gâteaux de voyage | Ö' Sweets Pâtisserie" },
      {
        name: "description",
        content:
          "Cakes, quatre-quarts, brownies et russe pistache — des gâteaux de voyage qui se conservent et se partagent. Expédition possible.",
      },
      { property: "og:title", content: "Gâteaux de voyage | Ö' Sweets" },
      {
        property: "og:description",
        content: "Cakes, quatre-quarts, brownies, russe pistache — Ö' Sweets.",
      },
      { property: "og:url", content: `${SITE.url}/gateaux/gateaux-de-voyage` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: `${SITE.url}/gateaux/gateaux-de-voyage` }],
    scripts: [
      jsonLdScript(
        breadcrumb([
          { name: "Accueil", path: "/" },
          { name: "Gâteaux", path: "/gateaux" },
          { name: "Gâteaux de voyage", path: "/gateaux/gateaux-de-voyage" },
        ]),
      ),
    ],
  }),
  component: () => <PageGateauxCategorie page="gateaux-de-voyage" />,
});
