import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { CategoryPage, PhotoBanner } from "@/components/CategoryPage";
import { CarteUnivers, FilAriane, TitreSection } from "@/components/Univers";
import bandeauSale from "@/assets/bandeau-plateaux-sales.jpg";
import { SITE } from "@/lib/seo";
import { saleShortLine, useSaleProducts } from "@/lib/sale";

/*
 * Les plateaux viennent de l'admin (fiches « salé » de la base) : un
 * plateau ajouté, renommé ou masqué là-bas change cette page et ses
 * boutons sans toucher au code. `cat` désigne un plateau par son adresse ;
 * les anciens liens (?cat=classique, ?cat=prestige) restent valables.
 */
/*
 * `cat` est FACULTATIF, et surtout sans valeur par défaut : une valeur par
 * défaut obligerait le routeur à réécrire /sale en /sale?cat=all par une
 * redirection, à chaque visite. L'absence de `cat` veut simplement dire
 * « tous les plateaux », ce que le code ci-dessous sait déjà traiter.
 */
const searchSchema = z.object({
  cat: fallback(z.string(), "all").optional(),
});

export const Route = createFileRoute("/sale/")({
  validateSearch: zodValidator(searchSchema),
  head: () => ({
    meta: [
      { title: "Plateaux salés — Classique et Prestige, 40 pièces | Ö' Sweets" },
      {
        name: "description",
        content:
          "Plateaux salés de 40 pièces : fricassés, mini hamburgers, quiches, crevettes panées. Retrait à l'atelier ou livraison locale — préparation le jour même.",
      },
      { property: "og:title", content: "Plateaux salés — Classique et Prestige | Ö' Sweets" },
      {
        property: "og:description",
        content:
          "Fricassés, mini hamburgers, quiches, crevettes panées : nos plateaux de 40 pièces. Retrait atelier ou livraison locale.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE.url}/sale` },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: `${SITE.url}/sale` }],
  }),
  component: SalePage,
});

function SalePage() {
  const { cat } = Route.useSearch();
  const plateaux = useSaleProducts();
  const choisi = cat
    ? plateaux.find((p) => p.slug === cat || p.slug === `plateau-sale-${cat}`)
    : undefined;

  // Anciens liens (?cat=classique) : la liste filtrée d'avant, toujours valable.
  if (choisi) {
    return (
      <CategoryPage
        jsonLdPath="/sale"
        title={choisi.name}
        subtitle={choisi.shortDesc}
        heroImage={bandeauSale}
        bannerEyebrow="Salé"
        breadcrumb={[
          { label: "Accueil", to: "/" },
          { label: "Salé", to: "/sale" },
          { label: choisi.name },
        ]}
        products={[choisi]}
        filters={{ stock: true, price: true, allergens: true }}
      />
    );
  }

  // Page d'entrée, construite comme la page Gâteaux : un bandeau, puis une
  // grande carte par plateau (photo, pièces, prix), réglés dans l'admin.
  return (
    <div className="bg-background min-h-[60vh]">
      <FilAriane ici="Salé" />
      <PhotoBanner
        title="Plateaux salés"
        subtitle="Nos plateaux de pièces salées, préparés le jour même pour vos réceptions."
        image={bandeauSale}
        eyebrow="Nos univers"
      />
      <section className="container-os py-12 lg:py-16">
        <TitreSection
          titre="Plateaux salés"
          sous="Frais, préparés le jour même : retrait à l'atelier ou livraison locale uniquement."
        />
        <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {plateaux.map((p, i) => (
            <CarteUnivers
              key={p.slug}
              to={`/produits/${p.slug}`}
              image={p.image}
              titre={p.name}
              n={i + 1}
              compte={saleShortLine(p)}
              texte={p.shortDesc}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
