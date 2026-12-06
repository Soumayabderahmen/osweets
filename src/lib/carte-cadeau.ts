/*
 * La carte cadeau glissée dans un coffret : pour qui, le message, de la part
 * de qui, et si le prix doit rester hors du colis. Offerte, écrite à la main
 * par l'atelier.
 *
 * Elle voyage jusqu'à la commande sous forme de texte (`gift_message`),
 * pour que l'atelier la lise telle quelle dans l'admin.
 */

export interface CarteCadeau {
  pour: string;
  message: string;
  de: string;
  sansPrix: boolean;
}

export const CARTE_MESSAGE_MAX = 150;
export const CARTE_NOM_MAX = 40;

export const carteVide = (): CarteCadeau => ({ pour: "", message: "", de: "", sansPrix: true });

/** Le texte que lit l'atelier, par exemple « Pour Sarah : « Joyeux anniversaire ! » — de Soumaya · sans prix ». */
export function texteCarte(c: CarteCadeau): string {
  const pour = c.pour.trim().slice(0, CARTE_NOM_MAX);
  const message = c.message.trim().slice(0, CARTE_MESSAGE_MAX);
  const de = c.de.trim().slice(0, CARTE_NOM_MAX);
  const parts = [
    `Carte${pour ? ` pour ${pour}` : ""}${message ? ` : « ${message} »` : ""}`,
    de ? `de ${de}` : "",
  ].filter(Boolean);
  return parts.join(" — ") + (c.sansPrix ? " · sans prix dans le colis" : "");
}
