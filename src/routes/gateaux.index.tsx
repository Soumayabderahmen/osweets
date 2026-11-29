import { createFileRoute } from "@tanstack/react-router";
import { SITE, breadcrumb, jsonLdScript } from "@/lib/seo";
import { GateauxIndex } from "@/components/gateaux/PageGateaux";

// Page construite comme la Pâtisserie Tunisienne : contenu réglé dans l'admin (Gâteaux).
export const Route = createFileRoute("/gateaux/")({
  head: () => ({
    meta: [
      { title: "Gâteaux — Ö' Sweets" },
      {
        name: "description",
        content:
          "Gâteaux de voyage, cheesecake, tiramisu, tartes, fraisier, gâteaux d'anniversaire à thème, wedding cakes sur mesure.",
      },
    ],
    links: [{ rel: "canonical", href: `${SITE.url}/gateaux` }],
    scripts: [
      jsonLdScript(
        breadcrumb([
          { name: "Accueil", path: "/" },
          { name: "Gâteaux", path: "/gateaux" },
        ]),
      ),
    ],
  }),
  component: GateauxIndex,
});
