import { createFileRoute } from "@tanstack/react-router";
import { breadcrumb, jsonLdScript, SITE } from "@/lib/seo";
import { PageGateauxCategorie } from "@/components/gateaux/PageGateaux";

// Page construite comme la Pâtisserie Tunisienne : contenu réglé dans l'admin (Gâteaux).
export const Route = createFileRoute("/gateaux/cupcakes")({
  head: () => ({
    meta: [
      { title: "Cupcakes Signature | Ö' Sweets Pâtisserie" },
      {
        name: "description",
        content:
          "Cupcakes gourmands : vanille, chocolat, pistache, citron meringué, noisette praliné. Personnalisables pour vos événements.",
      },
      { property: "og:title", content: "Cupcakes Signature | Ö' Sweets" },
      { property: "og:url", content: `${SITE.url}/gateaux/cupcakes` },
    ],
    links: [{ rel: "canonical", href: `${SITE.url}/gateaux/cupcakes` }],
    scripts: [
      jsonLdScript(
        breadcrumb([
          { name: "Accueil", path: "/" },
          { name: "Gâteaux", path: "/gateaux" },
          { name: "Cupcakes", path: "/gateaux/cupcakes" },
        ]),
      ),
    ],
  }),
  component: () => <PageGateauxCategorie page="cupcakes" />,
});
