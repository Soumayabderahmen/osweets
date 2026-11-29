import { createFileRoute } from "@tanstack/react-router";
import { breadcrumb, jsonLdScript, SITE } from "@/lib/seo";
import { PageGateauxCategorie } from "@/components/gateaux/PageGateaux";

// Page construite comme la Pâtisserie Tunisienne : contenu réglé dans l'admin (Gâteaux).
export const Route = createFileRoute("/gateaux/fondants")({
  head: () => ({
    meta: [
      { title: "Fondants individuels | Ö' Sweets Pâtisserie" },
      {
        name: "description",
        content:
          "Fondants individuels chocolat, pistache, citron, noisette. Cœur coulant, à partager. Commande minimum 4 pièces.",
      },
      { property: "og:title", content: "Fondants individuels | Ö' Sweets" },
      {
        property: "og:description",
        content: "Fondants individuels — chocolat, pistache, citron, noisette.",
      },
      { property: "og:url", content: `${SITE.url}/gateaux/fondants` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: `${SITE.url}/gateaux/fondants` }],
    scripts: [
      jsonLdScript(
        breadcrumb([
          { name: "Accueil", path: "/" },
          { name: "Gâteaux", path: "/gateaux" },
          { name: "Fondants individuels", path: "/gateaux/fondants" },
        ]),
      ),
    ],
  }),
  component: () => <PageGateauxCategorie page="fondants" />,
});
