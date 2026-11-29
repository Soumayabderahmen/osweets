import { Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { CategoryPage, PhotoBanner, type ExtraFilterGroup } from "@/components/CategoryPage";
import { Reveal } from "@/components/Reveal";
import { useCatalog } from "@/lib/catalog";
import { pageDuGateau, useGateauxPages, type PageGateau } from "@/lib/gateaux";
import { GATEAU_COLONNES } from "@/data/gateaux";
import { resolveProductImage } from "@/lib/product-assets";

/*
 * La partie « Gâteaux » du site, construite comme la Pâtisserie Tunisienne :
 * une page d'entrée (les pages du menu, en cartes) et une page par sorte de
 * gâteau (bandeau, onglets, filtres, mêmes cartes produit, même panier).
 * Pages, gâteaux, prix et photos viennent de l'admin (migration 034).
 */

const IMAGE_DEFAUT = resolveProductImage(null, "cat-cakes.jpg");

/** Une page de gâteaux en vente : Cheesecakes, Cupcakes… */
export function PageGateauxCategorie({ page }: { page: string }) {
  const pages = useGateauxPages();
  const catalogue = useCatalog();
  const p = pages.find((x) => x.key === page);
  const produits = useMemo(
    () => catalogue.filter((x) => x.category === "gateau" && pageDuGateau(x) === page),
    [catalogue, page],
  );
  const formats = useMemo(
    () => [...new Set(produits.map((x) => x.weight).filter(Boolean) as string[])],
    [produits],
  );
  const extraFilters: ExtraFilterGroup[] = useMemo(
    () =>
      formats.length > 1
        ? [
            {
              id: "format",
              label: "Format",
              type: "multi",
              get: (x) => x.weight ?? null,
              options: formats.map((f) => ({ value: f, label: f })),
            },
          ]
        : [],
    [formats],
  );
  const titre = p?.title ?? "Gâteaux";
  // Onglets : les pages en vente de la même colonne du menu, comme la Pâtisserie.
  const soeurs = pages.filter(
    (x) => x.visible && x.tag === "Boutique" && x.column === (p?.column ?? ""),
  );

  return (
    <CategoryPage
      jsonLdPath={p?.href ?? `/gateaux/${page}`}
      title={titre}
      subtitle={p?.description}
      heroImage={p?.image || IMAGE_DEFAUT}
      bannerEyebrow={p?.column ?? "Gâteaux"}
      breadcrumb={[
        { label: "Accueil", to: "/" },
        { label: "Gâteaux", to: "/gateaux" },
        { label: titre },
      ]}
      products={produits}
      filters={{ stock: false, price: true, allergens: false }}
      extraFilters={extraFilters}
      tabs={
        soeurs.length > 1
          ? soeurs.map((x) => ({ label: x.title, to: x.href, active: x.key === page }))
          : undefined
      }
      emptyState={
        <p className="py-16 text-center text-charbon-soft">
          Aucun gâteau pour le moment sur cette page.
        </p>
      }
    />
  );
}

/** La page d'entrée des Gâteaux : les pages du menu, colonne par colonne. */
export function GateauxIndex() {
  const pages = useGateauxPages();
  const catalogue = useCatalog();
  const compte = useMemo(() => {
    const out = new Map<string, number>();
    for (const x of catalogue)
      if (x.category === "gateau") out.set(pageDuGateau(x), (out.get(pageDuGateau(x)) ?? 0) + 1);
    return out;
  }, [catalogue]);
  const visibles = pages.filter((p) => p.visible);
  const colonnes = [...new Set([...GATEAU_COLONNES, ...visibles.map((p) => p.column)])]
    .map((col) => ({ col, pages: visibles.filter((p) => p.column === col) }))
    .filter((c) => c.pages.length);
  let n = 0;

  return (
    <div className="bg-background min-h-[60vh]">
      <div className="container-os py-6">
        <nav className="text-xs text-charbon-soft" aria-label="Fil d'ariane">
          <ol className="flex flex-wrap items-center gap-1">
            <li className="flex items-center gap-1">
              <Link to="/" className="transition-colors hover:text-gold">
                Accueil
              </Link>
              <ChevronRight className="h-3 w-3 text-charbon-soft/50" />
            </li>
            <li>
              <span className="text-charbon" aria-current="page">
                Gâteaux
              </span>
            </li>
          </ol>
        </nav>
      </div>

      <PhotoBanner
        title="Gâteaux"
        subtitle="L'art du gâteau, entre rigueur française et générosité tunisienne. Façonnés à la commande dans notre atelier."
        image={IMAGE_DEFAUT}
        eyebrow="Nos univers"
      />

      {colonnes.map(({ col, pages: liste }) => (
        <section key={col} className="container-os pt-12 lg:pt-16">
          <div className="mb-8 text-center">
            <h2 className="font-display text-3xl text-charbon">{col}</h2>
            <span className="mx-auto mt-4 block h-px w-12 bg-gold" />
          </div>
          <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {liste.map((p) => {
              n += 1;
              return <CarteGateaux key={p.key} p={p} n={n} nb={compte.get(p.key) ?? 0} />;
            })}
          </div>
        </section>
      ))}
      <div className="pb-16" />
    </div>
  );
}

function CarteGateaux({ p, n, nb }: { p: PageGateau; n: number; nb: number }) {
  const compte =
    nb > 0
      ? `${nb} produit${nb > 1 ? "s" : ""}`
      : p.tag === "Sur mesure"
        ? "À composer"
        : p.tag === "Boutique"
          ? "Bientôt disponible"
          : "Sur demande";
  return (
    <Reveal delay={((n - 1) % 3) * 0.06}>
      <Link to={p.href} className="group block">
        <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-beige">
          <img
            src={p.image || IMAGE_DEFAUT}
            alt={p.title}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1100ms] ease-out group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-charbon/75 via-charbon/20 to-transparent" />
          <span className="absolute left-5 top-5 font-display text-lg text-ivory/90">
            {String(n).padStart(2, "0")}
          </span>
          {p.tag !== "Boutique" && (
            <span className="absolute right-5 top-5 rounded-full bg-ivory/90 px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-charbon">
              {p.tag}
            </span>
          )}
          {p.tag === "Boutique" && (
            <ArrowUpRight className="absolute right-5 top-5 h-5 w-5 -translate-y-1 text-ivory opacity-0 transition-all group-hover:translate-y-0 group-hover:opacity-100" />
          )}
          <div className="absolute inset-x-0 bottom-0 p-5">
            <h3 className="font-display text-2xl text-ivory">{p.title}</h3>
            <p className="mt-1 text-[11px] uppercase tracking-[0.18em] text-ivory/75">{compte}</p>
          </div>
        </div>
        <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-charbon-soft">
          {p.description}
        </p>
      </Link>
    </Reveal>
  );
}
