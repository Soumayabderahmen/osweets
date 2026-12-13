import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import {
  GROUPES_EVENEMENT,
  listEvenements,
  type EvenementConfig,
  type EvenementRow,
  type EvenementsData,
  type GroupeEvenement,
  type PackEvenement,
} from "@/api/evenements";
import { resolveProductImage } from "@/lib/product-assets";

/**
 * La partie « Événements » du site, telle que l'admin la règle (migration 037).
 * Si la base ne répond pas, le site garde les événements écrits ici.
 */

export { GROUPES_EVENEMENT };
export type { GroupeEvenement, PackEvenement };

/** Un pack tel que le site l'affiche : avec sa photo résolue. */
export interface Pack extends PackEvenement {
  image: string;
}

export interface Evenement {
  slug: string;
  nom: string;
  groupe: GroupeEvenement;
  texte: string;
  carte: string;
  image: string;
  imageKey: string | null;
  imageUrl: string | null;
  visible: boolean;
  sucre: string[];
  sale: boolean;
  gateau: string | null;
  presentation: boolean;
  coffrets: boolean;
  parInvite: number;
  saleParInvite: number;
  packs: Pack[];
  href: string;
}

const ligne = (
  slug: string,
  name: string,
  groupe: GroupeEvenement,
  description: string,
  card_text: string,
  image_key: string,
  sweets: string[],
  cake_page: string | null,
  o: Partial<EvenementRow> = {},
): EvenementRow => ({
  slug,
  name,
  groupe,
  description,
  card_text,
  image_key,
  image_url: null,
  visible: true,
  sweets,
  savory: true,
  cake_page,
  presentation: true,
  gift_boxes: false,
  sweets_per_guest: 3,
  savory_per_guest: 3,
  packs: [],
  sort_order: 0,
  ...o,
});

const pack = (
  id: string,
  nom: string,
  invites: number,
  prix: number,
  image_key: string,
  contenu: string[],
  vedette = false,
): PackEvenement => ({ id, nom, invites, prix, image_key, image_url: null, contenu, vedette });

/** Les packs du Mariage : les mêmes que la migration 038. */
const PACKS_MARIAGE: PackEvenement[] = [
  pack("intime", "Pack Intime", 50, 850, "p-kaak-warka.jpg", [
    "200 baklawas pistache",
    "100 kaak warka signature",
    "100 makrouds aux dattes",
    "Présentation buffet doré",
    "Livraison Île-de-France",
  ]),
  pack(
    "classique",
    "Pack Classique",
    100,
    1650,
    "wedding-buffet.jpg",
    [
      "Pièce montée 3 étages (parfum au choix)",
      "400 baklawas pistache",
      "200 kaak warka",
      "200 mignardises assorties",
      "200 makrouds",
      "Buffet mise en scène + arche dorée",
      "Service & livraison inclus",
    ],
    true,
  ),
  pack("royal", "Pack Royal", 200, 3200, "plateau-or-assortiment-signature.jpg", [
    "Pièce montée 5 étages personnalisée",
    "Buffet oriental complet (8 variétés, 1 500 pièces)",
    "Bar à dattes & fruits secs",
    "Mise en scène complète (présentoirs dorés, fleurs)",
    "Service & livraison",
    "Dégustation préalable offerte",
  ]),
];

/** Les événements écrits : les mêmes que les migrations 037 et 038. */
export const EVENEMENTS_ECRITS: EvenementRow[] = [
  ligne(
    "mariage",
    "Mariage",
    "Cérémonies",
    "La table sucrée et salée de votre mariage, de la pièce montée aux mignardises.",
    "Pièce montée, gâteaux d'occasion, plateaux salés et mise en place.",
    "wedding-buffet.jpg",
    ["kaak-warka", "samsa-moelleuse", "mignardises-pistache-noisette", "assortiment-special"],
    "wedding-cakes",
    { sweets_per_guest: 5, packs: PACKS_MARIAGE },
  ),
  ligne(
    "fiancailles",
    "Fiançailles",
    "Cérémonies",
    "Un plateau somptueux pour la khotba et les fiançailles.",
    "Plateaux dorés de gâteaux d'occasion, mignardises et salé.",
    "p-kaak-warka.jpg",
    ["kaak-warka", "mignardises-pistache-noisette", "kaak-louz", "assortiment-special"],
    "wedding-cakes",
    { sweets_per_guest: 5 },
  ),
  ligne(
    "circoncision",
    "Circoncision / Thour",
    "Cérémonies",
    "Les douceurs de la fête du thour, pour toute la famille.",
    "Gâteaux d'occasion, plateaux salés et gâteau de fête.",
    "plateau-or-assortiment-signature.jpg",
    ["kaak-warka", "samsa-moelleuse", "assortiment-special", "bechkoutou"],
    "anniversaire",
    { sweets_per_guest: 4 },
  ),
  ligne(
    "anniversaire",
    "Anniversaire",
    "Célébrations",
    "Le gâteau, les douceurs et le salé pour souffler les bougies.",
    "Gâteau à thème, cupcakes, mignardises et salé.",
    "cake-vanille.jpg",
    ["mignardises-pistache-noisette", "sable", "libanais"],
    "anniversaire",
    { presentation: false },
  ),
  ligne(
    "baby-shower",
    "Baby Shower",
    "Célébrations",
    "Des douceurs tendres pour accueillir bébé.",
    "Mignardises, cupcakes, gâteau et petites bouchées salées.",
    "p-mignardises.jpg",
    ["mignardises-pistache-noisette", "sable", "libanais"],
    "cupcakes",
  ),
  ligne(
    "gender-reveal",
    "Gender Reveal",
    "Célébrations",
    "Le gâteau surprise qui révèle la couleur, et la table autour.",
    "Gâteau surprise rose ou bleu, mignardises et salé.",
    "cake-pistache.jpg",
    ["mignardises-pistache-noisette", "sable"],
    "anniversaire",
    { presentation: false, visible: false },
  ),
  ligne(
    "entreprise",
    "Événement d'entreprise",
    "Professionnels",
    "Séminaires, inaugurations, fêtes de fin d'année : buffet et coffrets à votre image.",
    "Buffet sucré et salé, coffrets cadeaux pour vos équipes et clients.",
    "coffret-or-noix-chocolat-or.jpg",
    ["mignardises-pistache-noisette", "kaak-warka", "bechkoutou"],
    null,
    { gift_boxes: true },
  ),
].map((r, i) => ({ ...r, sort_order: (i + 1) * 10 }));

export const CONFIG_ECRITE: EvenementConfig = {
  page: {
    titre: "Événements",
    texte:
      "Mariages, fiançailles, anniversaires, entreprises : nous préparons votre table sucrée et salée.",
    image_key: "wedding-buffet.jpg",
    image_url: null,
  },
  etapes: [
    ["Votre événement", "La date, le lieu et le nombre d'invités."],
    ["Votre table", "Sucré, salé, gâteau, présentation : cochez ce qui vous intéresse."],
    ["Notre proposition", "L'atelier vous répond sous 48 h avec un devis détaillé."],
    ["C'est réservé", "Un acompte de 30 % confirme la date."],
  ],
  autre: {
    visible: true,
    titre: "Un événement qui n'est pas dans la liste",
    texte: "Décrivez-le : l'atelier vous propose une table à votre image.",
  },
  whatsapp: true,
};

export function evenementsQuery() {
  return {
    queryKey: ["evenements"] as const,
    queryFn: () => listEvenements(),
    staleTime: 60_000,
    retry: false,
  };
}

export function versEvenement(r: EvenementRow): Evenement {
  return {
    slug: r.slug,
    nom: r.name,
    groupe: r.groupe,
    texte: r.description,
    carte: r.card_text,
    image: resolveProductImage(r.image_url, r.image_key),
    imageKey: r.image_key,
    imageUrl: r.image_url,
    visible: r.visible,
    sucre: r.sweets ?? [],
    sale: r.savory,
    gateau: r.cake_page,
    presentation: r.presentation,
    coffrets: r.gift_boxes,
    parInvite: r.sweets_per_guest,
    saleParInvite: r.savory_per_guest,
    packs: (r.packs ?? []).map((x) => ({
      ...x,
      image: resolveProductImage(x.image_url, x.image_key),
    })),
    href: `/evenements/${r.slug}`,
  };
}

/** Les événements et la page, de la base si elle répond, sinon ceux écrits ici. */
export function appliquerEvenements(data: EvenementsData | undefined): {
  tous: Evenement[];
  config: EvenementConfig;
} {
  const lignes = data?.ok ? data.evenements : EVENEMENTS_ECRITS;
  return {
    tous: [...lignes].sort((a, b) => a.sort_order - b.sort_order).map(versEvenement),
    config: (data?.ok && data.config) || CONFIG_ECRITE,
  };
}

export function useEvenements(): {
  tous: Evenement[];
  enLigne: Evenement[];
  config: EvenementConfig;
  /** La base a-t-elle répondu ? (Avant sa réponse, on montre ce qui est écrit.) */
  charge: boolean;
} {
  const q = useQuery(evenementsQuery());
  return useMemo(() => {
    const { tous, config } = appliquerEvenements(q.data);
    return { tous, enLigne: tous.filter((e) => e.visible), config, charge: !q.isPending };
  }, [q.data, q.isPending]);
}

/** « Combien prévoir ? » : une estimation pour guider, pas un prix. */
export function estimerEvenement(
  e: Pick<Evenement, "parInvite" | "saleParInvite" | "sale" | "gateau">,
  invites: number,
) {
  const sucre = invites * e.parInvite;
  const sale = e.sale ? invites * e.saleParInvite : 0;
  return {
    sucre,
    kg: Math.max(1, Math.round(sucre / 30)),
    plateaux: sale ? Math.ceil(sale / 40) : 0,
    parts: e.gateau ? invites : 0,
  };
}

/** Le pack conseillé pour un nombre d'invités : le plus petit qui suffit, sinon le plus grand. */
export function packPour<T extends { invites: number }>(packs: T[], invites: number): T | null {
  if (!packs.length) return null;
  const tries = [...packs].sort((a, b) => a.invites - b.invites);
  return tries.find((x) => x.invites >= invites) ?? tries[tries.length - 1];
}

/** « 1 650 € » : les prix des packs, sans centimes quand il n'y en a pas. */
export const prixPack = (n: number) =>
  `${n.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} €`;
