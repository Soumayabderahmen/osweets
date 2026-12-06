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

/** `sansPrix` : coché d'avance ou non, selon le réglage de l'admin. */
export const carteVide = (sansPrix = true): CarteCadeau => ({
  pour: "",
  message: "",
  de: "",
  sansPrix,
});

/** Le texte que lit l'atelier, par exemple « Pour Sarah : « Joyeux anniversaire ! » — de Soumaya · sans prix ». */
export function texteCarte(c: CarteCadeau, max = CARTE_MESSAGE_MAX): string {
  const pour = c.pour.trim().slice(0, CARTE_NOM_MAX);
  // La longueur se règle dans l'admin (100, 150 ou 200 caractères).
  const message = c.message.trim().slice(0, Math.min(max, 200));
  const de = c.de.trim().slice(0, CARTE_NOM_MAX);
  const parts = [
    `Carte${pour ? ` pour ${pour}` : ""}${message ? ` : « ${message} »` : ""}`,
    de ? `de ${de}` : "",
  ].filter(Boolean);
  return parts.join(" — ") + (c.sansPrix ? " · sans prix dans le colis" : "");
}
