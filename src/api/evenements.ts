import { createServerFn } from "@tanstack/react-start";

/**
 * La partie « Événements » (migration 037) : une page par événement, les
 * réglages de la page /evenements, et les demandes de devis.
 *
 * Lecture des événements publique (la boutique en vit) ; une demande de devis
 * s'envoie sans compte ; tout le reste est réservé à l'admin.
 */

export const GROUPES_EVENEMENT = ["Cérémonies", "Célébrations", "Professionnels"] as const;
export type GroupeEvenement = (typeof GROUPES_EVENEMENT)[number];

/** Un pack prêt (Mariage : Intime, Classique, Royal). Le prix est un « à partir de ». */
export interface PackEvenement {
  id: string;
  nom: string;
  invites: number;
  prix: number;
  image_key: string | null;
  image_url: string | null;
  contenu: string[];
  vedette: boolean;
}

export interface EvenementRow {
  slug: string;
  name: string;
  groupe: GroupeEvenement;
  description: string;
  card_text: string;
  image_key: string | null;
  image_url: string | null;
  visible: boolean;
  sweets: string[];
  savory: boolean;
  cake_page: string | null;
  presentation: boolean;
  gift_boxes: boolean;
  sweets_per_guest: number;
  savory_per_guest: number;
  packs: PackEvenement[];
  sort_order: number;
}

export interface EvenementConfig {
  page: { titre: string; texte: string; image_key?: string | null; image_url?: string | null };
  etapes: [string, string][];
  autre: { visible: boolean; titre: string; texte: string };
  whatsapp: boolean;
}

export interface EvenementsData {
  /** La base a-t-elle répondu ? Sinon, le site garde ce qui est écrit dans le code. */
  ok: boolean;
  evenements: EvenementRow[];
  config: EvenementConfig | null;
}

export const STATUTS_DEVIS = ["nouvelle", "envoye", "accepte", "refuse"] as const;
export type StatutDevis = (typeof STATUTS_DEVIS)[number];

export interface DevisRow {
  id: number;
  number: string;
  event_slug: string | null;
  event_name: string;
  client_name: string;
  contact: string;
  event_date: string | null;
  guests: number | null;
  budget: string;
  reception: string;
  address: string;
  interests: string[];
  message: string;
  pack: string;
  status: StatutDevis;
  created_at: string;
}

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const texte = (v: unknown, max: number) =>
  String(v ?? "")
    .trim()
    .slice(0, max);

export const listEvenements = createServerFn({ method: "GET" }).handler(
  async (): Promise<EvenementsData> => {
    const { query, queryOne, isDatabaseConfigured } = await import("./db");
    const vide: EvenementsData = { ok: false, evenements: [], config: null };
    if (!isDatabaseConfigured()) return vide;
    try {
      const [evenements, config] = await Promise.all([
        query<EvenementRow>("SELECT * FROM public.evenements ORDER BY sort_order, name"),
        queryOne<{ data: EvenementConfig }>(
          "SELECT data FROM public.evenement_config WHERE id = 1",
        ),
      ]);
      return { ok: true, evenements, config: config?.data ?? null };
    } catch {
      // Base sans la migration 037 : le site garde ses événements écrits.
      return vide;
    }
  },
);

export interface EvenementInput {
  name?: string;
  groupe?: string;
  description?: string;
  card_text?: string;
  image_url?: string | null;
  visible?: boolean;
  sweets?: string[];
  savory?: boolean;
  cake_page?: string | null;
  presentation?: boolean;
  gift_boxes?: boolean;
  sweets_per_guest?: number;
  savory_per_guest?: number;
  packs?: PackEvenement[];
}

const slugifier = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

/** Vérifie et nettoie les packs envoyés par l'admin. */
function packsPropres(l: unknown): PackEvenement[] {
  if (!Array.isArray(l)) throw new Error("La liste des packs n'est pas valide.");
  if (l.length > 6) throw new Error("6 packs au plus.");
  const ids = new Set<string>();
  return l.map((x: Partial<PackEvenement>, i) => {
    const nom = texte(x?.nom, 60);
    if (!nom) throw new Error(`Pack ${i + 1} : il manque le nom.`);
    const invites = Number(x.invites);
    const prix = Number(x.prix);
    if (!Number.isInteger(invites) || invites < 1 || invites > 5000)
      throw new Error(`${nom} : nombre d'invités entre 1 et 5 000.`);
    if (!Number.isFinite(prix) || prix < 0 || prix > 100000)
      throw new Error(`${nom} : prix non valable.`);
    let id = slugifier(texte(x.id, 40) || nom) || `pack-${i + 1}`;
    while (ids.has(id)) id = `${id}-${i + 1}`;
    ids.add(id);
    return {
      id,
      nom,
      invites,
      prix: Math.round(prix * 100) / 100,
      image_key: x.image_key ? texte(x.image_key, 120) : null,
      image_url: x.image_url ? texte(x.image_url, 500) : null,
      contenu: (Array.isArray(x.contenu) ? x.contenu : [])
        .map((c) => texte(c, 120))
        .filter(Boolean)
        .slice(0, 12),
      vedette: !!x.vedette,
    };
  });
}

const entier = (v: unknown, min: number, max: number, quoi: string) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max)
    throw new Error(`${quoi} : entre ${min} et ${max}.`);
  return n;
};

/** Modifie un événement (repéré par son adresse). */
export const saveEvenement = createServerFn({ method: "POST" })
  .inputValidator((d: { slug: string; values: EvenementInput }) => d)
  .handler(async ({ data }): Promise<EvenementRow> => {
    const [{ query }, { requireAdmin }] = await Promise.all([import("./db"), import("./session")]);
    await requireAdmin();
    const v = data.values;
    const champs: [string, unknown][] = [];
    if (v.name !== undefined) {
      if (!v.name.trim()) throw new Error("Il manque le nom de l'événement.");
      champs.push(["name", texte(v.name, 80)]);
    }
    if (v.groupe !== undefined) {
      if (!GROUPES_EVENEMENT.includes(v.groupe as GroupeEvenement))
        throw new Error("Colonne du menu inconnue.");
      champs.push(["groupe", v.groupe]);
    }
    if (v.description !== undefined) champs.push(["description", texte(v.description, 300)]);
    if (v.card_text !== undefined) champs.push(["card_text", texte(v.card_text, 200)]);
    if (v.image_url !== undefined) champs.push(["image_url", v.image_url]);
    if (v.visible !== undefined) champs.push(["visible", !!v.visible]);
    if (v.sweets !== undefined) {
      if (!Array.isArray(v.sweets)) throw new Error("La liste des pâtisseries n'est pas valide.");
      const l = [...new Set(v.sweets.map(String))];
      if (l.length > 6) throw new Error("6 pâtisseries au plus.");
      champs.push(["sweets", l]);
    }
    if (v.savory !== undefined) champs.push(["savory", !!v.savory]);
    if (v.cake_page !== undefined) champs.push(["cake_page", v.cake_page || null]);
    if (v.presentation !== undefined) champs.push(["presentation", !!v.presentation]);
    if (v.gift_boxes !== undefined) champs.push(["gift_boxes", !!v.gift_boxes]);
    if (v.sweets_per_guest !== undefined)
      champs.push(["sweets_per_guest", entier(v.sweets_per_guest, 1, 15, "Pièces sucrées")]);
    if (v.savory_per_guest !== undefined)
      champs.push(["savory_per_guest", entier(v.savory_per_guest, 0, 15, "Pièces salées")]);
    if (v.packs !== undefined) champs.push(["packs", JSON.stringify(packsPropres(v.packs))]);
    if (!champs.length) throw new Error("Rien à enregistrer.");
    const rows = await query<EvenementRow>(
      `UPDATE public.evenements SET ${champs.map(([k], i) => `${k} = $${i + 2}`).join(", ")}
        WHERE slug = $1 RETURNING *`,
      [data.slug, ...champs.map(([, val]) => val)],
    );
    if (!rows[0]) throw new Error("Événement introuvable.");
    return rows[0];
  });

/** Crée un événement : un nom et sa colonne du menu. Il naît caché. */
export const createEvenement = createServerFn({ method: "POST" })
  .inputValidator((d: { name: string; groupe: string }) => d)
  .handler(async ({ data }): Promise<EvenementRow> => {
    const [{ query }, { requireAdmin }] = await Promise.all([import("./db"), import("./session")]);
    await requireAdmin();
    const name = texte(data.name, 80);
    if (!name) throw new Error("Il manque le nom de l'événement.");
    if (!GROUPES_EVENEMENT.includes(data.groupe as GroupeEvenement))
      throw new Error("Colonne du menu inconnue.");
    const slug = slugifier(name);
    if (!SLUG.test(slug)) throw new Error("Ce nom ne donne pas d'adresse valable.");
    const rows = await query<EvenementRow>(
      `INSERT INTO public.evenements (slug, name, groupe, visible, sort_order)
       VALUES ($1, $2, $3, false, (SELECT COALESCE(MAX(sort_order), 0) + 10 FROM public.evenements))
       ON CONFLICT (slug) DO NOTHING RETURNING *`,
      [slug, name, data.groupe],
    );
    if (!rows[0]) throw new Error(`Un événement « ${name} » existe déjà.`);
    return rows[0];
  });

/** Supprime un événement. Ses demandes de devis restent. */
export const deleteEvenement = createServerFn({ method: "POST" })
  .inputValidator((d: { slug: string }) => d)
  .handler(async ({ data }) => {
    const [{ query }, { requireAdmin }] = await Promise.all([import("./db"), import("./session")]);
    await requireAdmin();
    const rows = await query("DELETE FROM public.evenements WHERE slug = $1 RETURNING slug", [
      String(data.slug),
    ]);
    if (!rows[0]) throw new Error("Événement introuvable.");
    return { ok: true };
  });

export const saveEvenementConfig = createServerFn({ method: "POST" })
  .inputValidator((d: { config: EvenementConfig }) => d)
  .handler(async ({ data }) => {
    const [{ query }, { requireAdmin }] = await Promise.all([import("./db"), import("./session")]);
    await requireAdmin();
    const c = data.config;
    if (!c.page?.titre?.trim()) throw new Error("Il manque le titre de la page.");
    if (!Array.isArray(c.etapes) || c.etapes.length !== 4) throw new Error("Il faut 4 étapes.");
    const propre: EvenementConfig = {
      page: {
        titre: texte(c.page.titre, 80),
        texte: texte(c.page.texte, 300),
        image_key: c.page.image_key ?? null,
        image_url: c.page.image_url ?? null,
      },
      etapes: c.etapes.map(([t, d]) => [texte(t, 40), texte(d, 140)] as [string, string]),
      autre: {
        visible: !!c.autre?.visible,
        titre: texte(c.autre?.titre, 80),
        texte: texte(c.autre?.texte, 200),
      },
      whatsapp: !!c.whatsapp,
    };
    await query(
      `INSERT INTO public.evenement_config (id, data) VALUES (1, $1::jsonb)
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data`,
      [JSON.stringify(propre)],
    );
    return { ok: true };
  });

/* ---------------------------------------------------------------- demandes de devis */

export interface DevisInput {
  event_slug: string;
  client_name: string;
  contact: string;
  event_date?: string;
  guests?: number;
  budget?: string;
  reception?: string;
  address?: string;
  interests?: string[];
  message?: string;
  /** Le pack choisi (son nom), ou « Sur mesure ». */
  pack?: string;
  /** Champ piège : un humain ne le voit pas, un robot le remplit. */
  site?: string;
}

/** Une cliente envoie sa demande depuis la page d'un événement. */
export const submitDevis = createServerFn({ method: "POST" })
  .inputValidator((d: DevisInput) => d)
  .handler(async ({ data }): Promise<{ number: string }> => {
    const { query, queryOne } = await import("./db");
    if (data.site) return { number: "D-0000" };
    const client = texte(data.client_name, 80);
    const contact = texte(data.contact, 120);
    if (!client) throw new Error("Indiquez votre nom.");
    if (!contact) throw new Error("Indiquez un téléphone ou un e-mail.");
    const ev = await queryOne<{ slug: string; name: string }>(
      "SELECT slug, name FROM public.evenements WHERE slug = $1 AND visible",
      [String(data.event_slug)],
    );
    if (!ev) throw new Error("Cet événement n'est plus proposé.");
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(data.event_date ?? ""))
      ? String(data.event_date)
      : null;
    const guests = Number(data.guests);
    // Un garde-fou contre les envois en rafale.
    const recentes = await queryOne<{ n: string }>(
      "SELECT count(*) AS n FROM public.devis_demandes WHERE created_at > now() - interval '1 hour'",
    );
    if (Number(recentes?.n ?? 0) > 60)
      throw new Error("Trop de demandes en ce moment : réessayez dans quelques minutes.");
    const rows = await query<{ number: string }>(
      `WITH n AS (SELECT nextval(pg_get_serial_sequence('public.devis_demandes', 'id')) AS id)
       INSERT INTO public.devis_demandes
         (id, number, event_slug, event_name, client_name, contact, event_date, guests,
          budget, reception, address, interests, message, pack)
       SELECT n.id, 'D-' || lpad(n.id::text, 4, '0'), $1, $2, $3, $4, $5::date, $6, $7, $8, $9, $10, $11, $12
         FROM n RETURNING number`,
      [
        ev.slug,
        ev.name,
        client,
        contact,
        date,
        Number.isInteger(guests) && guests >= 1 && guests <= 5000 ? guests : null,
        texte(data.budget, 60),
        texte(data.reception, 60),
        texte(data.address, 200),
        (Array.isArray(data.interests) ? data.interests : []).map((x) => texte(x, 40)).slice(0, 8),
        texte(data.message, 2000),
        texte(data.pack, 80),
      ],
    );
    return { number: rows[0].number };
  });

export const listDevis = createServerFn({ method: "GET" }).handler(
  async (): Promise<DevisRow[]> => {
    const [{ query }, { requireAdmin }] = await Promise.all([import("./db"), import("./session")]);
    await requireAdmin();
    try {
      const rows = await query<DevisRow>(
        `SELECT id, number, event_slug, event_name, client_name, contact,
              to_char(event_date, 'YYYY-MM-DD') AS event_date, guests, budget, reception,
              address, interests, message, pack, status, created_at
         FROM public.devis_demandes ORDER BY created_at DESC LIMIT 500`,
      );
      return rows.map((r) => ({ ...r, created_at: new Date(r.created_at).toISOString() }));
    } catch {
      return [];
    }
  },
);

export const setDevisStatus = createServerFn({ method: "POST" })
  .inputValidator((d: { id: number; status: StatutDevis }) => d)
  .handler(async ({ data }) => {
    const [{ query }, { requireAdmin }] = await Promise.all([import("./db"), import("./session")]);
    await requireAdmin();
    if (!STATUTS_DEVIS.includes(data.status)) throw new Error("Statut inconnu.");
    const rows = await query(
      "UPDATE public.devis_demandes SET status = $2 WHERE id = $1 RETURNING id",
      [Number(data.id), data.status],
    );
    if (!rows[0]) throw new Error("Demande introuvable.");
    return { ok: true };
  });
