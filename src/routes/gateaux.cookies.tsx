import { createFileRoute } from "@tanstack/react-router";
import { breadcrumb, jsonLdScript, SITE } from "@/lib/seo";
import { PageGateauxCategorie } from "@/components/gateaux/PageGateaux";

// Page construite comme la Pâtisserie Tunisienne : contenu réglé dans l'admin (Gâteaux).
export const Route = createFileRoute("/gateaux/cookies")({
  head: () => ({
    meta: [
      { title: "Cookies Artisanaux | Ö' Sweets Pâtisserie" },
      {
        name: "description",
        content:
          "Cookies moelleux façonnés à la main : chocolat noir, pistache, noisette, vanille. À l'unité ou en coffret.",
      },
      { property: "og:title", content: "Cookies Artisanaux | Ö' Sweets" },
      { property: "og:url", content: `${SITE.url}/gateaux/cookies` },
    ],
    links: [{ rel: "canonical", href: `${SITE.url}/gateaux/cookies` }],
    scripts: [
      jsonLdScript(
        breadcrumb([
          { name: "Accueil", path: "/" },
          { name: "Gâteaux", path: "/gateaux" },
          { name: "Cookies", path: "/gateaux/cookies" },
        ]),
      ),
    ],
  }),
  component: () => <PageGateauxCategorie page="cookies" />,
});
