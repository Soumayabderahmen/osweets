import { createFileRoute } from "@tanstack/react-router";
import cakeVanille from "@/assets/cake-vanille.jpg";
import { eventHead } from "@/lib/seo";
import { EvenementPage } from "@/components/event/EvenementPage";

export const Route = createFileRoute("/evenements/anniversaire")({
  head: () =>
    eventHead({
      title: "Gâteau d'Anniversaire sur Mesure | Ö' Sweets Évry-Courcouronnes",
      description:
        "Number cakes, gâteaux à thème, cupcakes et candy bars. Créations sur mesure façon pâtisserie tunisienne. Commandez pour votre anniversaire.",
      path: "/evenements/anniversaire",
      serviceType: "Gâteau d'anniversaire personnalisé",
      crumbs: [
        { name: "Accueil", path: "/" },
        { name: "Événements", path: "/evenements" },
        { name: "Fête d'anniversaire", path: "/evenements/anniversaire" },
      ],
      ogImage: cakeVanille,
    }),
  component: Page,
});

// Le contenu de la page se règle dans l'admin (Événements > anniversaire).
function Page() {
  return <EvenementPage slug="anniversaire" />;
}
