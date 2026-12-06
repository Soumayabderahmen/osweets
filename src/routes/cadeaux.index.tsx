import { createFileRoute } from "@tanstack/react-router";
import { SITE, breadcrumb, jsonLdScript } from "@/lib/seo";
import { Heart } from "lucide-react";
import { PhotoBanner } from "@/components/CategoryPage";
import { CarteUnivers, FilAriane, TitreSection } from "@/components/Univers";
import { COFFRETS, IMAGE_COFFRETS } from "@/lib/coffrets";
import { formatPrice } from "@/lib/shop-store";
import imgComposer from "@/assets/coffret-or-mignardises-chocolat.jpg";

export const Route = createFileRoute("/cadeaux/")({
  head: () => ({
    meta: [
      { title: "Coffrets & Cadeaux — Ö' Sweets" },
      {
        name: "description",
        content:
          "Coffrets de pâtisseries tunisiennes de 6 à 48 pièces, à composer et à offrir avec une carte et votre message. Cadeaux d'entreprise sur devis.",
      },
    ],
    links: [{ rel: "canonical", href: `${SITE.url}/cadeaux` }],
    scripts: [
      jsonLdScript(
        breadcrumb([
          { name: "Accueil", path: "/" },
          { name: "Coffrets & Cadeaux", path: "/cadeaux" },
        ]),
      ),
    ],
  }),
  component: Page,
});

function Page() {
  // Un coffret EST le cadeau : la page présente les formats, puis le sur-mesure et le pro.
  let n = 0;
  return (
    <div className="bg-background min-h-[60vh]">
      <FilAriane ici="Coffrets & Cadeaux" />
      <PhotoBanner
        title="Coffrets & Cadeaux"
        subtitle="Nos pâtisseries dans leur coffret doré. Chacun s'offre, avec une carte et votre message."
        image={IMAGE_COFFRETS}
        eyebrow="Nos univers"
      />

      <div className="container-os">
        <div className="mx-auto mt-8 flex max-w-3xl items-start gap-3.5 rounded-2xl border border-beige bg-white px-5 py-4 text-sm text-charbon-soft">
          <Heart className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
          <p>
            <b className="font-medium text-charbon">Chaque coffret est un cadeau.</b> En composant
            votre coffret, cochez « C'est un cadeau » : nous glissons une carte avec le prénom de la
            personne et votre message, écrit à la main.
          </p>
        </div>
      </div>

      <section className="container-os pt-12 lg:pt-16">
        <TitreSection titre="Nos coffrets" />
        <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {COFFRETS.map((c) => (
            <CarteUnivers
              key={c.pieces}
              to={c.href}
              image={c.image}
              titre={c.nom}
              n={++n}
              compte={`${c.pieces} pièces · ${formatPrice(c.prix)}`}
              texte={c.texte}
            />
          ))}
          <CarteUnivers
            to="/composer"
            image={imgComposer}
            titre="Composer mon coffret"
            n={++n}
            compte="À composer"
            texte="Choisissez le format, puis vos pâtisseries une à une."
            tag="Sur mesure"
          />
        </div>
      </section>

      <section className="container-os pb-16 pt-12 lg:pt-16">
        <TitreSection titre="Professionnels" />
        <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          <CarteUnivers
            to="/evenements/entreprise"
            image={IMAGE_COFFRETS}
            titre="Cadeaux d'entreprise"
            n={++n}
            compte="Sur demande"
            texte="Coffrets à votre logo, avec votre message, pour vos clients et collaborateurs."
            tag="Sur devis"
          />
        </div>
      </section>
    </div>
  );
}
