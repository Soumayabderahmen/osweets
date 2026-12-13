import { Link } from "@tanstack/react-router";
import { useMemo, useState, type FormEvent } from "react";
import { ArrowRight, Check, Heart, Truck } from "lucide-react";
import { submitDevis } from "@/api/evenements";
import { useCatalog } from "@/lib/catalog";
import { useSaleProducts } from "@/lib/sale";
import { useGateauxPages } from "@/lib/gateaux";
import { isPatisserieCategory } from "@/lib/patisserie-scope";
import { estimerEvenement, useEvenements, type Evenement } from "@/lib/evenements";
import { resolveProductImage } from "@/lib/product-assets";

const WHATSAPP = "33699466030";
const euro = (n: number) => `${n.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} €`;
const BUDGETS = [
  "Je souhaite être conseillé(e)",
  "Moins de 300 €",
  "300 – 600 €",
  "600 – 1 000 €",
  "1 000 – 2 500 €",
  "Plus de 2 500 €",
];

function Titre({ children, id }: { children: string; id?: string }) {
  return (
    <div id={id} className="mt-16 mb-6 scroll-mt-28">
      <h2 className="font-display text-3xl md:text-4xl">{children}</h2>
      <span className="mt-4 inline-block h-px w-14 bg-gold" />
    </div>
  );
}

function Vignette({
  to,
  image,
  nom,
  prix,
}: {
  to: string;
  image?: string;
  nom: string;
  prix: string;
}) {
  return (
    <Link
      to={to}
      className="flex items-center gap-3 rounded-lg border border-charbon/10 bg-white p-2 hover:border-gold transition"
    >
      <span className="h-14 w-14 flex-none overflow-hidden rounded-md bg-sand grid place-items-center text-gold font-display">
        {image ? <img src={image} alt="" className="h-full w-full object-cover" /> : "Ö"}
      </span>
      <span className="min-w-0">
        <b className="block truncate text-sm font-medium">{nom}</b>
        <small className="text-charbon/60">{prix}</small>
      </span>
    </Link>
  );
}

function Bloc({
  eyebrow,
  titre,
  texte,
  lien,
  lienTexte,
  children,
}: {
  eyebrow: string;
  titre: string;
  texte: string;
  lien: string;
  lienTexte: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl bg-white p-6 shadow-sm flex flex-col">
      <div className="text-[10px] tracking-[0.3em] uppercase text-gold font-medium">{eyebrow}</div>
      <h3 className="font-display text-2xl mt-2">{titre}</h3>
      <p className="text-charbon/60 text-sm mt-1 mb-4">{texte}</p>
      <div className="flex-1">{children}</div>
      <Link to={lien} className="mt-5 inline-flex items-center gap-2 text-gold text-sm font-medium">
        {lienTexte} <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

/** La page d'un événement, telle que l'admin la règle. */
export function EvenementPage({ slug, faq }: { slug: string; faq?: { q: string; a: string }[] }) {
  const { tous, enLigne, config, charge } = useEvenements();
  const e = tous.find((x) => x.slug === slug);

  if (!e || (!e.visible && charge)) {
    return (
      <div className="container-os py-24 text-center">
        <h1 className="font-display text-3xl">Cet événement n'est plus proposé</h1>
        <Link to="/evenements" className="btn btn-gold mt-8 inline-flex">
          Voir nos événements
        </Link>
      </div>
    );
  }
  return <Contenu e={e} soeurs={enLigne} whatsapp={config.whatsapp} faq={faq} />;
}

function Contenu({
  e,
  soeurs,
  whatsapp,
  faq,
}: {
  e: Evenement;
  soeurs: Evenement[];
  whatsapp: boolean;
  faq?: { q: string; a: string }[];
}) {
  const catalogue = useCatalog();
  const plateaux = useSaleProducts();
  const pagesG = useGateauxPages();
  const gateau = pagesG.find((p) => p.key === e.gateau && p.visible);
  const sucres = useMemo(
    () =>
      e.sucre
        .map((s) => catalogue.find((p) => p.slug === s))
        .filter((p): p is NonNullable<typeof p> => !!p),
    [catalogue, e.sucre],
  );

  const [invites, setInvites] = useState(80);
  const est = estimerEvenement(e, invites);

  const choix = [
    { id: "Sucré", d: "Gâteaux d'occasion, mignardises, kaak…", on: true },
    { id: "Salé", d: "Plateaux de 40 pièces", on: e.sale },
    {
      id: "Gâteau",
      d: e.gateau === "wedding-cakes" ? "Pièce montée ou wedding cake" : "Gâteau à thème",
      on: !!e.gateau,
    },
    { id: "Présentation", d: "Plateaux dorés et mise en place", on: e.presentation },
    ...(e.coffrets
      ? [{ id: "Coffrets cadeaux", d: "Pour vos équipes et vos clients", on: true }]
      : []),
  ];
  const [coches, setCoches] = useState<string[]>(choix.filter((c) => c.on).map((c) => c.id));
  const [reception, setReception] = useState("Livraison sur le lieu");
  const [envoi, setEnvoi] = useState<"" | "encours" | { numero: string; resume: string }>("");
  const [erreur, setErreur] = useState("");

  const auj = new Date().toISOString().slice(0, 10);

  async function envoyer(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    setErreur("");
    setEnvoi("encours");
    try {
      const r = await submitDevis({
        data: {
          event_slug: e.slug,
          client_name: v("nom"),
          contact: v("contact"),
          event_date: v("date"),
          guests: Number(v("invites")) || undefined,
          budget: v("budget"),
          reception,
          address: reception === "Livraison sur le lieu" ? v("adresse") : "",
          interests: coches,
          message: v("message"),
          site: v("site"),
        },
      });
      const resume = [
        `Bonjour, je viens d'envoyer la demande de devis ${r.number} (${e.nom}).`,
        `Date : ${v("date") || "à définir"} · ${v("invites")} invités`,
        `Intéressé(e) par : ${coches.join(", ")}`,
      ].join("\n");
      setEnvoi({ numero: r.number, resume });
    } catch (err) {
      setEnvoi("");
      setErreur(err instanceof Error ? err.message : "L'envoi n'a pas abouti. Réessayez.");
    }
  }

  return (
    <div className="bg-ivory">
      <section className="relative h-[50vh] min-h-[380px] overflow-hidden bg-charbon">
        {e.image && (
          <img src={e.image} alt={e.nom} className="absolute inset-0 h-full w-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 to-black/75" />
        <div className="relative z-10 h-full flex flex-col items-center justify-center text-white text-center px-6">
          <div className="text-[10px] tracking-[0.35em] uppercase text-gold font-medium">
            {e.groupe}
          </div>
          <h1
            className="font-display text-5xl md:text-7xl mt-4 text-white"
            style={{ textShadow: "0 2px 30px rgba(0,0,0,0.5)" }}
          >
            {e.nom}
          </h1>
          <span className="mt-5 h-px w-16 bg-gold inline-block" />
          <p className="mt-5 max-w-xl text-white/90 font-light">{e.texte}</p>
          <a href="#devis" className="btn btn-gold mt-8 inline-flex">
            Demander un devis
          </a>
        </div>
      </section>

      <div className="container-os pb-20">
        {soeurs.length > 1 && (
          <nav className="flex gap-2 overflow-x-auto py-6 -mx-1 px-1" aria-label="Événements">
            {soeurs.map((x) => (
              <Link
                key={x.slug}
                to={x.href}
                className={`whitespace-nowrap rounded-full border px-4 py-1.5 text-sm transition ${
                  x.slug === e.slug
                    ? "border-gold bg-gold text-white"
                    : "border-charbon/15 bg-white hover:border-gold"
                }`}
              >
                {x.nom}
              </Link>
            ))}
          </nav>
        )}

        <Titre>Ce que nous préparons</Titre>
        <div className="grid gap-6 md:grid-cols-2">
          <Bloc
            eyebrow="Sucré"
            titre="Nos pâtisseries"
            texte="Vendues au poids, servies sur plateau."
            lien="/patisserie"
            lienTexte="Toute la pâtisserie tunisienne"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {sucres.map((p) => (
                <Vignette
                  key={p.slug}
                  to={`/produits/${p.slug}`}
                  image={p.image}
                  nom={p.name}
                  prix={
                    p.hidePrice
                      ? "Sur demande"
                      : `${euro(p.price)}${isPatisserieCategory(p.category) ? " / kg" : ""}`
                  }
                />
              ))}
            </div>
          </Bloc>
          {e.sale && plateaux.length > 0 && (
            <Bloc
              eyebrow="Salé"
              titre="Plateaux salés"
              texte="40 pièces par plateau."
              lien="/sale"
              lienTexte="Voir le salé"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {plateaux.map((p) => (
                  <Vignette
                    key={p.slug}
                    to={`/produits/${p.slug}`}
                    image={p.image}
                    nom={p.name}
                    prix={euro(p.price)}
                  />
                ))}
              </div>
            </Bloc>
          )}
          {gateau && (
            <Bloc
              eyebrow="Gâteau"
              titre={gateau.title}
              texte={gateau.description}
              lien={gateau.href}
              lienTexte="Voir les gâteaux"
            >
              <Link to={gateau.href} className="block overflow-hidden rounded-lg aspect-[16/9]">
                <img src={gateau.image} alt={gateau.title} className="h-full w-full object-cover" />
              </Link>
            </Bloc>
          )}
          {e.coffrets && (
            <Bloc
              eyebrow="Cadeaux"
              titre="Coffrets à offrir"
              texte="Avec une carte et votre message, à vos couleurs sur demande."
              lien="/cadeaux"
              lienTexte="Voir les coffrets"
            >
              <Link to="/cadeaux" className="block overflow-hidden rounded-lg aspect-[16/9]">
                <img
                  src={resolveProductImage(null, "coffret-or-croissants-pistache.jpg")}
                  alt="Coffrets"
                  className="h-full w-full object-cover"
                />
              </Link>
            </Bloc>
          )}
        </div>

        <Titre>Combien prévoir ?</Titre>
        <div className="rounded-xl bg-white p-6 md:p-8 shadow-sm">
          <label className="block">
            <span className="flex items-baseline justify-between">
              <span className="text-sm text-charbon/70">Nombre d'invités</span>
              <b className="font-display text-3xl">{invites}</b>
            </span>
            <input
              type="range"
              min={10}
              max={400}
              step={10}
              value={invites}
              onChange={(x) => setInvites(Number(x.target.value))}
              className="mt-3 w-full accent-gold"
            />
          </label>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <Resultat n={est.sucre} l="pièces sucrées" s={`≈ ${est.kg} kg de pâtisseries`} />
            {est.plateaux > 0 && (
              <Resultat
                n={est.plateaux}
                l={`plateau${est.plateaux > 1 ? "x" : ""} salé${est.plateaux > 1 ? "s" : ""}`}
                s="de 40 pièces"
              />
            )}
            {est.parts > 0 && <Resultat n={est.parts} l="parts de gâteau" s="une par invité" />}
          </div>
          <p className="mt-4 text-sm text-charbon/60">
            Une estimation pour vous guider ({e.parInvite} pièces sucrées par invité). Le devis
            précis vient de l'atelier.
          </p>
        </div>

        <Titre id="devis">Votre demande de devis</Titre>
        {typeof envoi === "object" ? (
          <div className="rounded-xl bg-white p-8 shadow-sm text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-gold text-white">
              <Check className="h-7 w-7" />
            </div>
            <h3 className="font-display text-3xl mt-5">Demande envoyée</h3>
            <p className="mt-3 text-charbon/70">
              Merci ! Votre demande <b>{envoi.numero}</b> est bien arrivée à l'atelier. Nous vous
              répondons sous 48 h.
            </p>
            {whatsapp && (
              <a
                className="btn btn-gold mt-6 inline-flex"
                target="_blank"
                rel="noreferrer"
                href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(envoi.resume)}`}
              >
                Envoyer aussi mes photos sur WhatsApp
              </a>
            )}
          </div>
        ) : (
          <form onSubmit={envoyer} className="rounded-xl bg-white p-6 md:p-8 shadow-sm space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Champ label="Date de l'événement">
                <input name="date" type="date" min={auj} required className="input-os" />
              </Champ>
              <Champ label="Nombre d'invités">
                <input
                  name="invites"
                  type="number"
                  min={1}
                  max={5000}
                  defaultValue={invites}
                  key={invites}
                  required
                  className="input-os"
                />
              </Champ>
            </div>
            <div>
              <div className="text-sm font-medium mb-2">Ce qui vous intéresse</div>
              <div className="grid gap-2 sm:grid-cols-2">
                {choix.map((c) => {
                  const on = coches.includes(c.id);
                  return (
                    <label
                      key={c.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition ${
                        on ? "border-gold bg-gold/5" : "border-charbon/15"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() =>
                          setCoches((l) => (on ? l.filter((x) => x !== c.id) : [...l, c.id]))
                        }
                        className="mt-1 accent-gold"
                      />
                      <span>
                        <b className="block text-sm font-medium">{c.id}</b>
                        <small className="text-charbon/60">{c.d}</small>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Champ label="Budget">
                <select name="budget" className="input-os">
                  {BUDGETS.map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </select>
              </Champ>
              <Champ label="Réception">
                <select
                  value={reception}
                  onChange={(x) => setReception(x.target.value)}
                  className="input-os"
                >
                  <option>Livraison sur le lieu</option>
                  <option>Retrait à l'atelier</option>
                  <option>Je ne sais pas encore</option>
                </select>
              </Champ>
            </div>
            {reception === "Livraison sur le lieu" && (
              <Champ label="Adresse de l'événement">
                <input
                  name="adresse"
                  placeholder="Ville ou adresse de la salle"
                  className="input-os"
                />
              </Champ>
            )}
            <Champ label="Votre projet">
              <textarea
                name="message"
                rows={4}
                maxLength={2000}
                placeholder="Thème, couleurs, allergies, idées… tout ce qui nous aide."
                className="input-os"
              />
            </Champ>
            <div className="grid gap-4 sm:grid-cols-2">
              <Champ label="Nom et prénom">
                <input
                  name="nom"
                  required
                  maxLength={80}
                  autoComplete="name"
                  className="input-os"
                />
              </Champ>
              <Champ label="Téléphone ou e-mail">
                <input name="contact" required maxLength={120} className="input-os" />
              </Champ>
            </div>
            {/* Piège à robots : invisible pour une personne. */}
            <input
              name="site"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="absolute -left-[9999px] h-0 w-0 opacity-0"
            />
            {erreur && <p className="text-sm text-red-700">{erreur}</p>}
            <button type="submit" className="btn btn-gold" disabled={envoi === "encours"}>
              {envoi === "encours" ? "Envoi…" : "Envoyer ma demande"}
            </button>
            <p className="text-sm text-charbon/60">
              C'est une demande de devis, pas une commande : rien n'est payé maintenant. Réponse
              sous 48 h ; un acompte de 30 % confirme ensuite la date.
            </p>
          </form>
        )}

        <div className="mt-12 grid gap-4 sm:grid-cols-3">
          <Info
            icone={<Check className="h-5 w-5" />}
            t="Réponse sous 48 h"
            d="Un devis détaillé, sans engagement."
          />
          <Info
            icone={<Truck className="h-5 w-5" />}
            t="Livraison ou retrait"
            d="Sur le lieu de l'événement en Île-de-France, ou à l'atelier."
          />
          <Info
            icone={<Heart className="h-5 w-5" />}
            t="Fait à l'atelier"
            d="Tout est préparé pour votre date, rien d'avance."
          />
        </div>

        {faq && faq.length > 0 && (
          <>
            <Titre>Questions fréquentes</Titre>
            <div className="space-y-3">
              {faq.map((q) => (
                <details key={q.q} className="rounded-lg bg-white p-5 shadow-sm">
                  <summary className="cursor-pointer font-medium">{q.q}</summary>
                  <p className="mt-3 text-charbon/70">{q.a}</p>
                </details>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Resultat({ n, l, s }: { n: number; l: string; s: string }) {
  return (
    <div className="rounded-lg bg-sand/60 p-4 text-center">
      <b className="block font-display text-3xl font-normal">{n}</b>
      <span className="block text-sm">{l}</span>
      <small className="text-charbon/60">{s}</small>
    </div>
  );
}

function Champ({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}

function Info({ icone, t, d }: { icone: React.ReactNode; t: string; d: string }) {
  return (
    <div className="flex gap-3 rounded-lg bg-white p-5 shadow-sm">
      <span className="text-gold">{icone}</span>
      <span>
        <b className="block font-medium">{t}</b>
        <small className="text-charbon/60">{d}</small>
      </span>
    </div>
  );
}
