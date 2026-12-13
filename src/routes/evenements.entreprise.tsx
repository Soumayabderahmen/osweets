import { createFileRoute } from "@tanstack/react-router";
import mignardises from "@/assets/p-mignardises.jpg";
import coffret from "@/assets/cat-coffrets.jpg";
import { eventHead } from "@/lib/seo";
import { EvenementPage } from "@/components/event/EvenementPage";

export const Route = createFileRoute("/evenements/entreprise")({
  head: () =>
    eventHead({
      title: "Cadeaux & Coffrets Corporate | Ö' Sweets Entreprise",
      description:
        "Coffrets corporate personnalisés, plateaux de mignardises, cadeaux clients. Facturation entreprise, livraison sur site, devis sous 48h.",
      path: "/evenements/entreprise",
      serviceType: "Pâtisserie et coffrets pour événements d'entreprise",
      crumbs: [
        { name: "Accueil", path: "/" },
        { name: "Événements", path: "/evenements" },
        { name: "Entreprise", path: "/evenements/entreprise" },
      ],
      ogImage: coffret,
    }),
  component: Page,
});

// Le contenu de la page se règle dans l'admin (Événements > entreprise).
function Page() {
  return <EvenementPage slug="entreprise" />;
}
