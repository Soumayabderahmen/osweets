import { createFileRoute } from "@tanstack/react-router";
import cakePistache from "@/assets/cake-pistache.jpg";
import { eventHead } from "@/lib/seo";
import { EvenementPage } from "@/components/event/EvenementPage";

export const Route = createFileRoute("/evenements/gender-reveal")({
  head: () =>
    eventHead({
      title: "Gâteau Gender Reveal Bleu ou Rose | Ö' Sweets",
      description:
        "Gâteau surprise à la découpe : intérieur rose ou bleu révélé au moment magique. Layer, drip et naked cakes sur mesure. Confidentialité garantie.",
      path: "/evenements/gender-reveal",
      serviceType: "Gâteau gender reveal personnalisé",
      crumbs: [
        { name: "Accueil", path: "/" },
        { name: "Événements", path: "/evenements" },
        { name: "Gender Reveal", path: "/evenements/gender-reveal" },
      ],
      ogImage: cakePistache,
    }),
  component: Page,
});

// Le contenu de la page se règle dans l'admin (Événements > gender-reveal).
function Page() {
  return <EvenementPage slug="gender-reveal" />;
}
