import { createFileRoute } from "@tanstack/react-router";
import { breadcrumb, jsonLdScript, SITE } from "@/lib/seo";
import { PageGateauxCategorie } from "@/components/gateaux/PageGateaux";

// Page construite comme la Pâtisserie Tunisienne : contenu réglé dans l'admin (Gâteaux).
export const Route = createFileRoute("/gateaux/cheesecake")({
  head: () => ({
    meta: [
      { title: "Cheesecake Artisanal | Ö' Sweets Pâtisserie" },
      {
        name: "description",
        content:
          "Cheesecakes signature : nature, spéculoos, fruits rouges, pistache, citron. Frais et façonnés à la commande. Livraison Île-de-France.",
      },
      { property: "og:title", content: "Cheesecake Artisanal | Ö' Sweets" },
      {
        property: "og:description",
        content: "Cheesecakes onctueux, entiers ou parts individuelles.",
      },
      { property: "og:url", content: `${SITE.url}/gateaux/cheesecake` },
    ],
    links: [{ rel: "canonical", href: `${SITE.url}/gateaux/cheesecake` }],
    scripts: [
      jsonLdScript(
        breadcrumb([
          { name: "Accueil", path: "/" },
          { name: "Gâteaux", path: "/gateaux" },
          { name: "Cheesecake", path: "/gateaux/cheesecake" },
        ]),
      ),
    ],
  }),
  component: () => <PageGateauxCategorie page="cheesecake" />,
});
