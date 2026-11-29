import { createFileRoute } from "@tanstack/react-router";
import { breadcrumb, jsonLdScript, SITE } from "@/lib/seo";
import { PageGateauxCategorie } from "@/components/gateaux/PageGateaux";

// Page construite comme la Pâtisserie Tunisienne : contenu réglé dans l'admin (Gâteaux).
export const Route = createFileRoute("/gateaux/tiramisu")({
  head: () => ({
    meta: [
      { title: "Tiramisu Artisanal | Ö' Sweets Pâtisserie" },
      {
        name: "description",
        content:
          "Tiramisu classique café, pistache, fruits rouges ou spéculoos. Verrines individuelles ou plat à partager. Frais, sans conservateur.",
      },
      { property: "og:title", content: "Tiramisu Artisanal | Ö' Sweets" },
      { property: "og:description", content: "Verrines individuelles ou plat à partager." },
      { property: "og:url", content: `${SITE.url}/gateaux/tiramisu` },
    ],
    links: [{ rel: "canonical", href: `${SITE.url}/gateaux/tiramisu` }],
    scripts: [
      jsonLdScript(
        breadcrumb([
          { name: "Accueil", path: "/" },
          { name: "Gâteaux", path: "/gateaux" },
          { name: "Tiramisu", path: "/gateaux/tiramisu" },
        ]),
      ),
    ],
  }),
  component: () => <PageGateauxCategorie page="tiramisu" />,
});
