import { createServerFn } from "@tanstack/react-start";

/**
 * La partie « Coffrets & Cadeaux » (migration 036) : les formats de coffret et
 * les réglages de la carte cadeau, de l'emballage et de la page /cadeaux.
 *
 * Lecture publique (la boutique en vit) ; écriture réservée à l'admin.
 */

export interface CoffretRow {
  pieces: number;
  name: string;
  description: string;
  image_key: string | null;
  image_url: string | null;
  price: string | number;
  visible: boolean;
  featured: boolean;
  /** Les pâtisseries (slugs) retirées de ce coffret. */
  excluded: string[];
  sort_order: number;
}

export interface CoffretConfig {
  carte: { proposee: boolean; max: number; sansPrix: boolean };
  emballage: boolean;
  page: {
    titre: string;
    texte: string;
    note: string;
    image_key?: string | null;
    image_url?: string | null;
  };
  pro: {
    visible: boolean;
    titre: string;
    texte: string;
    image_key?: string | null;
    image_url?: string | null;
  };
}

export interface CoffretsData {
  /** La base a-t-elle répondu ? Sinon, le site garde ce qui est écrit dans le code. */
  ok: boolean;
  coffrets: CoffretRow[];
  config: CoffretConfig | null;
}

export const listCoffrets = createServerFn({ method: "GET" }).handler(
  async (): Promise<CoffretsData> => {
    const { query, queryOne, isDatabaseConfigured } = await import("./db");
    const vide: CoffretsData = { ok: false, coffrets: [], config: null };
    if (!isDatabaseConfigured()) return vide;
    try {
      const [coffrets, config] = await Promise.all([
        query<CoffretRow>("SELECT * FROM public.coffrets ORDER BY pieces"),
        queryOne<{ data: CoffretConfig }>("SELECT data FROM public.coffret_config WHERE id = 1"),
      ]);
      return {
        ok: true,
        coffrets: coffrets.map((c) => ({ ...c, pieces: Number(c.pieces) })),
        config: config?.data ?? null,
      };
    } catch {
      // Base sans la migration 036 : le site garde ses coffrets écrits.
      return vide;
    }
  },
);

export interface CoffretInput {
  name?: string;
  description?: string;
  image_url?: string | null;
  price?: number;
  visible?: boolean;
  featured?: boolean;
  excluded?: string[];
}

/** Modifie un coffret (repéré par son nombre de pièces). */
export const saveCoffret = createServerFn({ method: "POST" })
  .inputValidator((d: { pieces: number; values: CoffretInput }) => d)
  .handler(async ({ data }): Promise<CoffretRow> => {
    const [{ transaction }, { requireAdmin }] = await Promise.all([
      import("./db"),
      import("./session"),
    ]);
    await requireAdmin();
    const v = data.values;
    if (v.name !== undefined && !v.name.trim()) throw new Error("Il manque le nom du coffret.");
    if (v.price !== undefined && !(Number(v.price) > 0))
      throw new Error("Le prix n'est pas valide.");
    if (v.excluded !== undefined && !Array.isArray(v.excluded))
      throw new Error("La liste des pâtisseries n'est pas valide.");
    const champs: [string, unknown][] = [];
    if (v.name !== undefined) champs.push(["name", v.name.trim().slice(0, 80)]);
    if (v.description !== undefined) champs.push(["description", v.description.slice(0, 300)]);
    if (v.image_url !== undefined) champs.push(["image_url", v.image_url]);
    if (v.price !== undefined) champs.push(["price", Math.round(Number(v.price) * 100) / 100]);
    if (v.visible !== undefined) champs.push(["visible", v.visible]);
    if (v.featured !== undefined) champs.push(["featured", v.featured]);
    if (v.excluded !== undefined)
      champs.push(["excluded", [...new Set(v.excluded.map(String))].slice(0, 500)]);
    if (!champs.length) throw new Error("Rien à enregistrer.");
    return transaction(async (client) => {
      // Un seul coffret porte le badge « Le plus offert ».
      if (v.featured) await client.query("UPDATE public.coffrets SET featured = false");
      const res = await client.query<CoffretRow>(
        `UPDATE public.coffrets SET ${champs.map(([k], i) => `${k} = $${i + 2}`).join(", ")}
          WHERE pieces = $1 RETURNING *`,
        [data.pieces, ...champs.map(([, val]) => val)],
      );
      const row = res.rows[0];
      if (!row) throw new Error("Coffret introuvable.");
      return { ...row, pieces: Number(row.pieces) };
    });
  });

/**
 * Crée un coffret : un nombre de pièces, un nom, un prix. Il naît caché, le
 * temps d'ajouter sa photo et sa phrase ; ses pâtisseries sont celles de tous
 * les coffrets.
 */
export const createCoffret = createServerFn({ method: "POST" })
  .inputValidator((d: { pieces: number; name: string; price: number }) => d)
  .handler(async ({ data }): Promise<CoffretRow> => {
    const [{ query }, { requireAdmin }, { COFFRET_MIN, COFFRET_MAX }] = await Promise.all([
      import("./db"),
      import("./session"),
      import("@/lib/coffret"),
    ]);
    await requireAdmin();
    const pieces = Number(data.pieces);
    if (!Number.isInteger(pieces) || pieces < COFFRET_MIN || pieces > COFFRET_MAX)
      throw new Error(`Le nombre de pièces doit être entre ${COFFRET_MIN} et ${COFFRET_MAX}.`);
    const name = String(data.name ?? "")
      .trim()
      .slice(0, 80);
    if (!name) throw new Error("Il manque le nom du coffret.");
    const price = Math.round(Number(data.price) * 100) / 100;
    if (!(price > 0)) throw new Error("Le prix n'est pas valide.");
    const rows = await query<CoffretRow>(
      `INSERT INTO public.coffrets (pieces, name, price, visible, sort_order)
       VALUES ($1, $2, $3, false, $1)
       ON CONFLICT (pieces) DO NOTHING RETURNING *`,
      [pieces, name, price],
    );
    if (!rows[0]) throw new Error(`Un coffret de ${pieces} pièces existe déjà.`);
    return { ...rows[0], pieces: Number(rows[0].pieces) };
  });

/** Supprime un coffret. Les commandes déjà passées gardent leurs lignes. */
export const deleteCoffret = createServerFn({ method: "POST" })
  .inputValidator((d: { pieces: number }) => d)
  .handler(async ({ data }) => {
    const [{ query }, { requireAdmin }] = await Promise.all([import("./db"), import("./session")]);
    await requireAdmin();
    const rows = await query<{ pieces: number }>(
      "DELETE FROM public.coffrets WHERE pieces = $1 RETURNING pieces",
      [Number(data.pieces)],
    );
    if (!rows[0]) throw new Error("Coffret introuvable.");
    return { ok: true };
  });

export const saveCoffretConfig = createServerFn({ method: "POST" })
  .inputValidator((d: { config: CoffretConfig }) => d)
  .handler(async ({ data }) => {
    const [{ query }, { requireAdmin }] = await Promise.all([import("./db"), import("./session")]);
    await requireAdmin();
    const c = data.config;
    const max = Math.trunc(Number(c.carte?.max));
    if (![100, 150, 200].includes(max)) throw new Error("La longueur du message n'est pas valide.");
    if (!c.page?.titre?.trim()) throw new Error("Il manque le titre de la page.");
    const propre: CoffretConfig = {
      carte: { proposee: !!c.carte.proposee, max, sansPrix: !!c.carte.sansPrix },
      emballage: !!c.emballage,
      page: {
        titre: c.page.titre.trim().slice(0, 80),
        texte: (c.page.texte ?? "").slice(0, 300),
        note: (c.page.note ?? "").slice(0, 400),
        image_key: c.page.image_key ?? null,
        image_url: c.page.image_url ?? null,
      },
      pro: {
        visible: !!c.pro?.visible,
        titre: (c.pro?.titre ?? "").trim().slice(0, 80) || "Cadeaux d'entreprise",
        texte: (c.pro?.texte ?? "").slice(0, 300),
        image_key: c.pro?.image_key ?? null,
        image_url: c.pro?.image_url ?? null,
      },
    };
    await query(
      `INSERT INTO public.coffret_config (id, data) VALUES (1, $1::jsonb)
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data`,
      [JSON.stringify(propre)],
    );
    return { ok: true };
  });

/**
 * Le prix et l'état d'un coffret pour le serveur (panier, commande).
 * `null` : la table n'existe pas encore, on garde l'ancienne formule.
 */
export async function coffretsDuServeur(
  pieces: number[],
): Promise<Map<number, Pick<CoffretRow, "name" | "price" | "visible" | "excluded">> | null> {
  const { query } = await import("./db");
  try {
    const rows = await query<CoffretRow>(
      "SELECT pieces, name, price, visible, excluded FROM public.coffrets WHERE pieces = ANY($1::int[])",
      [pieces],
    );
    return new Map(rows.map((r) => [Number(r.pieces), r]));
  } catch {
    return null;
  }
}
