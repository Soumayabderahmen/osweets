import { createFileRoute } from "@tanstack/react-router";
import cakePistache from "@/assets/cake-pistache.jpg";
import { eventHead } from "@/lib/seo";
import { EvenementPage } from "@/components/event/EvenementPage";

export const Route = createFileRoute("/evenements/baby-shower")({
  head: () =>
    eventHead({
      title: "Gâteaux Baby Shower Sur Mesure | Ö' Sweets",
      description:
        "Number cakes pastel, coffrets et cadeaux invités pour célébrer l'arrivée de bébé. Personnalisation prénom, couleurs et thème. Devis rapide.",
      path: "/evenements/baby-shower",
      serviceType: "Pâtisserie de baby shower personnalisée",
      crumbs: [
        { name: "Accueil", path: "/" },
        { name: "Événements", path: "/evenements" },
        { name: "Baby Shower", path: "/evenements/baby-shower" },
      ],
      ogImage: cakePistache,
    }),
  component: Page,
});

// Le contenu de la page se règle dans l'admin (Événements > baby-shower).
function Page() {
  return <EvenementPage slug="baby-shower" />;
}
