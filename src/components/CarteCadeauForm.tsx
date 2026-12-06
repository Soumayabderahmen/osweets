import { Heart } from "lucide-react";
import { CARTE_MESSAGE_MAX, CARTE_NOM_MAX, type CarteCadeau } from "@/lib/carte-cadeau";

/**
 * « C'est un cadeau » : une carte avec le prénom de la personne, votre
 * message et votre prénom, écrite à la main par l'atelier. Offerte.
 * L'aperçu se met à jour pendant qu'on écrit.
 */
export function CarteCadeauForm({
  actif,
  onActif,
  carte,
  onCarte,
  max = CARTE_MESSAGE_MAX,
}: {
  actif: boolean;
  onActif: (v: boolean) => void;
  carte: CarteCadeau;
  onCarte: (c: CarteCadeau) => void;
  /** Longueur du message, réglée dans l'admin. */
  max?: number;
}) {
  const champ =
    "mt-1.5 w-full rounded-lg border border-beige bg-ivory px-3 py-2.5 text-[15px] text-charbon outline-none focus:border-gold";
  const etiquette = "block text-[11px] uppercase tracking-[0.14em] text-charbon-soft";
  const maj = (k: keyof CarteCadeau, v: string | boolean) => onCarte({ ...carte, [k]: v });

  return (
    <div className="rounded-xl border border-beige bg-white" data-testid="carte-cadeau">
      <label className="flex cursor-pointer items-center gap-2.5 px-4 py-3.5 text-[15px] text-charbon">
        <input
          type="checkbox"
          checked={actif}
          onChange={(e) => onActif(e.target.checked)}
          className="h-[18px] w-[18px] accent-[var(--gold)]"
        />
        <Heart className="h-[18px] w-[18px] text-gold" />
        <span className="font-medium">C'est un cadeau</span>
        <span className="ml-auto text-[11px] uppercase tracking-[0.14em] text-gold">
          Carte offerte
        </span>
      </label>

      {actif && (
        <div className="grid gap-3 px-4 pb-4">
          <label className={etiquette}>
            Pour
            <input
              value={carte.pour}
              maxLength={CARTE_NOM_MAX}
              onChange={(e) => maj("pour", e.target.value)}
              placeholder="Prénom de la personne"
              className={champ}
            />
          </label>
          <label className={etiquette}>
            Votre message
            <textarea
              value={carte.message}
              maxLength={max}
              onChange={(e) => maj("message", e.target.value)}
              rows={3}
              placeholder="Joyeux anniversaire ! Avec toute mon affection…"
              className={`${champ} resize-y`}
            />
            <span className="mt-1 block text-right normal-case tracking-normal">
              {Math.max(0, max - carte.message.length)} caractères restants
            </span>
          </label>
          <label className={etiquette}>
            De la part de
            <input
              value={carte.de}
              maxLength={CARTE_NOM_MAX}
              onChange={(e) => maj("de", e.target.value)}
              placeholder="Votre prénom"
              className={champ}
            />
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-charbon">
            <input
              type="checkbox"
              checked={carte.sansPrix}
              onChange={(e) => maj("sansPrix", e.target.checked)}
              className="h-4 w-4 accent-[var(--gold)]"
            />
            Ne pas mettre le prix dans le colis
          </label>
          <div
            className="rounded-lg border border-dashed border-gold bg-sable px-5 py-4 text-center font-display"
            aria-label="Aperçu de la carte"
          >
            <p className="text-lg text-gold">Pour {carte.pour.trim() || "…"}</p>
            <p className="my-2 whitespace-pre-wrap break-words italic text-charbon">
              {carte.message.trim() || "Votre message apparaîtra ici."}
            </p>
            {carte.de.trim() && <p className="text-sm text-charbon-soft">— {carte.de.trim()}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
