/**
 * L'ancienne formule de prix d'un coffret composé. Le prix vient maintenant de
 * la table `coffrets` (migration 036) ; cette formule ne sert plus que si la
 * base n'a pas encore la table, et comme prix conseillé d'un nouveau coffret.
 */
const UNIT_PRICE = 3.5;

export const boxPrice = (pieces: number) =>
  pieces * UNIT_PRICE + (pieces >= 36 ? 15 : pieces >= 24 ? 8 : pieces >= 18 ? 5 : 0);

/** Les bornes d'un coffret créé dans l'admin. */
export const COFFRET_MIN = 2;
export const COFFRET_MAX = 100;

/** Les six coffrets d'origine : les seuls valables tant que la table manque. */
export const FORMATS_HISTORIQUES = [6, 12, 18, 24, 36, 48];

/** « box-12 » → 12, ou `null` si ce n'est pas un coffret composé. */
export function boxPieces(slug: string): number | null {
  const m = slug.match(/^box-(\d{1,3})$/);
  if (!m) return null;
  const n = Number(m[1]);
  return n >= COFFRET_MIN && n <= COFFRET_MAX ? n : null;
}

/**
 * Ce coffret existe-t-il ? Avec la table : il doit y avoir une ligne (un
 * coffret supprimé n'existe plus). Sans la table : un des six d'origine.
 */
export function coffretExiste(pieces: number, table: Map<number, unknown> | null): boolean {
  return table ? table.has(pieces) : FORMATS_HISTORIQUES.includes(pieces);
}
