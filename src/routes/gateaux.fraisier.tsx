import { createFileRoute } from "@tanstack/react-router";
import { breadcrumb, jsonLdScript, SITE } from "@/lib/seo";
import { PageGateauxCategorie } from "@/components/gateaux/PageGateaux";

// Page construite comme la Pâtisserie Tunisienne : contenu réglé dans l'admin (Gâteaux).
export const Route = createFileRoute("/gateaux/fraisier")({
  head: () => ({
    meta: [
      { title: "Fraisier Artisanal de Saison | Ö' Sweets" },
      {
        name: "description",
        content:
          "Fraisier signature : génoise moelleuse, crème mousseline vanille, fraises fraîches. Produit de saison, sur commande 72h à l'avance.",
      },
      { property: "og:title", content: "Fraisier Artisanal de Saison | Ö' Sweets" },
      { property: "og:description", content: "Un classique français revisité, saisonnier." },
      { property: "og:url", content: `${SITE.url}/gateaux/fraisier` },
    ],
    links: [{ rel: "canonical", href: `${SITE.url}/gateaux/fraisier` }],
    scripts: [
      jsonLdScript(
        breadcrumb([
          { name: "Accueil", path: "/" },
          { name: "Gâteaux", path: "/gateaux" },
          { name: "Fraisier", path: "/gateaux/fraisier" },
        ]),
      ),
    ],
  }),
  component: () => <PageGateauxCategorie page="fraisier" />,
});
