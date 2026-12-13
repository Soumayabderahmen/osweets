import { createFileRoute } from "@tanstack/react-router";
import kaakWarka from "@/assets/p-kaak-warka.jpg";
import { eventHead } from "@/lib/seo";
import { EvenementPage } from "@/components/event/EvenementPage";

const FAQ = [
  {
    q: "Combien de temps à l'avance faut-il commander ?",
    a: "Nous demandons 3 semaines minimum, et conseillons 6 semaines pour les plus grandes cérémonies afin de garantir votre décor et votre gâteau.",
  },
  {
    q: "Peut-on ajouter les initiales du couple ?",
    a: "Oui : gâteau cœur avec monogramme, coffrets d'invités personnalisés et cartes de vœux calligraphiées.",
  },
  {
    q: "Proposez-vous un service de mise en scène ?",
    a: "En option : arche florale, présentoirs dorés et scénographie complète pour vos plateaux et gâteau.",
  },
];

export const Route = createFileRoute("/evenements/fiancailles")({
  head: () =>
    eventHead({
      title: "Pâtisserie de Fiançailles Tunisienne | Ö' Sweets",
      description:
        "Plateaux, gâteau signature et coffrets d'invités pour vos fiançailles. Packs clé en main ou sur mesure, devis sous 48h.",
      path: "/evenements/fiancailles",
      serviceType: "Pâtisserie et plateaux de fiançailles sur mesure",
      crumbs: [
        { name: "Accueil", path: "/" },
        { name: "Événements", path: "/evenements" },
        { name: "Fiançailles", path: "/evenements/fiancailles" },
      ],
      faqs: FAQ,
      ogImage: kaakWarka,
    }),
  component: Page,
});

// Le contenu de la page se règle dans l'admin (Événements > fiancailles).
function Page() {
  return <EvenementPage slug="fiancailles" faq={FAQ} />;
}
