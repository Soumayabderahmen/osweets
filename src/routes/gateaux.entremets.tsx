import { createFileRoute } from "@tanstack/react-router";
import { breadcrumb, jsonLdScript, SITE } from "@/lib/seo";
import { PageGateauxCategorie } from "@/components/gateaux/PageGateaux";

// Page construite comme la Pâtisserie Tunisienne : contenu réglé dans l'admin (Gâteaux).
export const Route = createFileRoute("/gateaux/entremets")({
  head: () => ({
    meta: [
      { title: "Entremets Signature | Ö' Sweets Pâtisserie" },
      {
        name: "description",
        content:
          "Nos entremets signature — chocolat praliné, pistache framboise, vanille caramel. Retrait boutique ou livraison locale uniquement (chaîne du froid).",
      },
      { property: "og:title", content: "Entremets | Ö' Sweets" },
      {
        property: "og:description",
        content: "Entremets frais — retrait & livraison locale uniquement.",
      },
      { property: "og:url", content: `${SITE.url}/gateaux/entremets` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: `${SITE.url}/gateaux/entremets` }],
    scripts: [
      jsonLdScript(
        breadcrumb([
          { name: "Accueil", path: "/" },
          { name: "Gâteaux", path: "/gateaux" },
          { name: "Entremets", path: "/gateaux/entremets" },
        ]),
      ),
    ],
  }),
  component: () => <PageGateauxCategorie page="entremets" />,
});
