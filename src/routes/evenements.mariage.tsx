import { createFileRoute } from "@tanstack/react-router";
import wedding from "@/assets/wedding-buffet.jpg";
import { eventHead } from "@/lib/seo";
import { EvenementPage } from "@/components/event/EvenementPage";

const FAQ = [
  {
    q: "Quel est le délai de réservation pour un mariage ?",
    a: "Nous conseillons de réserver 3 à 6 mois à l'avance, avec un minimum de 6 semaines pour garantir votre date.",
  },
  {
    q: "Livrez-vous en dehors de l'Île-de-France ?",
    a: "Oui, sur toute la France selon la date et le volume. Pour l'Île-de-France, nous assurons la pose sur place le jour J.",
  },
  {
    q: "Peut-on personnaliser le wedding cake aux couleurs du mariage ?",
    a: "Absolument : couleurs, monogramme, décor floral comestible, initiales des mariés — tout est fait main dans notre atelier.",
  },
  {
    q: "Une dégustation est-elle possible ?",
    a: "Oui, sur rendez-vous en boutique. La dégustation est offerte pour toute commande confirmée.",
  },
];

export const Route = createFileRoute("/evenements/mariage")({
  head: () =>
    eventHead({
      title: "Pâtisserie de Mariage Tunisienne | Ö' Sweets Évry-Courcouronnes",
      description:
        "Wedding cakes façon pâtisserie tunisienne. Livraison France entière, devis personnalisé sous 48h. Demandez le vôtre.",
      path: "/evenements/mariage",
      serviceType: "Pâtisserie de mariage sur mesure",
      crumbs: [
        { name: "Accueil", path: "/" },
        { name: "Événements", path: "/evenements" },
        { name: "Mariage", path: "/evenements/mariage" },
      ],
      faqs: FAQ,
      ogImage: wedding,
    }),
  component: Page,
});

// Le contenu de la page se règle dans l'admin (Événements > mariage).
function Page() {
  return <EvenementPage slug="mariage" faq={FAQ} />;
}
