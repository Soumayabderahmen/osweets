import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { Reveal } from "@/components/Reveal";

/*
 * Les morceaux des pages d'entrée d'univers (Pâtisserie Tunisienne, Gâteaux,
 * Salé) : fil d'Ariane, titre de section, grande carte photo. Les trois
 * pages se ressemblent ainsi trait pour trait.
 */

export function FilAriane({ ici }: { ici: string }) {
  return (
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
              {ici}
            </span>
          </li>
        </ol>
      </nav>
    </div>
  );
}

/** Un titre de section centré, souligné d'un trait doré. */
export function TitreSection({ titre, sous }: { titre: string; sous?: string }) {
  return (
    <div className="mb-8 text-center">
      <h2 className="font-display text-3xl text-charbon">{titre}</h2>
      <span className="mx-auto mt-4 block h-px w-12 bg-gold" />
      {sous && <p className="mt-4 text-sm text-charbon-soft">{sous}</p>}
    </div>
  );
}

/** La grande carte photo d'une page d'entrée : numéro, titre, compte, accroche. */
export function CarteUnivers({
  to,
  image,
  titre,
  n,
  compte,
  texte,
  tag,
}: {
  to: string;
  image: string;
  titre: string;
  n: number;
  compte: string;
  texte?: string;
  /** Étiquette en haut à droite (« Sur mesure », « Nouveau »…). */
  tag?: string;
}) {
  return (
    <Reveal delay={((n - 1) % 3) * 0.06}>
      <Link to={to} className="group block">
        <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-beige">
          {image && (
            <img
              src={image}
              alt={titre}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1100ms] ease-out group-hover:scale-105"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-charbon/75 via-charbon/20 to-transparent" />
          <span className="absolute left-5 top-5 font-display text-lg text-ivory/90">
            {String(n).padStart(2, "0")}
          </span>
          {tag ? (
            <span className="absolute right-5 top-5 rounded-full bg-ivory/90 px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-charbon">
              {tag}
            </span>
          ) : (
            <ArrowUpRight className="absolute right-5 top-5 h-5 w-5 -translate-y-1 text-ivory opacity-0 transition-all group-hover:translate-y-0 group-hover:opacity-100" />
          )}
          <div className="absolute inset-x-0 bottom-0 p-5">
            <h3 className="font-display text-2xl text-ivory">{titre}</h3>
            <p className="mt-1 text-[11px] uppercase tracking-[0.18em] text-ivory/75">{compte}</p>
          </div>
        </div>
        {texte && (
          <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-charbon-soft">{texte}</p>
        )}
      </Link>
    </Reveal>
  );
}
