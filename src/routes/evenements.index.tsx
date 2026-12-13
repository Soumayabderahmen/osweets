import { createFileRoute, Link } from "@tanstack/react-router";
import { SITE, breadcrumb, jsonLdScript } from "@/lib/seo";
import { ImmersiveCard } from "@/components/ImmersiveCard";
import { GROUPES_EVENEMENT, useEvenements } from "@/lib/evenements";
import { resolveProductImage } from "@/lib/product-assets";

export const Route = createFileRoute("/evenements/")({
  head: () => ({
    meta: [
      { title: "Événements — Ö' Sweets" },
      {
        name: "description",
        content:
          "Mariage, fiançailles, circoncision, anniversaire, baby shower, entreprise : table sucrée et salée sur devis.",
      },
    ],
    links: [{ rel: "canonical", href: `${SITE.url}/evenements` }],
    scripts: [
      jsonLdScript(
        breadcrumb([
          { name: "Accueil", path: "/" },
          { name: "Événements", path: "/evenements" },
        ]),
      ),
    ],
  }),
  component: Page,
});

function Page() {
  // Tout se règle dans l'admin : Événements > Page Événements.
  const { enLigne, config } = useEvenements();
  const banniere = resolveProductImage(config.page.image_url, config.page.image_key);
  return (
    <div className="bg-ivory">
      <section className="relative h-[55vh] min-h-[420px] overflow-hidden bg-charbon">
        {banniere && (
          <img
            src={banniere}
            alt={config.page.titre}
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/55 to-black/75" />
        <div className="relative z-10 h-full flex flex-col items-center justify-center text-center px-6">
          <div className="text-[10px] tracking-[0.35em] uppercase text-gold font-medium">
            Vos moments précieux
          </div>
          <h1
            className="font-display text-5xl md:text-7xl mt-5 text-white"
            style={{ textShadow: "0 2px 30px rgba(0,0,0,0.5)" }}
          >
            {config.page.titre}
          </h1>
          <span className="mt-6 inline-block h-px w-16 bg-gold" />
          <p className="mt-6 max-w-xl text-white/90 font-light leading-relaxed">
            {config.page.texte}
          </p>
        </div>
      </section>

      <section className="container-os section-y">
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {config.etapes.map(([t, d], i) => (
            <li key={i} className="rounded-xl bg-white p-5 shadow-sm">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-gold text-white text-sm">
                {i + 1}
              </span>
              <b className="mt-3 block font-medium">{t}</b>
              <p className="mt-1 text-sm text-charbon/60">{d}</p>
            </li>
          ))}
        </ol>

        {GROUPES_EVENEMENT.map((g) => {
          const liste = enLigne.filter((e) => e.groupe === g);
          if (!liste.length) return null;
          return (
            <div key={g} className="mt-16">
              <h2 className="font-display text-3xl md:text-4xl">{g}</h2>
              <span className="mt-4 mb-8 inline-block h-px w-14 bg-gold" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {liste.map((e) => (
                  <div key={e.slug}>
                    <ImmersiveCard to={e.href} image={e.image} title={e.nom} ratio="landscape" />
                    {e.carte && <p className="mt-3 text-sm text-charbon/70">{e.carte}</p>}
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        {config.autre.visible && (
          <div className="mt-16 flex flex-col gap-6 rounded-xl bg-white p-8 shadow-sm md:flex-row md:items-center md:justify-between">
            <div>
              <div className="text-[10px] tracking-[0.3em] uppercase text-gold font-medium">
                Autre chose en tête ?
              </div>
              <h2 className="font-display text-3xl mt-2">{config.autre.titre}</h2>
              <p className="mt-2 text-charbon/70">{config.autre.texte}</p>
            </div>
            <Link to="/devis" className="btn btn-gold inline-flex flex-none">
              Demander un devis
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
