import { boxPrice } from "@/lib/coffret";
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
 */

export interface FormatCoffret {
  pieces: number;
  nom: string;
  image: string;
  texte: string;
  prix: number;
  /** La page Composer, format déjà choisi (même forme d'adresse que le menu d'avant). */
  href: string;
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
}));

export const IMAGE_COFFRETS = imgReception;
