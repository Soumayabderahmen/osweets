import { useMemo } from "react";
import { CategoryPage, PhotoBanner, type ExtraFilterGroup } from "@/components/CategoryPage";
import { CarteUnivers, FilAriane, TitreSection } from "@/components/Univers";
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
      <FilAriane ici="Gâteaux" />

      <PhotoBanner
        title="Gâteaux"
        subtitle="L'art du gâteau, entre rigueur française et générosité tunisienne. Façonnés à la commande dans notre atelier."
        image={IMAGE_DEFAUT}
        eyebrow="Nos univers"
      />

      {colonnes.map(({ col, pages: liste }) => (
        <section key={col} className="container-os pt-12 lg:pt-16">
          <TitreSection titre={col} />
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
    <CarteUnivers
      to={p.href}
      image={p.image || IMAGE_DEFAUT}
      titre={p.title}
      n={n}
      compte={compte}
      texte={p.description}
      tag={p.tag !== "Boutique" ? p.tag : undefined}
    />
  );
}
