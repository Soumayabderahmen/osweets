import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { listCoffrets, type CoffretConfig, type CoffretsData } from "@/api/coffrets";
import { boxPrice } from "@/lib/coffret";
import { resolveProductImage } from "@/lib/product-assets";
import imgDegustation from "@/assets/coffret-or-citron-amande-tulle.jpg";
import imgDecouverte from "@/assets/coffret-or-croissants-pistache.jpg";
import imgPartage from "@/assets/coffret-or-mignardises-chocolat.jpg";
import imgPrestige from "@/assets/coffret-or-noix-chocolat-or.jpg";
import imgReception from "@/assets/cat-coffrets.jpg";
import imgRoyal from "@/assets/plateau-or-assortiment-signature.jpg";

/*
 * Les coffrets de la partie « Coffrets & Cadeaux ».
 *
 * Un coffret EST le cadeau : il n'y a plus de pages « idées cadeaux »
 * séparées. Chaque format ouvre la page Composer avec ce format déjà
 * choisi, et la cliente peut y ajouter une carte avec son message.
 *
 * L'admin règle tout (migration 036) : nom, phrase, photo, prix, en ligne,
 * pâtisseries retirées, carte cadeau, emballage, textes de la page. Si la
 * base ne répond pas, le site garde les valeurs écrites ici.
 */

export interface FormatCoffret {
  pieces: number;
  nom: string;
  image: string;
  texte: string;
  prix: number;
  /** La page Composer, format déjà choisi (même forme d'adresse que le menu d'avant). */
  href: string;
  visible: boolean;
  vedette: boolean;
  /** Les pâtisseries (slugs) retirées de ce coffret. */
  exclus: string[];
}

const lien = (pieces: number) => `/composer?size=%22${pieces}%22`;

export const COFFRETS: FormatCoffret[] = [
  [6, "Coffret Dégustation", imgDegustation, "Six pièces pour goûter, offrir ou se faire plaisir."],
  [12, "Coffret Découverte", imgDecouverte, "Douze pièces : le coffret qu'on offre le plus."],
  [18, "Coffret Partage", imgPartage, "Dix-huit pièces, à partager en famille."],
  [24, "Coffret Prestige", imgPrestige, "Vingt-quatre pièces dans le coffret doré."],
  [36, "Coffret Réception", imgReception, "Trente-six pièces pour recevoir."],
  [48, "Coffret Royal", imgRoyal, "Quarante-huit pièces : le grand coffret de fête."],
].map(([pieces, nom, image, texte]) => ({
  pieces: pieces as number,
  nom: nom as string,
  image: image as string,
  texte: texte as string,
  prix: boxPrice(pieces as number),
  href: lien(pieces as number),
  visible: true,
  vedette: pieces === 12,
  exclus: [],
}));

export const IMAGE_COFFRETS = imgReception;

export const CONFIG_COFFRETS: CoffretConfig = {
  carte: { proposee: true, max: 150, sansPrix: true },
  emballage: true,
  page: {
    titre: "Coffrets & Cadeaux",
    texte:
      "Nos pâtisseries dans leur coffret doré. Chacun s'offre, avec une carte et votre message.",
    note: "Chaque coffret est un cadeau. En composant votre coffret, cochez « C'est un cadeau » : nous glissons une carte avec le prénom de la personne et votre message, écrit à la main.",
    image_key: "cat-coffrets.jpg",
  },
  pro: {
    visible: true,
    titre: "Cadeaux d'entreprise",
    texte: "Coffrets à votre logo, avec votre message, pour vos clients et collaborateurs.",
    image_key: "cat-coffrets.jpg",
  },
};

export function coffretsQuery() {
  return {
    queryKey: ["coffrets"] as const,
    queryFn: () => listCoffrets(),
    staleTime: 60_000,
    retry: false,
  };
}

/** Les coffrets tels que l'admin les règle (tous, cachés compris). */
export function appliquerCoffrets(data: CoffretsData | undefined): FormatCoffret[] {
  if (!data?.ok || !data.coffrets.length) return COFFRETS;
  return data.coffrets.map((r) => {
    const ecrit = COFFRETS.find((c) => c.pieces === r.pieces);
    return {
      pieces: r.pieces,
      nom: r.name,
      texte: r.description,
      image: resolveProductImage(r.image_url, r.image_key) || ecrit?.image || IMAGE_COFFRETS,
      prix: Number(r.price),
      href: lien(r.pieces),
      visible: r.visible,
      vedette: r.featured,
      exclus: r.excluded ?? [],
    };
  });
}

export function useCoffrets(): {
  /** Tous les coffrets, cachés compris (pour retrouver celui d'une adresse). */
  tous: FormatCoffret[];
  /** Les coffrets en ligne, dans l'ordre du site. */
  enLigne: FormatCoffret[];
  config: CoffretConfig;
} {
  const data = useQuery(coffretsQuery()).data;
  return useMemo(() => {
    const tous = appliquerCoffrets(data);
    return {
      tous,
      enLigne: tous.filter((c) => c.visible),
      config: data?.ok && data.config ? data.config : CONFIG_COFFRETS,
    };
  }, [data]);
}

/** La photo d'un réglage de page (bandeau, carte « Professionnels »). */
export const imageConfig = (c: { image_key?: string | null; image_url?: string | null }) =>
  resolveProductImage(c.image_url, c.image_key) || IMAGE_COFFRETS;
