import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowRight, Check, Heart, Truck } from "lucide-react";
import { useCatalog } from "@/lib/catalog";
import { useSaleProducts } from "@/lib/sale";
import { useGateauxPages } from "@/lib/gateaux";
import { isPatisserieCategory } from "@/lib/patisserie-scope";
import {
  estimerEvenement,
  packPour,
  prixPack,
  useEvenements,
  type Evenement,
  type Pack,
} from "@/lib/evenements";
import { resolveProductImage } from "@/lib/product-assets";

const euro = (n: number) => `${n.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} €`;

function Titre({ children, id, eyebrow }: { children: string; id?: string; eyebrow?: string }) {
  return (
    <div id={id} className="mt-16 mb-6 scroll-mt-28">
      {eyebrow && (
        <div className="mb-2 text-[10px] tracking-[0.3em] uppercase text-gold font-medium">
          {eyebrow}
        </div>
      )}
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
  return <Contenu e={e} soeurs={enLigne} faq={faq} />;
}

function Contenu({
  e,
  soeurs,
  faq,
}: {
  e: Evenement;
  soeurs: Evenement[];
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
  const conseil = packPour(e.packs, invites);
  // Le pack conseillé ne s'allume qu'une fois le curseur touché.
  const [bouge, setBouge] = useState(false);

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
          <a
            href={e.packs.length ? "#packs" : "#preparons"}
            className="btn btn-gold mt-8 inline-flex"
          >
            {e.packs.length ? "Voir les packs" : "Découvrir"}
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

        {e.packs.length > 0 && (
          <>
            <Titre id="packs" eyebrow="Nos formules">{`Les packs ${e.nom}`}</Titre>
            <p className="-mt-2 mb-8 max-w-2xl text-charbon/70">
              Des formules complètes pour chaque taille d'événement. Chaque pack s'adapte : le devis
              final vient de l'atelier.
            </p>
            <div className="grid gap-6 md:grid-cols-3">
              {e.packs.map((p) => (
                <CartePack key={p.id} e={e} p={p} conseille={bouge && conseil?.id === p.id} />
              ))}
            </div>
            <p className="mt-6 text-center text-sm text-charbon/70">
              Vous avez une autre idée ?{" "}
              <Link
                to="/devis"
                search={{ evenement: e.slug, pack: "mesure" }}
                className="border-b border-gold text-gold-dark"
              >
                Composez votre table sur mesure
              </Link>
              .
            </p>
          </>
        )}

        <Titre id="preparons">
          {e.packs.length ? "Aussi à la carte" : "Ce que nous préparons"}
        </Titre>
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
              onChange={(x) => {
                setInvites(Number(x.target.value));
                setBouge(true);
              }}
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
          {conseil && (
            <div className="mt-5 flex flex-wrap items-center gap-3 rounded-lg bg-gold/10 px-4 py-3 text-sm">
              <Check className="h-4 w-4 flex-none text-gold" />
              <span>
                Pour <b>{invites} invités</b>, le <b>{conseil.nom}</b> est le plus adapté
                {invites > conseil.invites
                  ? ` (jusqu'à ${conseil.invites} invités : l'atelier l'agrandit)`
                  : ""}
                .
              </span>
              <Link
                to="/devis"
                search={{ evenement: e.slug, pack: conseil.id }}
                className="ml-auto border-b border-gold text-gold-dark whitespace-nowrap"
              >
                Le demander
              </Link>
            </div>
          )}
          <p className="mt-4 text-sm text-charbon/60">
            Une estimation pour vous guider ({e.parInvite} pièces sucrées par invité). Le devis
            précis vient de l'atelier.
          </p>
        </div>

        <div className="mt-16 flex flex-col gap-6 rounded-xl border border-gold/30 bg-[#e8dcc8] p-8 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-3xl">Vous préparez un événement ?</h2>
            <p className="mt-2 text-charbon/70">
              Parlez-nous de votre projet et recevez une proposition personnalisée.
            </p>
          </div>
          <Link
            to="/devis"
            search={{ evenement: e.slug }}
            className="inline-flex flex-none items-center gap-2 border-b border-gold/50 pb-1.5 text-xs uppercase tracking-[0.28em] text-gold-dark"
          >
            Demander un devis <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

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

function CartePack({ e, p, conseille }: { e: Evenement; p: Pack; conseille: boolean }) {
  return (
    <div
      className={`flex flex-col overflow-hidden rounded-xl bg-white shadow-sm border transition ${
        conseille
          ? "border-gold ring-2 ring-gold -translate-y-1"
          : p.vedette
            ? "border-gold shadow-lg"
            : "border-charbon/10"
      }`}
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-sand">
        {p.image && (
          <img src={p.image} alt={p.nom} className="absolute inset-0 h-full w-full object-cover" />
        )}
        {p.vedette && (
          <span className="absolute left-3 top-3 rounded-full bg-charbon px-3 py-1 text-[10px] uppercase tracking-[0.16em] text-ivory">
            Le plus choisi
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-6">
        <div className="text-[10px] tracking-[0.3em] uppercase text-gold font-medium">
          Jusqu'à {p.invites} invités
        </div>
        <h3 className="font-display text-3xl mt-2">{p.nom}</h3>
        <div className="mt-2 font-display text-2xl text-gold-dark">
          <small className="font-sans text-sm text-charbon/60">à partir de </small>
          {prixPack(p.prix)}
        </div>
        <ul className="mt-4 mb-6 space-y-2 text-sm">
          {p.contenu.map((c) => (
            <li key={c} className="flex gap-2">
              <Check className="mt-0.5 h-4 w-4 flex-none text-gold" />
              {c}
            </li>
          ))}
        </ul>
        <Link
          to="/devis"
          search={{ evenement: e.slug, pack: p.id }}
          className={`btn mt-auto w-full justify-center ${p.vedette ? "btn-gold" : "btn-outline-gold"}`}
        >
          Demander ce pack
        </Link>
      </div>
    </div>
  );
}
