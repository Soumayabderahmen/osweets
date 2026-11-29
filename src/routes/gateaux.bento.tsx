import { createFileRoute } from "@tanstack/react-router";
import { breadcrumb, jsonLdScript, SITE } from "@/lib/seo";
import { PageGateauxCategorie } from "@/components/gateaux/PageGateaux";

// Page construite comme la Pâtisserie Tunisienne : contenu réglé dans l'admin (Gâteaux).
export const Route = createFileRoute("/gateaux/bento")({
  head: () => ({
    meta: [
      { title: "Bento Cakes | Ö' Sweets Pâtisserie" },
      {
        name: "description",
        content:
          "Bento cakes personnalisables — mini gâteaux à partager à deux, message et couleur au choix. Retrait ou livraison locale.",
      },
      { property: "og:title", content: "Bento Cakes | Ö' Sweets" },
      { property: "og:description", content: "Mini gâteaux personnalisables à partager." },
      { property: "og:url", content: `${SITE.url}/gateaux/bento` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: `${SITE.url}/gateaux/bento` }],
    scripts: [
      jsonLdScript(
        breadcrumb([
          { name: "Accueil", path: "/" },
          { name: "Gâteaux", path: "/gateaux" },
          { name: "Bento Cakes", path: "/gateaux/bento" },
        ]),
      ),
    ],
  }),
  component: () => <PageGateauxCategorie page="bento" />,
});
