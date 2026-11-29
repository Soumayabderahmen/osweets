import { createFileRoute } from "@tanstack/react-router";
import { breadcrumb, jsonLdScript, SITE } from "@/lib/seo";
import { PageGateauxCategorie } from "@/components/gateaux/PageGateaux";

// Page construite comme la Pâtisserie Tunisienne : contenu réglé dans l'admin (Gâteaux).
export const Route = createFileRoute("/gateaux/verrines")({
  head: () => ({
    meta: [
      { title: "Verrines Individuelles | Ö' Sweets Pâtisserie" },
      {
        name: "description",
        content:
          "Verrines signature : fruits rouges, chocolat, pistache, vanille & caramel. À l'unité ou en plateau pour vos réceptions.",
      },
      { property: "og:title", content: "Verrines Individuelles | Ö' Sweets" },
      { property: "og:url", content: `${SITE.url}/gateaux/verrines` },
    ],
    links: [{ rel: "canonical", href: `${SITE.url}/gateaux/verrines` }],
    scripts: [
      jsonLdScript(
        breadcrumb([
          { name: "Accueil", path: "/" },
          { name: "Gâteaux", path: "/gateaux" },
          { name: "Verrines", path: "/gateaux/verrines" },
        ]),
      ),
    ],
  }),
  component: () => <PageGateauxCategorie page="verrines" />,
});
