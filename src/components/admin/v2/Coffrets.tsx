import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  createCoffret,
  deleteCoffret,
  saveCoffret,
  saveCoffretConfig,
  type CoffretConfig,
  type CoffretInput,
} from "@/api/coffrets";
import { saveSettings } from "@/api/settings";
import { boxPrice, COFFRET_MAX, COFFRET_MIN } from "@/lib/coffret";
import { filterPatisserieRows } from "@/lib/patisserie-scope";
import {
  appliquerCoffrets,
  CONFIG_COFFRETS,
  imageConfig,
  type FormatCoffret,
} from "@/lib/coffrets";
import { adminImage } from "../core";
import { envoyerPhoto, Modale, PrixModifiable, ZonePhoto } from "./Gateaux";
import { Ic, Inter, euro, useV2 } from "./ui";

/*
 * « Coffrets & Cadeaux » dans l'admin, tel que le prototype validé
 * (prototype-admin/index.html) : dans le menu, un lien par coffret ; chaque
 * écran montre à droite ce que voit la cliente, avec des numéros qui
 * renvoient au réglage.
 *
 *   Coffrets              → tous les coffrets, un clic ouvre la fiche
 *     • Dégustation…      → la fiche d'un coffret
 *   Carte & emballage     → pour tous les coffrets
 *   Page Coffrets & Cadeaux
 */

/* ---------------------------------------------------------------- outils */

function useCoffretsAdmin() {
  const { cof, rechargerCof } = useV2();
  const formats = useMemo(() => appliquerCoffrets(cof ?? undefined), [cof]);
  const config = cof?.ok && cof.config ? cof.config : CONFIG_COFFRETS;
  return { ok: !!cof?.ok, formats, config, recharger: rechargerCof };
}

/** Les pâtisseries qui vont d'office dans les coffrets (comme la page Composer). */
function usePatisseriesDuCoffret() {
  const { ctx } = useV2();
  return useMemo(
    () =>
      filterPatisserieRows(ctx.produits).filter(
        (r) =>
          r.published &&
          !r.draft &&
          !r.archived &&
          !r.no_cart &&
          !r.hide_price &&
          Number(r.price) > 0,
      ),
    [ctx.produits],
  );
}

const allerAuBloc = (n: number) => {
  const el = document.querySelector<HTMLElement>(`[data-cf-bloc="${n}"]`);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  el.classList.add("vise");
  setTimeout(() => el.classList.remove("vise"), 1600);
};

export function Bloc({
  n,
  titre,
  sous,
  children,
}: {
  n: number;
  titre: string;
  sous: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="carte bloc cf-bloc" data-cf-bloc={n}>
      <div className="cf-tete">
        <span className="cf-n">{n}</span>
        <div>
          <h2 className="titre">{titre}</h2>
          <p className="sous">{sous}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

/** Pastille numérotée de l'aperçu : un clic mène au réglage. */
export const Pas = ({ n }: { n: number }) => (
  <button
    type="button"
    className="cf-pas"
    title={`Aller au réglage ${n}`}
    onClick={() => allerAuBloc(n)}
  >
    {n}
  </button>
);

function Cote({ children }: { children: ReactNode }) {
  return (
    <aside className="cf-cote">
      <div className="cf-cote-tete">
        <Ic n="oeil" /> Ce que voit la cliente
        <small>Cliquez sur un numéro pour aller au réglage.</small>
      </div>
      <div className="cf-site">{children}</div>
    </aside>
  );
}

export function Ecran({
  sous,
  bouton,
  formes,
  apercu,
}: {
  sous: ReactNode;
  bouton?: ReactNode;
  formes: ReactNode;
  apercu: ReactNode;
}) {
  return (
    <>
      <div className="entete cf-entete">
        <p>{sous}</p>
        {bouton}
      </div>
      <div className="cf-grille">
        <div className="cf-form">{formes}</div>
        <Cote>{apercu}</Cote>
      </div>
    </>
  );
}

function SansBase() {
  return (
    <div className="conseil">
      <Ic n="info" />
      <span>
        <b>La base n'a pas encore la partie Coffrets.</b> Lancez <code>npm run db:migrate</code>{" "}
        (migration 036) : en attendant, le site garde ses coffrets écrits.
      </span>
    </div>
  );
}

export const fond = (img: string) => ({ backgroundImage: `url(${img})` });

/* ---------------------------------------------------------------- Coffrets : vue d'ensemble */

export function EcranCoffrets({ pieces, nouveau }: { pieces: number | null; nouveau?: boolean }) {
  const { ok, formats } = useCoffretsAdmin();
  const { aller } = useV2();
  const f = pieces !== null ? formats.find((x) => x.pieces === pieces) : undefined;
  if (f) return <FicheCoffret f={f} />;
  return (
    <>
      <div className="entete cf-entete">
        <p>Les {formats.length} coffrets du site. Cliquez sur un coffret pour le gérer.</p>
        <button
          type="button"
          className="btn principal"
          disabled={!ok}
          title={ok ? undefined : "La base n'a pas encore la partie Coffrets (migration 036)."}
          onClick={() => aller("coffrets", "nouveau")}
        >
          <Ic n="plus" /> Nouveau coffret
        </button>
      </div>
      {nouveau && ok && (
        <FenetreNouveauCoffret formats={formats} onClose={() => aller("coffrets")} />
      )}
      {!ok && <SansBase />}
      <div className="cf-tuiles">
        {formats.map((x) => (
          <button
            type="button"
            key={x.pieces}
            className={`carte cf-tuile${x.visible ? "" : " cachee"}`}
            onClick={() => aller("coffrets", String(x.pieces))}
          >
            <span className="ph">
              <img src={x.image} alt="" />
            </span>
            <span className="corps">
              <b>{x.nom}</b>
              <small>
                {x.pieces} pièces · {euro(x.prix)}
              </small>
              <span className={`etat${x.visible ? " on" : ""}`}>
                {x.visible ? "En ligne" : "Caché"}
              </span>
              {x.vedette && <span className="tag-g or">Le plus offert</span>}
            </span>
            <span className="gerer">
              <Ic n="crayon" /> Gérer
            </span>
          </button>
        ))}
      </div>
      <div className="sous-titre">Pour tous les coffrets</div>
      <div className="cf-raccourcis">
        <button type="button" className="carte bloc" onClick={() => aller("cfcarte")}>
          <Ic n="coeur" />
          <span>
            <b>Carte & emballage</b>
            <small>La carte cadeau offerte et l'emballage premium.</small>
          </span>
        </button>
        <button type="button" className="carte bloc" onClick={() => aller("cfpage")}>
          <Ic n="menuSite" />
          <span>
            <b>Page Coffrets & Cadeaux</b>
            <small>Le bandeau, le message cadeau, les cadeaux d'entreprise.</small>
          </span>
        </button>
      </div>
    </>
  );
}

/* ---------------------------------------------------------------- nouveau coffret */

const prixConseille = (n: number) => Math.round(boxPrice(n));

/** Trois informations : le nombre de pièces, un nom, un prix. Le coffret naît caché. */
function FenetreNouveauCoffret({
  formats,
  onClose,
}: {
  formats: FormatCoffret[];
  onClose: () => void;
}) {
  const { recharger } = useCoffretsAdmin();
  const { message, aller } = useV2();
  const [pieces, setPieces] = useState("");
  const [nom, setNom] = useState("");
  const [prix, setPrix] = useState("");
  const [busy, setBusy] = useState(false);
  const n = Number(pieces);
  const deja = formats.find((x) => x.pieces === n);
  const erreur = !pieces
    ? ""
    : !Number.isInteger(n) || n < COFFRET_MIN || n > COFFRET_MAX
      ? `Entre ${COFFRET_MIN} et ${COFFRET_MAX} pièces.`
      : deja
        ? `Le « ${deja.nom} » a déjà ${n} pièces.`
        : "";
  const pret = !!pieces && !erreur && !!nom.trim() && Number(prix) > 0;

  const creer = async () => {
    if (!pret || busy) return;
    setBusy(true);
    try {
      await createCoffret({ data: { pieces: n, name: nom.trim(), price: Number(prix) } });
      await recharger();
      aller("coffrets", String(n));
      message(
        `« ${nom.trim()} » créé, caché pour l'instant. Ajoutez sa photo puis mettez-le en ligne.`,
      );
    } catch (e) {
      message(e instanceof Error ? e.message : "Coffret non créé.");
      setBusy(false);
    }
  };

  return (
    <Modale
      titre="Nouveau coffret"
      sous="Trois informations suffisent. La photo et la phrase se règlent ensuite."
      onClose={onClose}
      pied={
        <>
          <button type="button" className="btn discret" onClick={onClose}>
            Annuler
          </button>
          <div className="droite">
            <button
              type="button"
              className="btn principal"
              disabled={!pret || busy}
              onClick={() => void creer()}
            >
              <Ic n="check" /> {busy ? "Création…" : "Créer le coffret"}
            </button>
          </div>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void creer();
        }}
      >
        <div className="champ">
          <label htmlFor="nc-pieces">Nombre de pièces</label>
          <input
            id="nc-pieces"
            type="number"
            inputMode="numeric"
            min={COFFRET_MIN}
            max={COFFRET_MAX}
            placeholder="Ex. : 30"
            autoFocus
            value={pieces}
            onChange={(e) => setPieces(e.target.value)}
          />
          <span className="aide">Ce que la cliente choisit sur la page Composer.</span>
          {erreur && <span className="nc-err">{erreur}</span>}
        </div>
        <div className="champ">
          <label htmlFor="nc-nom">Nom</label>
          <input
            id="nc-nom"
            placeholder="Ex. : Coffret Gourmand"
            maxLength={80}
            value={nom}
            onChange={(e) => setNom(e.target.value)}
          />
          <span className="aide">
            Il apparaît dans le menu, sur la page Coffrets & Cadeaux et sur Composer.
          </span>
        </div>
        <div className="champ">
          <label htmlFor="nc-prix">Prix</label>
          <div className="nc-prix">
            <input
              id="nc-prix"
              type="number"
              min={1}
              step={0.5}
              placeholder="0"
              value={prix}
              onChange={(e) => setPrix(e.target.value)}
            />
            <span>€</span>
          </div>
          <span className="aide">
            {pieces && !erreur ? (
              <>
                Prix conseillé : <b>{euro(prixConseille(n))}</b> (comme les autres coffrets).{" "}
                <button
                  type="button"
                  className="lien-or"
                  onClick={() => setPrix(String(prixConseille(n)))}
                >
                  Utiliser
                </button>
              </>
            ) : (
              "Le prix payé par la cliente pour le coffret entier."
            )}
          </span>
        </div>
        <div className="nc-info">
          <Ic n="oeil" />
          <span>
            Le coffret est créé <b>caché</b>. Ajoutez sa photo, vérifiez ses pâtisseries, puis
            mettez-le en ligne depuis sa fiche.
          </span>
        </div>
        <button type="submit" hidden />
      </form>
    </Modale>
  );
}

/* ---------------------------------------------------------------- la fiche d'un coffret */

function FicheCoffret({ f }: { f: FormatCoffret }) {
  const { ok, formats, recharger } = useCoffretsAdmin();
  const { message, aller } = useV2();
  const pats = usePatisseriesDuCoffret();
  const [nom, setNom] = useState(f.nom);
  const [texte, setTexte] = useState(f.texte);
  const [photo, setPhoto] = useState<{ apercu: string; fichier: File } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setNom(f.nom);
    setTexte(f.texte);
    setPhoto(null);
  }, [f.pieces, f.nom, f.texte]);
  const image = photo?.apercu ?? f.image;
  const modifie = nom !== f.nom || texte !== f.texte || !!photo;

  const enregistrer = async (values: CoffretInput, texteOk: string, annuler?: CoffretInput) => {
    if (!ok) return message("La base n'a pas encore la partie Coffrets (migration 036).");
    try {
      await saveCoffret({ data: { pieces: f.pieces, values } });
      await recharger();
      message(
        texteOk,
        annuler
          ? () => void saveCoffret({ data: { pieces: f.pieces, values: annuler } }).then(recharger)
          : undefined,
      );
    } catch (e) {
      message(e instanceof Error ? e.message : "Non enregistré.");
    }
  };
  const enregistrerTextes = async () => {
    setBusy(true);
    try {
      const image_url = photo ? await envoyerPhoto(photo.fichier) : undefined;
      await enregistrer(
        { name: nom, description: texte, ...(image_url ? { image_url } : {}) },
        `${nom} enregistré`,
      );
      setPhoto(null);
    } catch (e) {
      message(e instanceof Error ? e.message : "Photo non envoyée.");
    }
    setBusy(false);
  };
  const exclus = new Set(f.exclus);
  const dedans = pats.filter((p) => !exclus.has(p.slug)).length;
  const basculerPat = (slug: string, nomPat: string) => {
    const n = new Set(exclus);
    const retiree = !n.has(slug);
    if (retiree) n.add(slug);
    else n.delete(slug);
    void enregistrer(
      { excluded: [...n] },
      `${nomPat} : ${retiree ? "retirée de" : "remise dans"} ${f.nom}`,
      { excluded: f.exclus },
    );
  };

  const supprimer = async () => {
    if (!ok) return;
    if (
      !window.confirm(
        `Supprimer « ${f.nom} » ? Il disparaîtra du site et de l'admin. Les commandes déjà passées ne changent pas.`,
      )
    )
      return;
    try {
      await deleteCoffret({ data: { pieces: f.pieces } });
      aller("coffrets");
      await recharger();
      message(`« ${f.nom} » supprimé`);
    } catch (e) {
      message(e instanceof Error ? e.message : "Non supprimé.");
    }
  };

  return (
    <Ecran
      sous={
        <>
          {f.pieces} pièces · {f.visible ? "en ligne" : "caché du site"}
        </>
      }
      bouton={
        <div className="cf-suivants">
          {formats.map((x) => (
            <button
              type="button"
              key={x.pieces}
              className={x.pieces === f.pieces ? "on" : ""}
              title={x.nom}
              onClick={() => aller("coffrets", String(x.pieces))}
            >
              {x.pieces}
            </button>
          ))}
        </div>
      }
      formes={
        <>
          {!ok && <SansBase />}
          <Bloc
            n={1}
            titre="En ligne"
            sous="Un coffret caché disparaît du menu, de la page et de Composer."
          >
            <div className="ligne-reglage" style={{ borderTop: 0, paddingTop: 0 }}>
              <div>
                <b>Proposer ce coffret</b>
                <small>Il reste dans l'admin, on peut le remettre plus tard.</small>
              </div>
              <Inter
                on={f.visible}
                oui="En ligne"
                non="Caché"
                onClick={() =>
                  void enregistrer(
                    { visible: !f.visible },
                    `${f.nom} : ${f.visible ? "caché du site" : "en ligne"}`,
                    { visible: f.visible },
                  )
                }
              />
            </div>
            <div className="ligne-reglage">
              <div>
                <b>Badge « Le plus offert »</b>
                <small>Un seul coffret à la fois.</small>
              </div>
              <Inter
                on={f.vedette}
                oui="Affiché"
                non="Non"
                onClick={() =>
                  void enregistrer(
                    { featured: !f.vedette },
                    f.vedette ? "Badge retiré" : `Badge « Le plus offert » sur ${f.nom}`,
                  )
                }
              />
            </div>
          </Bloc>
          <Bloc
            n={2}
            titre="Nom, phrase et photo"
            sous="Sur la carte du menu, de la page, et dans le bandeau de Composer."
          >
            <div style={{ marginBottom: 14 }}>
              <ZonePhoto
                image={image}
                texte="Photo du coffret"
                onFichier={(fi) => setPhoto({ apercu: URL.createObjectURL(fi), fichier: fi })}
              />
            </div>
            <div className="champ">
              <label htmlFor="cf-nom">Nom</label>
              <input
                id="cf-nom"
                value={nom}
                maxLength={80}
                onChange={(e) => setNom(e.target.value)}
              />
            </div>
            <div className="champ">
              <label htmlFor="cf-texte">Phrase</label>
              <textarea
                id="cf-texte"
                value={texte}
                maxLength={300}
                onChange={(e) => setTexte(e.target.value)}
              />
            </div>
            {modifie && (
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <button
                  type="button"
                  className="btn discret"
                  onClick={() => {
                    setNom(f.nom);
                    setTexte(f.texte);
                    setPhoto(null);
                  }}
                >
                  Annuler
                </button>
                <button
                  type="button"
                  className="btn principal"
                  disabled={busy || !nom.trim()}
                  onClick={() => void enregistrerTextes()}
                >
                  <Ic n="check" /> {busy ? "Enregistrement…" : "Enregistrer"}
                </button>
              </div>
            )}
          </Bloc>
          <Bloc
            n={3}
            titre="Prix"
            sous="Le prix du coffret garni, quelles que soient les pâtisseries choisies."
          >
            <div className="ligne-reglage" style={{ borderTop: 0, paddingTop: 0 }}>
              <div>
                <b>{f.pieces} pièces</b>
                <small>{euro(f.prix / f.pieces)} la pièce environ.</small>
              </div>
              <PrixModifiable
                valeur={f.prix}
                onChange={(v) =>
                  void enregistrer({ price: v }, `${f.nom} : ${euro(v)}`, { price: f.prix })
                }
              />
            </div>
          </Bloc>
          <Bloc
            n={4}
            titre="Pâtisseries de ce coffret"
            sous={
              <>
                {dedans} sur {pats.length}. Automatique : chaque pâtisserie en ligne de la
                Pâtisserie Tunisienne arrive ici toute seule, même une nouvelle. Touchez-en une
                seulement pour la retirer de ce coffret.
              </>
            }
          >
            <div className="pats">
              {pats.map((p) => {
                const on = !exclus.has(p.slug);
                const img = adminImage(p);
                return (
                  <button
                    type="button"
                    key={p.slug}
                    className={`pat${on ? " on" : ""}`}
                    title={on ? "Retirer de ce coffret" : "Remettre dans ce coffret"}
                    onClick={() => basculerPat(p.slug, p.name)}
                  >
                    <span className="vign">
                      {img ? <img src={img} alt="" /> : <span className="ini">Ö</span>}
                    </span>
                    <b>{p.name}</b>
                    <span className="coche">{on && <Ic n="check" />}</span>
                  </button>
                );
              })}
            </div>
          </Bloc>
          {ok && (
            <div className="carte bloc cf-suppr">
              <div>
                <b>Supprimer ce coffret</b>
                <small>
                  Il disparaît du site et de l'admin. Les commandes déjà passées ne changent pas.
                </small>
              </div>
              <button type="button" className="btn danger petit" onClick={() => void supprimer()}>
                <Ic n="x" /> Supprimer
              </button>
            </div>
          )}
        </>
      }
      apercu={
        <>
          <div className="s-lab">Dans le menu « Coffrets & Cadeaux »</div>
          <div className={`s-tuile seul${f.visible ? "" : " off"}`}>
            <Pas n={2} />
            <div className="s-ph" style={fond(image)} />
            <b>{nom}</b>
            <small>{f.pieces} pièces</small>
          </div>
          <div className="s-lab">Sur la page Coffrets & Cadeaux</div>
          <div className={`s-carte seul${f.visible ? "" : " off"}`}>
            <Pas n={2} />
            <div className="s-ph" style={fond(image)}>
              {f.vedette && <span className="s-badge">Le plus offert</span>}
            </div>
            <b>{nom}</b>
            <small>{texte}</small>
            <small className="s-prix">
              <Pas n={3} />
              Dès {euro(f.prix)}
            </small>
          </div>
          <div className="s-lab">En haut de la page Composer</div>
          <div className="s-band" style={fond(image)}>
            <Pas n={2} />
            <small>VOTRE COFFRET · {f.pieces} PIÈCES</small>
            <b>{nom}</b>
            <span>
              {texte} Dès {euro(f.prix)}.
            </span>
          </div>
          {!f.visible && <p className="s-aide">Caché : la cliente ne voit pas ce coffret.</p>}
        </>
      }
    />
  );
}

/* ---------------------------------------------------------------- Carte & emballage */

export function EcranCarteCoffrets() {
  const { ok, config, recharger } = useCoffretsAdmin();
  const { ctx, message } = useV2();
  const prixEmballage = ctx.reglages.giftWrapPrice;
  const enregistrer = async (c: CoffretConfig, texteOk: string) => {
    if (!ok) return message("La base n'a pas encore la partie Coffrets (migration 036).");
    try {
      await saveCoffretConfig({ data: { config: c } });
      await recharger();
      message(texteOk);
    } catch (e) {
      message(e instanceof Error ? e.message : "Non enregistré.");
    }
  };
  const carte = config.carte;
  const setCarte = (k: keyof CoffretConfig["carte"], v: boolean | number, t: string) =>
    void enregistrer({ ...config, carte: { ...carte, [k]: v } }, t);

  return (
    <Ecran
      sous="Ce qu'on peut ajouter à n'importe quel coffret, sur la page Composer."
      formes={
        <>
          {!ok && <SansBase />}
          <Bloc
            n={1}
            titre="La carte cadeau"
            sous="Sous « C'est un cadeau ». Offerte, écrite à la main."
          >
            <div className="ligne-reglage" style={{ borderTop: 0, paddingTop: 0 }}>
              <div>
                <b>Proposer la carte</b>
                <small>Pour qui, le message, de la part de qui.</small>
              </div>
              <Inter
                on={carte.proposee}
                oui="Proposée"
                non="Non"
                onClick={() =>
                  setCarte(
                    "proposee",
                    !carte.proposee,
                    carte.proposee ? "Carte cadeau retirée" : "Carte cadeau proposée",
                  )
                }
              />
            </div>
            <div className="ligne-reglage">
              <div>
                <b>Longueur du message</b>
                <small>Ce qui tient sur la carte.</small>
              </div>
              <select
                className="petit-select"
                value={carte.max}
                onChange={(e) =>
                  setCarte("max", Number(e.target.value), `Message : ${e.target.value} caractères`)
                }
              >
                {[100, 150, 200].map((n) => (
                  <option key={n} value={n}>
                    {n} caractères
                  </option>
                ))}
              </select>
            </div>
            <div className="ligne-reglage">
              <div>
                <b>« Sans prix dans le colis » coché d'avance</b>
                <small>La cliente peut le décocher.</small>
              </div>
              <Inter
                on={carte.sansPrix}
                oui="Oui"
                non="Non"
                onClick={() =>
                  setCarte(
                    "sansPrix",
                    !carte.sansPrix,
                    carte.sansPrix
                      ? "« Sans prix » décoché d'avance"
                      : "« Sans prix » coché d'avance",
                  )
                }
              />
            </div>
          </Bloc>
          <Bloc n={2} titre="L'emballage premium" sous="Option payante, sous la carte.">
            <div className="ligne-reglage" style={{ borderTop: 0, paddingTop: 0 }}>
              <div>
                <b>Proposer l'emballage</b>
                <small>Ruban et papier de soie.</small>
              </div>
              <Inter
                on={config.emballage}
                oui="Proposé"
                non="Non"
                onClick={() =>
                  void enregistrer(
                    { ...config, emballage: !config.emballage },
                    config.emballage ? "Emballage retiré" : "Emballage proposé",
                  )
                }
              />
            </div>
            <div className="ligne-reglage">
              <div>
                <b>Prix</b>
                <small>Ajouté au coffret. Le même prix sert aux fiches produit.</small>
              </div>
              <PrixModifiable
                valeur={prixEmballage}
                avant="+ "
                onChange={async (v) => {
                  try {
                    await saveSettings({ data: { values: { gift_wrap_price: String(v) } } });
                    await ctx.recharger();
                    message(`Emballage premium : ${euro(v)}`);
                  } catch (e) {
                    message(e instanceof Error ? e.message : "Non enregistré.");
                  }
                }}
              />
            </div>
          </Bloc>
        </>
      }
      apercu={
        <>
          <div className="s-lab">Sur la page Composer, sous les pâtisseries</div>
          {carte.proposee ? (
            <>
              <div className="s-titre">
                <Pas n={1} />♡ C'est un cadeau <em>Carte offerte</em>
              </div>
              <div className="s-form">
                <span>POUR</span>
                <i>Sarah</i>
                <span>VOTRE MESSAGE</span>
                <i>Joyeux anniversaire !</i>
                <small>{carte.max - 21} caractères restants</small>
                <span>DE LA PART DE</span>
                <i>Soumaya</i>
                <label>
                  <b className={carte.sansPrix ? "on" : ""}>{carte.sansPrix ? "✓" : ""}</b>
                  Ne pas mettre le prix dans le colis
                </label>
              </div>
              <div className="s-carte-cad">
                <span>Pour Sarah</span>
                <i>Joyeux anniversaire !</i>
                <small>— Soumaya</small>
              </div>
            </>
          ) : (
            <div className="s-titre muet">
              <Pas n={1} />
              Carte cadeau : non proposée
            </div>
          )}
          {config.emballage ? (
            <div className="s-titre">
              <Pas n={2} />☐ Emballage premium <em>+ {euro(prixEmballage)}</em>
            </div>
          ) : (
            <div className="s-titre muet">
              <Pas n={2} />
              Emballage : non proposé
            </div>
          )}
        </>
      }
    />
  );
}

/* ---------------------------------------------------------------- Page Coffrets & Cadeaux */

export function EcranPageCoffrets() {
  const { ok, formats, config, recharger } = useCoffretsAdmin();
  const { message } = useV2();
  const [c, setC] = useState(config);
  const [photos, setPhotos] = useState<{
    page?: { apercu: string; fichier: File };
    pro?: { apercu: string; fichier: File };
  }>({});
  const [busy, setBusy] = useState(false);
  useEffect(() => setC(config), [config]);
  const modifie = JSON.stringify(c) !== JSON.stringify(config) || !!photos.page || !!photos.pro;
  const setPage = (k: "titre" | "texte" | "note", v: string) =>
    setC((x) => ({ ...x, page: { ...x.page, [k]: v } }));
  const setPro = (k: "titre" | "texte", v: string) =>
    setC((x) => ({ ...x, pro: { ...x.pro, [k]: v } }));
  const imgPage = photos.page?.apercu ?? imageConfig(c.page);
  const imgPro = photos.pro?.apercu ?? imageConfig(c.pro);
  const enLigne = formats.filter((f) => f.visible);

  const enregistrer = async (suivant = c) => {
    if (!ok) return message("La base n'a pas encore la partie Coffrets (migration 036).");
    setBusy(true);
    try {
      const page = photos.page
        ? { ...suivant.page, image_url: await envoyerPhoto(photos.page.fichier) }
        : suivant.page;
      const pro = photos.pro
        ? { ...suivant.pro, image_url: await envoyerPhoto(photos.pro.fichier) }
        : suivant.pro;
      await saveCoffretConfig({ data: { config: { ...suivant, page, pro } } });
      await recharger();
      setPhotos({});
      message("Page Coffrets & Cadeaux enregistrée");
    } catch (e) {
      message(e instanceof Error ? e.message : "Non enregistrée.");
    }
    setBusy(false);
  };
  const champ = (
    id: string,
    label: string,
    valeur: string,
    onChange: (v: string) => void,
    long = false,
  ) => (
    <div className="champ">
      <label htmlFor={id}>{label}</label>
      {long ? (
        <textarea id={id} value={valeur} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input id={id} value={valeur} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  );
  const coupe = c.page.note.indexOf(". ");

  return (
    <Ecran
      sous="Le haut et le bas de la page /cadeaux. Les coffrets s'y ajoutent tout seuls."
      bouton={
        modifie ? (
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              className="btn discret"
              onClick={() => {
                setC(config);
                setPhotos({});
              }}
            >
              Annuler
            </button>
            <button
              type="button"
              className="btn principal"
              disabled={busy || !c.page.titre.trim()}
              onClick={() => void enregistrer()}
            >
              <Ic n="check" /> {busy ? "Enregistrement…" : "Enregistrer la page"}
            </button>
          </div>
        ) : (
          <a
            className="btn second"
            href="/cadeaux"
            target="_blank"
            rel="noreferrer"
            style={{ textDecoration: "none" }}
          >
            <Ic n="lien" /> Voir sur le site
          </a>
        )
      }
      formes={
        <>
          {!ok && <SansBase />}
          <Bloc
            n={1}
            titre="Le bandeau de la page"
            sous="En haut de la page « Coffrets & Cadeaux »."
          >
            <div style={{ marginBottom: 14 }}>
              <ZonePhoto
                image={imgPage}
                texte="Fond du bandeau"
                onFichier={(f) =>
                  setPhotos((p) => ({ ...p, page: { apercu: URL.createObjectURL(f), fichier: f } }))
                }
              />
            </div>
            {champ("cf-p-titre", "Titre", c.page.titre, (v) => setPage("titre", v))}
            {champ(
              "cf-p-texte",
              "Phrase sous le titre",
              c.page.texte,
              (v) => setPage("texte", v),
              true,
            )}
          </Bloc>
          <Bloc
            n={2}
            titre="Le message cadeau"
            sous="L'encadré sous le bandeau. La première phrase est mise en gras. Vide : l'encadré disparaît."
          >
            {champ("cf-p-note", "Texte", c.page.note, (v) => setPage("note", v), true)}
          </Bloc>
          <Bloc
            n={3}
            titre="Cadeaux d'entreprise"
            sous="La carte « Professionnels » en bas de la page."
          >
            <div className="ligne-reglage" style={{ borderTop: 0, paddingTop: 0 }}>
              <div>
                <b>Afficher la carte</b>
                <small>Elle mène à la demande de devis.</small>
              </div>
              <Inter
                on={c.pro.visible}
                oui="Affichée"
                non="Cachée"
                onClick={() => {
                  const suivant = { ...c, pro: { ...c.pro, visible: !c.pro.visible } };
                  setC(suivant);
                  void enregistrer(suivant);
                }}
              />
            </div>
            {c.pro.visible && (
              <>
                <div style={{ margin: "14px 0" }}>
                  <ZonePhoto
                    image={imgPro}
                    texte="Photo de la carte"
                    onFichier={(f) =>
                      setPhotos((p) => ({
                        ...p,
                        pro: { apercu: URL.createObjectURL(f), fichier: f },
                      }))
                    }
                  />
                </div>
                {champ("cf-pro-titre", "Titre", c.pro.titre, (v) => setPro("titre", v))}
                {champ("cf-pro-texte", "Texte", c.pro.texte, (v) => setPro("texte", v))}
              </>
            )}
          </Bloc>
        </>
      }
      apercu={
        <>
          <div className="s-lab">La page Coffrets & Cadeaux</div>
          <div className="s-band" style={fond(imgPage)}>
            <Pas n={1} />
            <small>NOS UNIVERS</small>
            <b>{c.page.titre}</b>
            <span>{c.page.texte}</span>
          </div>
          {c.page.note.trim() ? (
            <div className="s-note">
              <Pas n={2} />
              <span className="s-coeur">♡</span>
              <span>
                {coupe > 0 ? (
                  <>
                    <b>{c.page.note.slice(0, coupe + 1)}</b> {c.page.note.slice(coupe + 2)}
                  </>
                ) : (
                  c.page.note
                )}
              </span>
            </div>
          ) : (
            <div className="s-titre muet">
              <Pas n={2} />
              Message cadeau : aucun
            </div>
          )}
          <div className="s-cartes">
            {enLigne.slice(0, 3).map((x) => (
              <div className="s-carte" key={x.pieces}>
                <div className="s-ph" style={fond(x.image)} />
                <b>{x.nom}</b>
              </div>
            ))}
          </div>
          {c.pro.visible ? (
            <div className="s-pro">
              <Pas n={3} />
              <div className="s-ph" style={fond(imgPro)} />
              <div>
                <b>{c.pro.titre}</b>
                <small>{c.pro.texte}</small>
              </div>
            </div>
          ) : (
            <div className="s-titre muet">
              <Pas n={3} />
              Cadeaux d'entreprise : carte cachée
            </div>
          )}
        </>
      }
    />
  );
}
