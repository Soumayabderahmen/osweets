import { useState, type FormEvent } from "react";
import { Check } from "lucide-react";
import { submitDevis } from "@/api/evenements";
import { prixPack, type Evenement } from "@/lib/evenements";

const WHATSAPP = "33699466030";
const BUDGETS = [
  "Je souhaite être conseillé(e)",
  "Moins de 300 €",
  "300 – 600 €",
  "600 – 1 000 €",
  "1 000 – 2 500 €",
  "Plus de 2 500 €",
];

function Champ({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}

/**
 * Le formulaire de devis d'un événement (page « Demander un devis »).
 * La demande est enregistrée : elle arrive dans l'admin, « Demandes de devis ».
 */
export function DevisEvenement({
  e,
  pack,
  whatsapp,
}: {
  e: Evenement;
  /** Le pack choisi sur la page de l'événement (son id), ou « mesure ». */
  pack?: string;
  whatsapp: boolean;
}) {
  const depart = e.packs.find((x) => x.id === pack);
  const [packId, setPackId] = useState(depart ? depart.id : e.packs.length ? "mesure" : "");
  const choisi = e.packs.find((x) => x.id === packId);
  const [invites, setInvites] = useState(depart ? depart.invites : 80);
  const choix = [
    { id: "Sucré", d: "Gâteaux d'occasion, mignardises, kaak…", on: true },
    { id: "Salé", d: "Plateaux de 40 pièces", on: e.sale },
    {
      id: "Gâteau",
      d: e.gateau === "wedding-cakes" ? "Pièce montée ou wedding cake" : "Gâteau à thème",
      on: !!e.gateau,
    },
    { id: "Présentation", d: "Plateaux dorés et mise en place", on: e.presentation },
    ...(e.coffrets
      ? [{ id: "Coffrets cadeaux", d: "Pour vos équipes et vos clients", on: true }]
      : []),
  ];
  const [coches, setCoches] = useState<string[]>(choix.filter((c) => c.on).map((c) => c.id));
  const [reception, setReception] = useState("Livraison sur le lieu");
  const [envoi, setEnvoi] = useState<"" | "encours" | { numero: string; resume: string }>("");
  const [erreur, setErreur] = useState("");

  const auj = new Date().toISOString().slice(0, 10);

  async function envoyer(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    setErreur("");
    setEnvoi("encours");
    try {
      const r = await submitDevis({
        data: {
          event_slug: e.slug,
          client_name: v("nom"),
          contact: v("contact"),
          event_date: v("date"),
          guests: Number(v("invites")) || undefined,
          budget: v("budget"),
          reception,
          address: reception === "Livraison sur le lieu" ? v("adresse") : "",
          interests: coches,
          message: v("message"),
          pack: choisi ? choisi.nom : e.packs.length ? "Sur mesure" : "",
          site: v("site"),
        },
      });
      const resume = [
        `Bonjour, je viens d'envoyer la demande de devis ${r.number} (${e.nom}${choisi ? `, ${choisi.nom}` : ""}).`,
        `Date : ${v("date") || "à définir"} · ${v("invites")} invités`,
        `Intéressé(e) par : ${coches.join(", ")}`,
      ].join("\n");
      setEnvoi({ numero: r.number, resume });
    } catch (err) {
      setEnvoi("");
      setErreur(err instanceof Error ? err.message : "L'envoi n'a pas abouti. Réessayez.");
    }
  }

  return (
    <>
      {typeof envoi === "object" ? (
        <div className="rounded-xl bg-white p-8 shadow-sm text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-gold text-white">
            <Check className="h-7 w-7" />
          </div>
          <h3 className="font-display text-3xl mt-5">Demande envoyée</h3>
          <p className="mt-3 text-charbon/70">
            Merci ! Votre demande <b>{envoi.numero}</b> est bien arrivée à l'atelier. Nous vous
            répondons sous 48 h.
          </p>
          {whatsapp && (
            <a
              className="btn btn-gold mt-6 inline-flex"
              target="_blank"
              rel="noreferrer"
              href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(envoi.resume)}`}
            >
              Envoyer aussi mes photos sur WhatsApp
            </a>
          )}
        </div>
      ) : (
        <form onSubmit={envoyer} className="rounded-xl bg-white p-6 md:p-8 shadow-sm space-y-5">
          {e.packs.length > 0 && (
            <Champ label="Pack souhaité">
              <select
                value={packId}
                onChange={(x) => {
                  setPackId(x.target.value);
                  const p = e.packs.find((q) => q.id === x.target.value);
                  if (p) setInvites(p.invites);
                }}
                className="input-os"
              >
                {e.packs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nom} · jusqu'à {p.invites} invités · à partir de {prixPack(p.prix)}
                  </option>
                ))}
                <option value="mesure">Sur mesure : je compose ma table</option>
              </select>
            </Champ>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Champ label="Date de l'événement">
              <input name="date" type="date" min={auj} required className="input-os" />
            </Champ>
            <Champ label="Nombre d'invités">
              <input
                name="invites"
                type="number"
                min={1}
                max={5000}
                value={invites}
                onChange={(x) => setInvites(Number(x.target.value) || 0)}
                required
                className="input-os"
              />
            </Champ>
          </div>
          <div>
            <div className="text-sm font-medium mb-2">Ce qui vous intéresse</div>
            <div className="grid gap-2 sm:grid-cols-2">
              {choix.map((c) => {
                const on = coches.includes(c.id);
                return (
                  <label
                    key={c.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition ${
                      on ? "border-gold bg-gold/5" : "border-charbon/15"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() =>
                        setCoches((l) => (on ? l.filter((x) => x !== c.id) : [...l, c.id]))
                      }
                      className="mt-1 accent-gold"
                    />
                    <span>
                      <b className="block text-sm font-medium">{c.id}</b>
                      <small className="text-charbon/60">{c.d}</small>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Champ label="Budget">
              <select name="budget" className="input-os">
                {BUDGETS.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
            </Champ>
            <Champ label="Réception">
              <select
                value={reception}
                onChange={(x) => setReception(x.target.value)}
                className="input-os"
              >
                <option>Livraison sur le lieu</option>
                <option>Retrait à l'atelier</option>
                <option>Je ne sais pas encore</option>
              </select>
            </Champ>
          </div>
          {reception === "Livraison sur le lieu" && (
            <Champ label="Adresse de l'événement">
              <input
                name="adresse"
                placeholder="Ville ou adresse de la salle"
                className="input-os"
              />
            </Champ>
          )}
          <Champ label="Votre projet">
            <textarea
              name="message"
              rows={4}
              maxLength={2000}
              placeholder="Thème, couleurs, allergies, idées… tout ce qui nous aide."
              className="input-os"
            />
          </Champ>
          <div className="grid gap-4 sm:grid-cols-2">
            <Champ label="Nom et prénom">
              <input name="nom" required maxLength={80} autoComplete="name" className="input-os" />
            </Champ>
            <Champ label="Téléphone ou e-mail">
              <input name="contact" required maxLength={120} className="input-os" />
            </Champ>
          </div>
          {/* Piège à robots : invisible pour une personne. */}
          <input
            name="site"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="absolute -left-[9999px] h-0 w-0 opacity-0"
          />
          {erreur && <p className="text-sm text-red-700">{erreur}</p>}
          <button type="submit" className="btn btn-gold" disabled={envoi === "encours"}>
            {envoi === "encours" ? "Envoi…" : "Envoyer ma demande"}
          </button>
          <p className="text-sm text-charbon/60">
            C'est une demande de devis, pas une commande : rien n'est payé maintenant. Réponse sous
            48 h ; un acompte de 30 % confirme ensuite la date.
          </p>
        </form>
      )}
    </>
  );
}
