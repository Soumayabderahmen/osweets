import { createFileRoute, Link } from "@tanstack/react-router";
import { QuoteForm, type QuotePrefill } from "@/components/event/QuoteForm";
import { DevisEvenement } from "@/components/event/DevisEvenement";
import { useEvenements } from "@/lib/evenements";
import { SITE } from "@/lib/seo";

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : undefined);

export const Route = createFileRoute("/devis")({
  head: () => ({
    meta: [
      { title: "Demande de devis — Ö' Sweets" },
      {
        name: "description",
        content:
          "Formulaire unique de devis Ö' Sweets Pâtisserie — mariage, fiançailles, anniversaire, baby shower, gender reveal, entreprise, gâteau sur mesure, coffrets et cadeaux.",
      },
      { property: "og:title", content: "Demande de devis — Ö' Sweets" },
      { property: "og:description", content: "Décrivez votre projet, nous répondons sous 48h." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE.url}/devis` },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: `${SITE.url}/devis` }],
  }),
  component: Page,
  validateSearch: (s: Record<string, unknown>): DevisSearch => ({
    type: str(s.type),
    date: str(s.date),
    guests:
      typeof s.guests === "string" || typeof s.guests === "number"
        ? Number(s.guests) || undefined
        : undefined,
    flavors: str(s.flavors),
    allergies: str(s.allergies),
    details: str(s.details),
    produit: str(s.produit),
    evenement: str(s.evenement),
    pack: str(s.pack),
  }),
});

type DevisSearch = {
  type?: string;
  date?: string;
  guests?: number;
  flavors?: string;
  allergies?: string;
  details?: string;
  produit?: string;
  /** L'événement choisi (son adresse) : le formulaire enregistré de cet événement. */
  evenement?: string;
  /** Le pack choisi sur la page de l'événement, ou « mesure ». */
  pack?: string;
};

function Page() {
  const { type, date, guests, flavors, allergies, details, produit, evenement, pack } =
    Route.useSearch();
  const { enLigne, config } = useEvenements();
  const ev = evenement ? enLigne.find((x) => x.slug === evenement) : undefined;
  // Arrivée par le menu « Demander un devis » : on demande d'abord l'événement.
  const sansContexte = !ev && !type && !date && !guests && !flavors && !details && !produit;

  const prefill: QuotePrefill = {
    guests,
    eventDate: date,
    flavors,
    allergies,
    message: details,
    productType: produit,
  };

  if (ev)
    return (
      <div className="bg-ivory">
        <div className="container-os section-y">
          <nav className="text-xs text-charbon/50 mb-8" aria-label="Fil d'Ariane">
            <Link to="/" className="hover:text-gold">
              Accueil
            </Link>{" "}
            ·{" "}
            <Link to="/evenements" className="hover:text-gold">
              Événements
            </Link>{" "}
            ·{" "}
            <Link to={ev.href} className="hover:text-gold">
              {ev.nom}
            </Link>{" "}
            · <span className="text-charbon/70">Demander un devis</span>
          </nav>
          <div className="text-center max-w-2xl mx-auto mb-10">
            <div className="text-[10px] uppercase tracking-[0.32em] text-gold">
              Devis sur mesure · {ev.nom}
            </div>
            <h1 className="font-display text-4xl md:text-5xl mt-3">Votre demande de devis</h1>
            <p className="mt-4 text-charbon/70">
              Réponse de l'atelier sous 48 h.{" "}
              <Link to="/devis" className="border-b border-gold text-gold-dark">
                Changer d'événement
              </Link>
            </p>
          </div>
          <div className="max-w-3xl mx-auto">
            <DevisEvenement
              key={`${ev.slug}-${pack ?? ""}`}
              e={ev}
              pack={pack}
              whatsapp={config.whatsapp}
            />
          </div>
        </div>
      </div>
    );

  return (
    <div className="container-os section-y">
      {sansContexte && enLigne.length > 0 && (
        <div className="mb-16">
          <div className="text-center max-w-2xl mx-auto">
            <div className="text-[10px] uppercase tracking-[0.32em] text-gold">
              Devis sur mesure
            </div>
            <h1 className="font-display text-4xl md:text-5xl mt-3">Pour quel événement ?</h1>
          </div>
          <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">
            {enLigne.map((x) => (
              <Link
                key={x.slug}
                to="/devis"
                search={{ evenement: x.slug }}
                className="group overflow-hidden rounded-xl bg-white shadow-sm"
              >
                <span className="block aspect-[4/3] overflow-hidden bg-sand">
                  {x.image && (
                    <img
                      src={x.image}
                      alt=""
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  )}
                </span>
                <b className="block p-3 text-center font-display text-lg font-normal">{x.nom}</b>
              </Link>
            ))}
          </div>
          <p className="mt-10 text-center text-sm text-charbon/60">
            Un gâteau sur mesure, des coffrets, autre chose ? Le formulaire ci-dessous est pour
            vous.
          </p>
        </div>
      )}
      <div className="max-w-3xl mx-auto">
        <QuoteForm defaultProjectType={type} prefill={prefill} />
      </div>
    </div>
  );
}
