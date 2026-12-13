import { Link } from "@tanstack/react-router";
import { Heart, ShoppingBag, User, Menu, X, ChevronDown, ArrowUpRight } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useShop } from "@/lib/shop-store";
import { useCoffrets, type FormatCoffret } from "@/lib/coffrets";
import { formatPrice } from "@/lib/shop-store";
import { useCollections } from "@/lib/collections";
import { useCatalog } from "@/lib/catalog";
import { useGateauxMenu } from "@/lib/gateaux";
import { GROUPES_EVENEMENT, useEvenements, type Evenement } from "@/lib/evenements";
import { saleShortLine, useSaleProducts } from "@/lib/sale";
import { useSeasonKeys } from "@/lib/seasons-hook";
import { usePageBanner } from "@/lib/banners";
import { patisserieMenuGroups } from "@/lib/patisserie-menu";
import { COOKIES_LOCATION, FEATURES, PICKUP_BY_APPOINTMENT_ENABLED } from "@/config/site";

// Visuals (real Ö' Sweets photos)
import imgMignardisesMariage from "@/assets/mignardises-tulle-mariage.jpg";
// imgPastillesPistache retiré : plus utilisé après masquage de la carte Gâteaux placeholder.
// NOTE: pas de photo confirmée pour "sables-tartinable-fond" ni "plateau-noir-assortiment-large"
// ni "collection-aid-plateau-detail" ni "plateau-or-amandes-detail" — placeholder utilisé.

type MegaCol = { title: string; items: { to: string; label: string; highlight?: boolean }[] };
type MegaCard = { image?: string; title: string; text?: string; cta: string; to: string };
type BottomCta = { label: string; to: string };
type NavEntry = {
  label: string;
  to: string;
  cols?: MegaCol[];
  card?: MegaCard;
  /** Plusieurs cartes à droite (ex. les deux plateaux salés). */
  cards?: MegaCard[];
  extraBlock?: { title: string; text: string; ctaLabel: string; to: string; image?: string };
  bottomCta?: BottomCta;
  /** Panneau en vignettes photo (Coffrets & Cadeaux) au lieu des colonnes, sur ordinateur. */
  coffrets?: boolean;
  /** Colonnes remplies avec les événements en ligne (admin). */
  evenements?: boolean;
};

// ─────────────────────────────────────────────────────────────
// Menu 1 — Pâtisserie Tunisienne
// Les collections viennent de la base : voir `usePatisserieCols()`.
// ─────────────────────────────────────────────────────────────

/**
 * Les colonnes du menu Pâtisserie, construites à partir des collections
 * réellement publiées.
 *
 * Une collection masquée quand elle est vide (`empty_behavior = 'hide'`)
 * disparaît du menu tant qu'elle n'a pas de produit : c'est le choix fait
 * dans le back-office, et il doit se voir ici aussi.
 */
function usePatisserieCols(): MegaCol[] {
  const collections = useCollections();
  const catalogue = useCatalog();
  const saisons = Array.from(useSeasonKeys(), (key) => ({ key }));

  const { pastries, occasions } = patisserieMenuGroups(collections, catalogue, saisons);

  const cols: MegaCol[] = [
    {
      title: "Nos pâtisseries",
      items: pastries.map((c) => ({ to: c.path, label: c.label })),
    },
  ];
  if (occasions.length) {
    cols.push({
      title: "Occasions",
      items: occasions.map((c) => ({ to: c.path, label: c.label })),
    });
  }
  return cols;
}

// ─────────────────────────────────────────────────────────────
// Menu 2 — Gâteaux
// COOKIES_LOCATION contrôle l'emplacement de Cookies (voir config/site.ts)
// ─────────────────────────────────────────────────────────────

const gateauxCols: MegaCol[] = [
  {
    title: "Nos gâteaux",
    items: [
      { to: "/gateaux/gateaux-de-voyage", label: "Gâteaux de voyage" },
      { to: "/gateaux/entremets", label: "Entremets" },
      { to: "/gateaux/cheesecake", label: "Cheesecakes" },
      { to: "/gateaux/tiramisu", label: "Tiramisus" },
      { to: "/gateaux/tartes", label: "Tartes" },
      { to: "/gateaux/fraisier", label: "Fraisiers" },
    ],
  },
  {
    title: "Formats individuels",
    items: [
      { to: "/gateaux/bento", label: "Bento Cakes" },
      { to: "/gateaux/fondants", label: "Fondants individuels" },
      { to: "/gateaux/verrines", label: "Verrines" },
      { to: "/gateaux/cupcakes", label: "Cupcakes" },
      ...(COOKIES_LOCATION === "gateaux" ? [{ to: "/gateaux/cookies", label: "Cookies" }] : []),
    ],
  },
  {
    title: "Célébrations & sur mesure",
    items: [
      { to: "/gateaux/anniversaire", label: "Gâteaux d'anniversaire" },
      { to: "/gateaux/wedding-cakes", label: "Wedding Cakes" },
      // Les packs (mariage, fiançailles, circoncision) sont dans le menu Événements.
      { to: "/gateaux/fin-annee", label: "Gâteaux de fin d'année" },
      { to: "/gateaux/configurer", label: "Configurer mon gâteau →", highlight: true },
    ],
  },
];

// ─────────────────────────────────────────────────────────────
// Menu 3 — Coffrets (un seul configurateur derrière CTA)
// ─────────────────────────────────────────────────────────────
// Les coffrets en ligne, réglés dans l'admin (migration 036).
const coffretsCols = (coffrets: FormatCoffret[]): MegaCol[] => [
  {
    title: "Nos coffrets",
    items: coffrets.map((c) => ({ to: c.href, label: `${c.nom} · ${c.pieces} pièces` })),
  },
  {
    title: "Sur mesure",
    items: [{ to: "/composer", label: "Composer mon coffret" }],
  },
  {
    title: "Professionnels",
    items: [
      { to: "/evenements/entreprise", label: "Cadeaux d'entreprise" },
      { to: "/offre-professionnelle", label: "Demander une offre →", highlight: true },
    ],
  },
];

// ─────────────────────────────────────────────────────────────
// Menu 4 — Salé
// ─────────────────────────────────────────────────────────────
/**
 * Le menu Salé : les plateaux de l'admin, avec leur photo, leur nombre de
 * pièces et leur prix. Un plateau ajouté ou masqué là-bas change le menu.
 */
function useSaleMenu(): { cols: MegaCol[]; cards: MegaCard[] } {
  const plateaux = useSaleProducts();
  return useMemo(
    () => ({
      cols: [
        {
          title: "Plateaux salés",
          items: [
            ...plateaux.map((p) => ({
              to: `/produits/${p.slug}`,
              label: p.pieces ? `${p.name} · ${p.pieces} pièces` : p.name,
            })),
            { to: "/devis", label: "Demander un devis →", highlight: true },
          ],
        },
      ],
      cards: plateaux.slice(0, 2).map((p) => ({
        image: p.image || undefined,
        title: p.name,
        text: saleShortLine(p),
        cta: "Voir le plateau",
        to: `/produits/${p.slug}`,
      })),
    }),
    [plateaux],
  );
}

// ─────────────────────────────────────────────────────────────
// Menu 5 — Cadeaux
// ─────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────
// Menu 6 — Événements
// ─────────────────────────────────────────────────────────────
// Les événements en ligne, réglés dans l'admin (migration 037), rangés par colonne.
const evenementsCols = (evenements: Evenement[]): MegaCol[] =>
  GROUPES_EVENEMENT.map((g) => ({
    title: g,
    items: [
      ...evenements.filter((e) => e.groupe === g).map((e) => ({ to: e.href, label: e.nom })),
      ...(g === "Professionnels"
        ? [
            { to: "/offre-professionnelle", label: "Offre professionnelle" },
            { to: "/creation-sur-mesure", label: "Création sur mesure →", highlight: true },
          ]
        : []),
    ],
  })).filter((c) => c.items.length);

// ─────────────────────────────────────────────────────────────
// Nav assembly
// ─────────────────────────────────────────────────────────────
const NAV_BASE: NavEntry[] = [
  {
    label: "Pâtisserie Tunisienne",
    to: "/patisserie",
  },
  {
    label: "Gâteaux",
    to: "/gateaux",
    cols: gateauxCols,
    // Carte visuelle masquée : aucune vraie photo de gâteau entier Ö' Sweets
    // n'est encore disponible. À réactiver dès qu'une photo est fournie.
    bottomCta: { label: "Voir tous les gâteaux →", to: "/gateaux" },
  },
  {
    // Coffrets et cadeaux ne font qu'un : chaque coffret s'offre, avec une carte.
    label: "Coffrets & Cadeaux",
    to: "/cadeaux",
    cols: coffretsCols([]),
    coffrets: true,
    bottomCta: { label: "Voir tous les coffrets →", to: "/cadeaux" },
  },
  {
    label: "Salé",
    to: "/sale",
    // Colonnes et cartes : les plateaux de l'admin (voir useSaleMenu).
    bottomCta: { label: "Voir les plateaux salés →", to: "/sale" },
  },
  {
    label: "Événements",
    to: "/evenements",
    cols: evenementsCols([]),
    evenements: true,
    extraBlock: {
      title: "Vous préparez un événement ?",
      text: "Parlez-nous de votre projet et recevez une proposition personnalisée.",
      ctaLabel: "Demander un devis →",
      to: "/devis",
      image: imgMignardisesMariage,
    },
  },

  // Lien simple : la page La Maison réunit histoire, savoir-faire, atelier et engagements.
  {
    label: "La Maison",
    to: "/la-maison",
  },
  {
    label: "Contact",
    to: "/contact",
  },
];

// ─────────────────────────────────────────────────────────────
// Header component
// ─────────────────────────────────────────────────────────────
export function Header() {
  const { cartCount, favorites, openCart } = useShop();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [pastHairline, setPastHairline] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const navItemRefs = useRef<Record<string, HTMLLIElement | null>>({});
  /** Décalage gauche du panneau — il se centre sous son entrée de menu. */
  const [panelLeft, setPanelLeft] = useState<number | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
      setPastHairline(window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!hovered) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setHovered(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hovered]);

  // Lock body scroll + Escape to close when mobile drawer open
  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMobileOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  const openMega = (label: string) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    const li = navItemRefs.current[label];
    const head = headerRef.current;
    if (li && head) {
      const item = li.getBoundingClientRect();
      const base = head.getBoundingClientRect();
      // Centré sous l'entrée, puis ramené dans la fenêtre s'il déborde.
      const width = label === "Pâtisserie Tunisienne" ? 580 : 780;
      const raw = item.left - base.left + item.width / 2 - width / 2;
      setPanelLeft(Math.min(Math.max(raw, 16), Math.max(base.width - width - 16, 16)));
    }
    setHovered(label);
  };
  const scheduleClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setHovered(null), 120);
  };

  /*
   * Le menu Pâtisserie est le seul dont le contenu vient de la base. Les
   * autres univers gardent leur liste écrite : ils ne sont pas migrés, et
   * ce chantier ne les concerne pas.
   */
  const colsPatisserie = usePatisserieCols();
  // Menu Gâteaux : les pages réglées dans l'admin (ordre, visibles), sinon celles du code.
  const colsGateaux = useGateauxMenu();
  const menuSale = useSaleMenu();
  const megaPatisserie = usePageBanner("patisserie-mega-menu-occasions");
  const { enLigne: coffretsEnLigne } = useCoffrets();
  const { enLigne: evenementsEnLigne } = useEvenements();
  const NAV = useMemo(
    () =>
      NAV_BASE.map((n) =>
        n.coffrets
          ? { ...n, cols: coffretsCols(coffretsEnLigne) }
          : n.evenements
            ? { ...n, cols: evenementsCols(evenementsEnLigne) }
            : n.label === "Salé"
              ? { ...n, cols: menuSale.cols, cards: menuSale.cards }
              : n.label === "Gâteaux" && colsGateaux
                ? { ...n, cols: colsGateaux }
                : n.label === "Pâtisserie Tunisienne"
                  ? {
                      ...n,
                      cols: colsPatisserie,
                      card: megaPatisserie.image
                        ? {
                            image: megaPatisserie.image,
                            title: megaPatisserie.title || "L'atelier",
                            text: megaPatisserie.subtitle || "Fait main",
                            cta: "",
                            to: "/patisserie",
                          }
                        : undefined,
                    }
                  : n,
      ),
    [
      colsPatisserie,
      colsGateaux,
      coffretsEnLigne,
      evenementsEnLigne,
      menuSale,
      megaPatisserie.image,
      megaPatisserie.subtitle,
      megaPatisserie.title,
    ],
  );

  const current = NAV.find((n) => n.label === hovered);
  const isPatisserie = current?.label === "Pâtisserie Tunisienne";

  return (
    <header
      ref={headerRef}
      className={`sticky top-0 z-40 bg-ivory/95 backdrop-blur-md transition-shadow ${
        pastHairline ? "shadow-[0_4px_24px_-12px_rgba(42,35,32,0.18)]" : "border-b border-beige/60"
      }`}
      onMouseLeave={scheduleClose}
    >
      {/* Top row : tagline left · logo center · icons right */}
      <div
        className={`container-os grid grid-cols-3 items-center transition-all ${scrolled ? "py-2.5" : "py-4"}`}
      >
        {/* Left — hamburger (mobile) + tagline (desktop) */}
        <div className="flex items-center gap-3 justify-start">
          <button
            onClick={() => setMobileOpen(true)}
            className="lg:hidden p-2 -ml-2"
            aria-label="Ouvrir le menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span
            className="hidden lg:inline-block text-[10px] tracking-[0.32em] uppercase text-charbon/70 font-medium"
            title={
              PICKUP_BY_APPOINTMENT_ENABLED
                ? "Retrait sur rendez-vous à Évry-Courcouronnes"
                : undefined
            }
          >
            Pâtisserie · Évry-Courcouronnes
          </span>
        </div>

        {/* Center — logo */}
        <div className="flex justify-center">
          <Link to="/" className="flex flex-col items-center leading-none">
            <span className="font-display leading-none text-charbon text-2xl lg:text-[30px]">
              Ö' Sweets
            </span>
            <span className="hidden sm:flex items-center gap-2 mt-1.5 text-[8px] tracking-[0.4em] uppercase text-gold font-medium">
              <span className="h-px w-4 bg-gold" />
              Pâtisserie
              <span className="h-px w-4 bg-gold" />
            </span>
          </Link>
        </div>

        {/* Right — icons (ordre : compte → favoris → panier) */}
        <div className="flex items-center justify-end gap-1 md:gap-2">
          <Link
            to="/mon-compte"
            className="hidden p-2.5 text-charbon transition-colors hover:text-gold md:inline-flex"
            aria-label="Mon compte"
          >
            <User className="h-[18px] w-[18px]" strokeWidth={1.5} />
          </Link>
          {FEATURES.favorites && (
            <Link
              to="/favoris"
              className="relative p-2.5 text-charbon transition-colors hover:text-gold"
              aria-label="Favoris"
            >
              <Heart className="h-[18px] w-[18px]" strokeWidth={1.5} />
              {favorites.length > 0 && (
                <span className="absolute right-1 top-1 grid h-4 w-4 place-items-center rounded-full bg-gold text-[10px] font-medium text-white">
                  {favorites.length}
                </span>
              )}
            </Link>
          )}
          <button
            type="button"
            onClick={openCart}
            className="relative p-2.5 text-charbon transition-colors hover:text-gold"
            aria-label="Panier"
          >
            <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.5} />
            {cartCount > 0 && (
              <span className="absolute right-1 top-1 grid h-4 w-4 place-items-center rounded-full bg-gold text-[10px] font-medium text-white">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Nav row — centered under logo */}
      <nav className="hidden border-t border-beige lg:block">
        <ul className="container-os flex items-center justify-center gap-5 py-3 text-[11px] font-medium uppercase tracking-[0.2em] text-charbon xl:gap-8">
          {NAV.map((item) => {
            const active = hovered === item.label;
            return (
              <li
                key={item.label}
                ref={(el) => {
                  navItemRefs.current[item.label] = el;
                }}
                onMouseEnter={() => openMega(item.label)}
                onFocus={() => openMega(item.label)}
              >
                <Link
                  to={item.to}
                  className={`relative inline-flex items-center gap-1 py-2 transition ${active ? "opacity-55" : "hover:opacity-55"}`}
                  activeProps={{ className: "border-b border-charbon" }}
                >
                  {item.label}
                  {item.cols && <ChevronDown className="h-3 w-3 opacity-60" />}

                  <span
                    className={`absolute left-0 right-0 -bottom-0.5 h-px bg-gold origin-center transition-transform ${active ? "scale-x-100" : "scale-x-0"}`}
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Mega menu overlay — carte flottante */}
      {current?.cols && (
        <div
          onMouseEnter={() => openMega(current.label)}
          onMouseLeave={scheduleClose}
          className={`hidden lg:block absolute top-full z-50 pt-3 ${
            isPatisserie ? "" : "left-1/2 -translate-x-1/2"
          }`}
          style={isPatisserie ? { left: Math.max(panelLeft ?? 0, 0) } : undefined}
        >
          <div
            className={`max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-beige bg-white shadow-[0_30px_70px_-25px_rgba(42,35,32,0.28)] ${
              isPatisserie ? "animate-fade-up" : "animate-in fade-in duration-150"
            }`}
            style={{
              width: isPatisserie
                ? current.card?.image
                  ? 580
                  : 388
                : current.coffrets
                  ? 860
                  : 780,
            }}
          >
            {current.coffrets ? (
              <PanneauCoffrets fermer={() => setHovered(null)} bas={current.bottomCta} />
            ) : isPatisserie ? (
              <div
                data-testid="patisserie-mega-menu"
                className="grid"
                style={{
                  gridTemplateColumns: current.card?.image
                    ? current.cols.length > 1
                      ? "205fr 183fr 336fr"
                      : "1fr 1.6fr"
                    : `repeat(${current.cols.length}, minmax(0, 1fr))`,
                }}
              >
                {current.cols.map((col, i) => (
                  <div
                    key={col.title}
                    data-menu-group={i === 0 ? "pastries" : "occasions"}
                    className={`min-w-0 px-6 py-7 ${i > 0 ? "border-l border-beige" : ""}`}
                  >
                    <h3 className="mb-7 font-display text-[10px] uppercase tracking-[0.22em] text-gold">
                      {col.title}
                    </h3>
                    <ul className="space-y-0.5">
                      {col.items.map((l) => (
                        <li key={l.to + l.label}>
                          <Link
                            to={l.to}
                            onClick={() => setHovered(null)}
                            className="group flex items-center justify-between gap-2 py-3 normal-case tracking-normal text-charbon transition-colors hover:text-gold"
                          >
                            <span className="min-w-0 break-words text-[14px]">{l.label}</span>
                            <ArrowUpRight className="h-4 w-4 shrink-0 text-charbon-soft/40 transition-colors group-hover:text-gold" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}

                {/* Photo décorative pleine hauteur — aucun lien */}
                {current.card?.image && (
                  <div
                    data-menu-image
                    className="relative overflow-hidden border-l border-beige bg-sable"
                  >
                    <img
                      src={current.card.image}
                      alt={megaPatisserie.label || current.card.title}
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-charbon/25 to-transparent" />
                    <div className="absolute bottom-5 left-5">
                      <p className="text-[9px] uppercase tracking-[0.25em] text-ivory/80">
                        {current.card.title}
                      </p>
                      {current.card.text && (
                        <p className="mt-1 font-display text-lg text-ivory">{current.card.text}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              // ─── Layout standard (autres menus) ───
              <>
                <div className="grid grid-cols-12 gap-0 py-2">
                  <div
                    className={`grid ${current.card || current.cards?.length || current.extraBlock ? "col-span-8" : "col-span-12"} ${({ 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4" } as Record<number, string>)[Math.min(Math.max(current.cols.length, 1), 4)]}`}
                  >
                    {current.cols.map((col, i) => (
                      <div
                        key={col.title}
                        className={`p-7 ${i > 0 ? "border-l border-beige" : ""}`}
                      >
                        <h3 className="text-[10px] tracking-[0.22em] uppercase text-gold mb-5 font-display">
                          {col.title}
                        </h3>
                        <ul>
                          {col.items.map((l) =>
                            l.highlight ? (
                              <li key={l.to + l.label}>
                                <Link
                                  to={l.to}
                                  onClick={() => setHovered(null)}
                                  className="inline-block py-2.5 text-sm normal-case tracking-normal text-gold font-medium border-b border-gold/40 pb-0.5"
                                >
                                  {l.label}
                                </Link>
                              </li>
                            ) : (
                              <li key={l.to + l.label}>
                                <Link
                                  to={l.to}
                                  onClick={() => setHovered(null)}
                                  className="group flex items-center justify-between gap-2 py-2.5 text-[15px] normal-case tracking-normal text-charbon transition-colors hover:text-gold"
                                >
                                  {l.label}
                                  <ArrowUpRight className="h-4 w-4 shrink-0 text-charbon-soft/40 transition-colors group-hover:text-gold" />
                                </Link>
                              </li>
                            ),
                          )}
                        </ul>
                      </div>
                    ))}
                  </div>

                  {(current.card || current.cards?.length || current.extraBlock) && (
                    <div className="col-span-4 space-y-4 p-7">
                      {[...(current.card ? [current.card] : []), ...(current.cards ?? [])].map(
                        (card) => (
                          <Link
                            key={card.to}
                            to={card.to}
                            onClick={() => setHovered(null)}
                            className="block group"
                          >
                            <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-sable">
                              {card.image ? (
                                <img
                                  src={card.image}
                                  alt={card.title}
                                  loading="lazy"
                                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                                />
                              ) : (
                                <div className="w-full h-full grid place-items-center text-[11px] uppercase tracking-[0.25em] text-charbon/40 text-center px-6">
                                  Photo à venir
                                </div>
                              )}
                              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-charbon/70 to-transparent p-4">
                                <div className="font-display text-white text-lg leading-tight">
                                  {card.title}
                                </div>
                                {card.text && (
                                  <p className="text-white/80 text-xs mt-1 font-light">
                                    {card.text}
                                  </p>
                                )}
                                <span className="mt-2 inline-block text-[10px] tracking-[0.3em] uppercase text-gold-light border-b border-gold-light/60 pb-0.5">
                                  {card.cta} →
                                </span>
                              </div>
                            </div>
                          </Link>
                        ),
                      )}
                      {current.extraBlock && (
                        <div className="rounded-xl bg-beige border border-gold/30 p-5">
                          <div className="font-display text-lg leading-tight">
                            {current.extraBlock.title}
                          </div>
                          <p className="mt-1.5 text-xs text-charbon/70 font-light">
                            {current.extraBlock.text}
                          </p>
                          <Link
                            to={current.extraBlock.to}
                            onClick={() => setHovered(null)}
                            className="mt-3 inline-block text-[10px] tracking-[0.3em] uppercase text-gold border-b border-gold/60 pb-0.5"
                          >
                            {current.extraBlock.ctaLabel}
                          </Link>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                {current.bottomCta && (
                  <div className="border-t border-beige bg-sand/40">
                    <div className="px-8 py-3 flex justify-end">
                      <Link
                        to={current.bottomCta.to}
                        onClick={() => setHovered(null)}
                        className="text-[11px] tracking-[0.28em] uppercase text-gold hover:text-charbon transition"
                      >
                        {current.bottomCta.label}
                      </Link>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Mobile drawer — rendered via portal to escape header's backdrop-filter containing block */}
      {mounted &&
        createPortal(
          <div
            className={`lg:hidden fixed inset-0 z-[80] transition-opacity duration-300 ${
              mobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
            }`}
            aria-hidden={!mobileOpen}
          >
            {/* Backdrop */}
            <button
              type="button"
              aria-label="Fermer le menu"
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-charbon/50 backdrop-blur-[2px]"
            />

            {/* Panel */}
            <aside
              className={`absolute inset-y-0 left-0 w-[88%] max-w-[380px] bg-ivory shadow-xl flex flex-col transition-transform duration-300 ease-out ${
                mobileOpen ? "translate-x-0" : "-translate-x-full"
              }`}
              role="dialog"
              aria-label="Menu principal"
            >
              {/* Sticky header */}
              <div className="shrink-0 flex items-center justify-between px-5 py-4 border-b border-border bg-ivory">
                <Link
                  to="/"
                  onClick={() => setMobileOpen(false)}
                  className="flex flex-col leading-none"
                >
                  <span className="font-display text-2xl tracking-[0.04em]">Ö' Sweets</span>
                  <span className="text-[9px] tracking-[0.4em] uppercase text-gold mt-1">
                    Pâtisserie
                  </span>
                </Link>
                <button
                  onClick={() => setMobileOpen(false)}
                  aria-label="Fermer"
                  className="p-2 -mr-2"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              {/* Scrollable body */}
              <nav
                className="flex-1 overflow-y-auto overscroll-contain px-5 py-4"
                style={{ WebkitOverflowScrolling: "touch" }}
              >
                <ul className="divide-y divide-border">
                  {NAV.map((item) => {
                    const expanded = mobileExpanded === item.label;
                    const hasChildren = !!item.cols?.length;
                    return (
                      <li key={item.label}>
                        {hasChildren ? (
                          <button
                            type="button"
                            onClick={() => setMobileExpanded(expanded ? null : item.label)}
                            aria-expanded={expanded}
                            className="w-full flex items-center justify-between py-4 tracking-[0.2em] uppercase text-sm text-charbon text-left"
                          >
                            <span>{item.label}</span>
                            <ChevronDown
                              className={`h-4 w-4 shrink-0 transition-transform ${
                                expanded ? "rotate-180 text-gold" : ""
                              }`}
                            />
                          </button>
                        ) : (
                          <Link
                            to={item.to}
                            onClick={() => setMobileOpen(false)}
                            className="flex items-center justify-between py-4 tracking-[0.2em] uppercase text-sm text-charbon"
                          >
                            {item.label}
                          </Link>
                        )}

                        {hasChildren && (
                          <div
                            className={`grid transition-all duration-300 ease-out ${
                              expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                            }`}
                          >
                            <div className="overflow-hidden">
                              <div className="pb-4 space-y-4">
                                <Link
                                  to={item.to}
                                  onClick={() => setMobileOpen(false)}
                                  className="block text-[11px] tracking-[0.22em] uppercase text-gold"
                                >
                                  → Voir tout {item.label}
                                </Link>
                                {item.cols!.map((col) => (
                                  <div
                                    key={col.title}
                                    data-menu-group={
                                      item.to === "/patisserie"
                                        ? col === item.cols![0]
                                          ? "pastries"
                                          : "occasions"
                                        : undefined
                                    }
                                  >
                                    <div className="text-[10px] tracking-[0.28em] uppercase text-charbon/50 mb-2">
                                      {col.title}
                                    </div>
                                    <ul className="space-y-1">
                                      {col.items.map((l) => (
                                        <li key={l.to + l.label}>
                                          <Link
                                            to={l.to}
                                            onClick={() => setMobileOpen(false)}
                                            className={`block py-2 text-sm ${
                                              l.highlight
                                                ? "text-gold font-medium"
                                                : "text-charbon/80"
                                            }`}
                                          >
                                            {l.label}
                                          </Link>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-6 pt-6 border-t border-border flex flex-wrap items-center gap-4 text-sm text-charbon/70">
                  <Link
                    to="/mon-compte"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex items-center gap-2"
                  >
                    <User className="h-4 w-4" /> Mon compte
                  </Link>
                  {FEATURES.favorites && (
                    <Link
                      to="/favoris"
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex items-center gap-2"
                    >
                      <Heart className="h-4 w-4" /> Favoris
                    </Link>
                  )}
                </div>

                <div className="mt-6 text-[11px] text-charbon/55 leading-relaxed">
                  Pâtisserie · Évry-Courcouronnes
                  <br />
                  Retrait sur rendez-vous
                </div>
              </nav>

              {/* Sticky bottom CTAs */}
              <div className="shrink-0 border-t border-border bg-ivory px-5 py-4 grid gap-2.5">
                <Link
                  to="/composer"
                  onClick={() => setMobileOpen(false)}
                  className="btn btn-gold justify-center"
                >
                  Composer mon coffret
                </Link>
                <Link
                  to="/devis"
                  onClick={() => setMobileOpen(false)}
                  className="btn btn-outline-gold justify-center"
                >
                  Demander un devis
                </Link>
              </div>
            </aside>
          </div>,
          document.body,
        )}
    </header>
  );
}

/** Le menu Coffrets & Cadeaux sur ordinateur : les coffrets en vignettes, le reste à droite. */
function PanneauCoffrets({ fermer, bas }: { fermer: () => void; bas?: BottomCta }) {
  const { enLigne } = useCoffrets();
  const lienDroite = (to: string, label: string) => (
    <Link
      to={to}
      onClick={fermer}
      className="group flex items-center justify-between gap-2 py-2 text-[15px] normal-case tracking-normal text-charbon transition-colors hover:text-gold"
    >
      {label}
      <ArrowUpRight className="h-4 w-4 shrink-0 text-charbon-soft/40 transition-colors group-hover:text-gold" />
    </Link>
  );
  const titre = (t: string) => (
    <h3 className="mb-2 font-display text-[10px] uppercase tracking-[0.22em] text-gold">{t}</h3>
  );
  return (
    <div data-testid="coffrets-mega-menu" className="grid grid-cols-[1fr_260px]">
      <div className="px-7 py-6">
        <h3 className="mb-4 font-display text-[10px] uppercase tracking-[0.22em] text-gold">
          Nos coffrets
        </h3>
        <div className="grid grid-cols-3 gap-3.5">
          {enLigne.map((c) => (
            <Link
              key={c.pieces}
              to={c.href}
              onClick={fermer}
              className="block overflow-hidden rounded-xl border border-beige bg-ivory normal-case tracking-normal transition hover:-translate-y-0.5 hover:border-gold"
            >
              <img
                src={c.image}
                alt=""
                loading="lazy"
                className="aspect-[16/10] w-full object-cover"
              />
              <span className="grid gap-0.5 px-3 pb-3 pt-2">
                <span className="font-display text-base text-charbon">
                  {c.nom.replace("Coffret ", "")}
                </span>
                <span className="text-xs text-charbon-soft">
                  {c.pieces} pièces · {formatPrice(c.prix)}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </div>
      <div className="grid content-start gap-5 border-l border-beige px-6 py-6">
        <Link
          to="/composer"
          onClick={fermer}
          className="flex gap-2.5 rounded-xl bg-sable p-3.5 normal-case tracking-normal"
        >
          <Heart className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
          <span className="grid gap-1">
            <span className="text-sm font-medium text-charbon">Tous nos coffrets s'offrent</span>
            <span className="text-[12.5px] leading-snug text-charbon-soft">
              Carte offerte, avec le prénom et votre message écrit à la main.
            </span>
          </span>
        </Link>
        <div>
          {titre("Sur mesure")}
          {lienDroite("/composer", "Composer mon coffret")}
        </div>
        <div>
          {titre("Professionnels")}
          {lienDroite("/evenements/entreprise", "Cadeaux d'entreprise")}
          <Link
            to="/offre-professionnelle"
            onClick={fermer}
            className="mt-1 inline-block border-b border-gold/40 pb-0.5 text-sm font-medium normal-case tracking-normal text-gold"
          >
            Demander une offre →
          </Link>
        </div>
      </div>
      {bas && (
        <div className="col-span-2 flex justify-end border-t border-beige bg-sand/40 px-8 py-3">
          <Link
            to={bas.to}
            onClick={fermer}
            className="text-[11px] uppercase tracking-[0.28em] text-gold hover:text-charbon"
          >
            {bas.label}
          </Link>
        </div>
      )}
    </div>
  );
}
