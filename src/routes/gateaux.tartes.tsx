import { createFileRoute } from "@tanstack/react-router";
import { breadcrumb, jsonLdScript, SITE } from "@/lib/seo";
import { PageGateauxCategorie } from "@/components/gateaux/PageGateaux";

// Page construite comme la Pâtisserie Tunisienne : contenu réglé dans l'admin (Gâteaux).
export const Route = createFileRoute("/gateaux/tartes")({
  head: () => ({
    meta: [
      { title: "Tartes Fines Artisanales | Ö' Sweets Pâtisserie" },
      {
        name: "description",
        content:
          "Tartes fruits de saison, citron meringuée, chocolat, amandine. Pâte sablée maison, garnitures fraîches. Commande sur mesure.",
      },
      { property: "og:title", content: "Tartes Fines Artisanales | Ö' Sweets" },
      { property: "og:description", content: "Pâte sablée croustillante, garnitures de saison." },
      { property: "og:url", content: `${SITE.url}/gateaux/tartes` },
    ],
    links: [{ rel: "canonical", href: `${SITE.url}/gateaux/tartes` }],
    scripts: [
      jsonLdScript(
        breadcrumb([
          { name: "Accueil", path: "/" },
          { name: "Gâteaux", path: "/gateaux" },
          { name: "Tartes", path: "/gateaux/tartes" },
        ]),
      ),
    ],
  }),
  component: () => <PageGateauxCategorie page="tartes" />,
});
