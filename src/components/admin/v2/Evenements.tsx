import { useEffect, useMemo, useState } from "react";
import {
  createEvenement,
  deleteEvenement,
  saveEvenement,
  saveEvenementConfig,
  setDevisStatus,
  type DevisRow,
  type EvenementConfig,
  type EvenementInput,
  type StatutDevis,
} from "@/api/evenements";
import {
  appliquerEvenements,
  estimerEvenement,
  GROUPES_EVENEMENT,
  type Evenement,
} from "@/lib/evenements";
import { pagesGateaux } from "@/lib/gateaux";
import { filterPatisserieRows } from "@/lib/patisserie-scope";
import { resolveProductImage } from "@/lib/product-assets";
import { adminImage } from "../core";
import { Bloc, Ecran, fond, Pas } from "./Coffrets";
import { envoyerPhoto, Modale, ZonePhoto } from "./Gateaux";
import { Ic, Inter, useV2 } from "./ui";

/*
 * « Événements » dans l'admin, tel que le prototype validé
 * (prototype-admin/index.html) :
 *
 *   Événements            → tous les événements, un clic ouvre la fiche
 *     • Mariage…          → la fiche d'un événement
 *   Demandes de devis     → ce que les clientes ont envoyé
 *   Page Événements       → le bandeau, les étapes, le bloc « autre événement »
 */

const MAX_PATS = 6;

function useEvenementsAdmin() {
  const { ev, rechargerEv } = useV2();
  const { tous, config } = useMemo(() => appliquerEvenements(ev ?? undefined), [ev]);
  return { ok: !!ev?.ok, tous, config, recharger: rechargerEv };
}

function SansBase() {
  return (
    <div className="conseil">
      <Ic n="info" />
      <span>
        <b>La base n'a pas encore la partie Événements.</b> Lancez <code>npm run db:migrate</code>{" "}
        (migration 037) : en attendant, le site garde ses événements écrits.
      </span>
    </div>
  );
}

/* ---------------------------------------------------------------- vue d'ensemble */

export function EcranEvenements({ slug, nouveau }: { slug: string | null; nouveau?: boolean }) {
  const { ok, tous } = useEvenementsAdmin();
  const { aller, devis } = useV2();
  const e = slug ? tous.find((x) => x.slug === slug) : undefined;
  if (e) return <FicheEvenement e={e} />;
  const nv = devis.filter((d) => d.status === "nouvelle").length;
  return (
    <>
      <div className="entete cf-entete">
        <p>
          Les {tous.length} événements du site, rangés comme dans le menu. Cliquez sur un événement
          pour le gérer.
        </p>
        <button
          type="button"
          className="btn principal"
          disabled={!ok}
          title={ok ? undefined : "La base n'a pas encore la partie Événements (migration 037)."}
          onClick={() => aller("evenements", "nouveau")}
        >
          <Ic n="plus" /> Nouvel événement
        </button>
      </div>
      {nouveau && ok && <FenetreNouvelEvenement onClose={() => aller("evenements")} />}
      {!ok && <SansBase />}
      {nv > 0 && (
        <button type="button" className="carte bloc ev-alerte" onClick={() => aller("evdevis")}>
          <span className="pastille">{nv}</span>
          <span>
            <b>
              {nv} nouvelle{nv > 1 ? "s" : ""} demande{nv > 1 ? "s" : ""} de devis
            </b>
            <small>Les clientes attendent votre réponse sous 48 h.</small>
          </span>
          <span className="gerer">Voir →</span>
        </button>
      )}
      {GROUPES_EVENEMENT.map((g) => {
        const l = tous.filter((x) => x.groupe === g);
        if (!l.length) return null;
        return (
          <div key={g}>
            <div className="sous-titre">{g}</div>
            <div className="cf-tuiles">
              {l.map((x) => (
                <button
                  type="button"
                  key={x.slug}
                  className={`carte cf-tuile${x.visible ? "" : " cachee"}`}
                  onClick={() => aller("evenements", x.slug)}
                >
                  <span className="ph">{x.image && <img src={x.image} alt="" />}</span>
                  <span className="corps">
                    <b>{x.nom}</b>
                    <small>
                      {devis.filter((d) => d.event_slug === x.slug).length} demande(s) de devis
                    </small>
                    <span className={`etat${x.visible ? " on" : ""}`}>
                      {x.visible ? "En ligne" : "Caché"}
                    </span>
                  </span>
                  <span className="gerer">
                    <Ic n="crayon" /> Gérer
                  </span>
                </button>
              ))}
            </div>
          </div>
        );
      })}
      <div className="sous-titre">Pour tous les événements</div>
      <div className="cf-raccourcis">
        <button type="button" className="carte bloc" onClick={() => aller("evdevis")}>
          <Ic n="recu" />
          <span>
            <b>Demandes de devis</b>
            <small>Ce que les clientes ont envoyé, et où vous en êtes.</small>
          </span>
        </button>
        <button type="button" className="carte bloc" onClick={() => aller("evpage")}>
          <Ic n="menuSite" />
          <span>
            <b>Page Événements</b>
            <small>Le bandeau, les 4 étapes, le bloc « autre événement ».</small>
          </span>
        </button>
      </div>
    </>
  );
}

/* ---------------------------------------------------------------- nouvel événement */

function FenetreNouvelEvenement({ onClose }: { onClose: () => void }) {
  const { recharger } = useEvenementsAdmin();
  const { message, aller } = useV2();
  const [nom, setNom] = useState("");
  const [groupe, setGroupe] = useState<string>(GROUPES_EVENEMENT[1]);
  const [busy, setBusy] = useState(false);
  const creer = async () => {
    if (!nom.trim() || busy) return;
    setBusy(true);
    try {
      const r = await createEvenement({ data: { name: nom.trim(), groupe } });
      await recharger();
      aller("evenements", r.slug);
      message(
        `« ${r.name} » créé, caché pour l'instant. Ajoutez sa photo puis mettez-le en ligne.`,
      );
    } catch (e) {
      message(e instanceof Error ? e.message : "Événement non créé.");
      setBusy(false);
    }
  };
  return (
    <Modale
      titre="Nouvel événement"
      sous="Un nom et sa colonne du menu. Le reste se règle ensuite."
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
              disabled={!nom.trim() || busy}
              onClick={() => void creer()}
            >
              <Ic n="check" /> {busy ? "Création…" : "Créer l'événement"}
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
          <label htmlFor="ne-nom">Nom</label>
          <input
            id="ne-nom"
            placeholder="Ex. : Henné"
            maxLength={80}
            autoFocus
            value={nom}
            onChange={(e) => setNom(e.target.value)}
          />
        </div>
        <div className="champ">
          <label htmlFor="ne-groupe">Colonne du menu</label>
          <select id="ne-groupe" value={groupe} onChange={(e) => setGroupe(e.target.value)}>
            {GROUPES_EVENEMENT.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </div>
        <div className="nc-info">
          <Ic n="oeil" />
          <span>
            L'événement est créé <b>caché</b>. Ajoutez sa photo et ses pâtisseries, puis mettez-le
            en ligne.
          </span>
        </div>
        <button type="submit" hidden />
      </form>
    </Modale>
  );
}

/* ---------------------------------------------------------------- la fiche d'un événement */

function FicheEvenement({ e }: { e: Evenement }) {
  const { ok, tous, recharger } = useEvenementsAdmin();
  const { ctx, gat, message, aller } = useV2();
  const [nom, setNom] = useState(e.nom);
  const [texte, setTexte] = useState(e.texte);
  const [carte, setCarte] = useState(e.carte);
  const [photo, setPhoto] = useState<{ apercu: string; fichier: File } | null>(null);
  const [ppers, setPpers] = useState(String(e.parInvite));
  const [spers, setSpers] = useState(String(e.saleParInvite));
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setNom(e.nom);
    setTexte(e.texte);
    setCarte(e.carte);
    setPhoto(null);
    setPpers(String(e.parInvite));
    setSpers(String(e.saleParInvite));
  }, [e.slug, e.nom, e.texte, e.carte, e.parInvite, e.saleParInvite]);

  const pats = useMemo(
    () => filterPatisserieRows(ctx.produits).filter((r) => r.published && !r.draft && !r.archived),
    [ctx.produits],
  );
  const pagesG = useMemo(() => pagesGateaux(gat ?? undefined), [gat]);
  const gateau = pagesG.find((p) => p.key === e.gateau);
  const image = photo?.apercu ?? e.image;
  const modifie = nom !== e.nom || texte !== e.texte || carte !== e.carte || !!photo;
  const brouillon = {
    ...e,
    parInvite: Math.max(1, Number(ppers) || 1),
    saleParInvite: Math.max(0, Number(spers) || 0),
  };
  const e80 = estimerEvenement(brouillon, 80);

  const enregistrer = async (values: EvenementInput, texteOk: string, annuler?: EvenementInput) => {
    if (!ok) return message("La base n'a pas encore la partie Événements (migration 037).");
    try {
      await saveEvenement({ data: { slug: e.slug, values } });
      await recharger();
      message(
        texteOk,
        annuler
          ? () => void saveEvenement({ data: { slug: e.slug, values: annuler } }).then(recharger)
          : undefined,
      );
    } catch (err) {
      message(err instanceof Error ? err.message : "Non enregistré.");
    }
  };
  const enregistrerTextes = async () => {
    setBusy(true);
    try {
      const image_url = photo ? await envoyerPhoto(photo.fichier) : undefined;
      await enregistrer(
        { name: nom, description: texte, card_text: carte, ...(image_url ? { image_url } : {}) },
        `${nom} enregistré`,
      );
      setPhoto(null);
    } catch (err) {
      message(err instanceof Error ? err.message : "Photo non envoyée.");
    }
    setBusy(false);
  };
  const enregistrerCalcul = () => {
    const p = Number(ppers);
    const s = Number(spers);
    if (p === e.parInvite && s === e.saleParInvite) return;
    void enregistrer(
      { sweets_per_guest: p, savory_per_guest: s },
      `${e.nom} : ${p} pièces sucrées et ${s} salées par invité`,
      { sweets_per_guest: e.parInvite, savory_per_guest: e.saleParInvite },
    );
  };
  const basculerPat = (slug: string, nomPat: string) => {
    const on = e.sucre.includes(slug);
    if (!on && e.sucre.length >= MAX_PATS)
      return message(`${MAX_PATS} pâtisseries au plus : retirez-en une d'abord.`);
    const l = on ? e.sucre.filter((x) => x !== slug) : [...e.sucre, slug];
    void enregistrer({ sweets: l }, `${nomPat} : ${on ? "retirée de" : "montrée sur"} ${e.nom}`, {
      sweets: e.sucre,
    });
  };
  const bascule = (k: "savory" | "presentation" | "gift_boxes", valeur: boolean, quoi: string) =>
    void enregistrer({ [k]: !valeur }, `${e.nom} : ${quoi} ${valeur ? "retiré" : "proposé"}`, {
      [k]: valeur,
    });
  const supprimer = async () => {
    if (!ok) return;
    if (!window.confirm(`Supprimer « ${e.nom} » ? Sa page disparaîtra du site.`)) return;
    try {
      await deleteEvenement({ data: { slug: e.slug } });
      aller("evenements");
      await recharger();
      message(`« ${e.nom} » supprimé`);
    } catch (err) {
      message(err instanceof Error ? err.message : "Non supprimé.");
    }
  };
  const ligne = (on: boolean, titre: string, sous: string, clic: () => void) => (
    <div className="ligne-reglage">
      <div>
        <b>{titre}</b>
        <small>{sous}</small>
      </div>
      <Inter on={on} oui="Proposé" non="Non" onClick={clic} />
    </div>
  );
  const cases = [
    "Sucré",
    ...(e.sale ? ["Salé"] : []),
    ...(gateau ? ["Gâteau"] : []),
    ...(e.presentation ? ["Présentation"] : []),
    ...(e.coffrets ? ["Coffrets"] : []),
  ];

  return (
    <Ecran
      sous={
        <>
          {e.groupe} · {e.visible ? "en ligne" : "caché du site"} ·{" "}
          <a href={e.href} target="_blank" rel="noreferrer" className="lien-or">
            voir la page
          </a>
        </>
      }
      bouton={
        <div className="cf-suivants">
          {tous.map((x) => (
            <button
              type="button"
              key={x.slug}
              className={x.slug === e.slug ? "on" : ""}
              title={x.nom}
              onClick={() => aller("evenements", x.slug)}
            >
              {x.nom.slice(0, 2)}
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
            sous="Un événement caché disparaît du menu et de la page Événements."
          >
            <div className="ligne-reglage" style={{ borderTop: 0, paddingTop: 0 }}>
              <div>
                <b>Proposer cet événement</b>
                <small>Il reste dans l'admin, on peut le remettre plus tard.</small>
              </div>
              <Inter
                on={e.visible}
                oui="En ligne"
                non="Caché"
                onClick={() =>
                  void enregistrer(
                    { visible: !e.visible },
                    `${e.nom} : ${e.visible ? "caché du site" : "en ligne"}`,
                    { visible: e.visible },
                  )
                }
              />
            </div>
            <div className="ligne-reglage">
              <div>
                <b>Colonne du menu</b>
                <small>Où il apparaît dans le menu Événements.</small>
              </div>
              <select
                className="petit-select"
                value={e.groupe}
                onChange={(x) =>
                  void enregistrer(
                    { groupe: x.target.value },
                    `${e.nom} : colonne « ${x.target.value} »`,
                    { groupe: e.groupe },
                  )
                }
              >
                {GROUPES_EVENEMENT.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </div>
          </Bloc>
          <Bloc
            n={2}
            titre="Nom, phrases et photo"
            sous="Sur la carte de la page Événements et en haut de sa page."
          >
            <div style={{ marginBottom: 14 }}>
              <ZonePhoto
                image={image}
                texte="Photo de l'événement"
                onFichier={(fi) => setPhoto({ apercu: URL.createObjectURL(fi), fichier: fi })}
              />
            </div>
            <div className="champ">
              <label htmlFor="ev-nom">Nom</label>
              <input
                id="ev-nom"
                value={nom}
                maxLength={80}
                onChange={(x) => setNom(x.target.value)}
              />
            </div>
            <div className="champ">
              <label htmlFor="ev-texte">Phrase sous le titre</label>
              <textarea
                id="ev-texte"
                value={texte}
                maxLength={300}
                onChange={(x) => setTexte(x.target.value)}
              />
            </div>
            <div className="champ">
              <label htmlFor="ev-carte">Texte de la carte</label>
              <input
                id="ev-carte"
                value={carte}
                maxLength={200}
                onChange={(x) => setCarte(x.target.value)}
              />
              <span className="aide">Sous la photo, sur la page Événements.</span>
            </div>
            {modifie && (
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <button
                  type="button"
                  className="btn discret"
                  onClick={() => {
                    setNom(e.nom);
                    setTexte(e.texte);
                    setCarte(e.carte);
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
            titre="Ce que nous préparons"
            sous="Les blocs de la page. La cliente clique dessus pour voir les produits."
          >
            <div className="ev-sous">
              Pâtisseries montrées{" "}
              <small>
                {e.sucre.length} choisie{e.sucre.length > 1 ? "s" : ""} · jusqu'à {MAX_PATS}
              </small>
            </div>
            <div className="pats">
              {pats.map((p) => {
                const on = e.sucre.includes(p.slug);
                const img = adminImage(p);
                return (
                  <button
                    type="button"
                    key={p.slug}
                    className={`pat${on ? " on" : ""}`}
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
            {ligne(e.sale, "Plateaux salés", "Les plateaux du Salé, avec leur prix.", () =>
              bascule("savory", e.sale, "salé"),
            )}
            <div className="ligne-reglage">
              <div>
                <b>Gâteau</b>
                <small>La page Gâteaux montrée, avec sa photo.</small>
              </div>
              <select
                className="petit-select"
                value={e.gateau ?? ""}
                onChange={(x) =>
                  void enregistrer(
                    { cake_page: x.target.value || null },
                    `${e.nom} : ${x.target.value ? (pagesG.find((p) => p.key === x.target.value)?.title ?? "") : "sans gâteau"}`,
                    { cake_page: e.gateau },
                  )
                }
              >
                <option value="">Aucun</option>
                {pagesG.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
            {ligne(
              e.presentation,
              "Présentation",
              "Plateaux dorés et mise en place : une case du devis.",
              () => bascule("presentation", e.presentation, "présentation"),
            )}
            {ligne(e.coffrets, "Coffrets cadeaux", "Un bloc vers Coffrets & Cadeaux.", () =>
              bascule("gift_boxes", e.coffrets, "coffrets"),
            )}
          </Bloc>
          <Bloc
            n={4}
            titre="Combien prévoir ?"
            sous="Le calcul de la page : il guide la cliente, ce n'est pas un prix."
          >
            <div className="grille2">
              <div className="champ">
                <label htmlFor="ev-ppers">Pièces sucrées par invité</label>
                <input
                  id="ev-ppers"
                  type="number"
                  min={1}
                  max={15}
                  value={ppers}
                  onChange={(x) => setPpers(x.target.value)}
                  onBlur={enregistrerCalcul}
                />
              </div>
              <div className="champ">
                <label htmlFor="ev-spers">Pièces salées par invité</label>
                <input
                  id="ev-spers"
                  type="number"
                  min={0}
                  max={15}
                  value={spers}
                  disabled={!e.sale}
                  onChange={(x) => setSpers(x.target.value)}
                  onBlur={enregistrerCalcul}
                />
              </div>
            </div>
            <p className="aide-ev">
              Pour 80 invités : {e80.sucre} pièces sucrées (≈ {e80.kg} kg)
              {e80.plateaux ? `, ${e80.plateaux} plateaux salés` : ""}
              {e80.parts ? ", 80 parts de gâteau" : ""}.
            </p>
          </Bloc>
          {ok && (
            <div className="carte bloc cf-suppr">
              <div>
                <b>Supprimer cet événement</b>
                <small>Sa page disparaît du site. Les demandes de devis déjà reçues restent.</small>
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
          <div className="s-lab">Dans le menu « Événements » · {e.groupe}</div>
          <div className={`s-titre${e.visible ? "" : " muet"}`}>
            <Pas n={1} />
            {nom}
          </div>
          <div className="s-lab">Sur la page Événements</div>
          <div className={`s-carte seul${e.visible ? "" : " off"}`}>
            <Pas n={2} />
            <div className="s-ph" style={fond(image)} />
            <b>{nom}</b>
            <small>{carte}</small>
            <small className="s-prix">Sur devis</small>
          </div>
          <div className="s-lab">Sa page</div>
          <div className="s-band" style={fond(image)}>
            <Pas n={2} />
            <small>{e.groupe.toUpperCase()}</small>
            <b>{nom}</b>
            <span>{texte}</span>
          </div>
          <div className="s-titre">
            <Pas n={3} />
            Ce que nous préparons
          </div>
          <div className="ev-mini">
            {e.sucre.length ? (
              e.sucre.map((s) => {
                const p = pats.find((q) => q.slug === s);
                if (!p) return null;
                const img = adminImage(p);
                return (
                  <span key={s}>
                    <i style={img ? fond(img) : undefined}>{img ? "" : "Ö"}</i>
                    {p.name}
                  </span>
                );
              })
            ) : (
              <em>Aucune pâtisserie choisie</em>
            )}
          </div>
          <div className="ev-mini-blocs">
            {e.sale && <span>Plateaux salés</span>}
            {gateau && <span>{gateau.title}</span>}
            {e.presentation && <span>Présentation</span>}
            {e.coffrets && <span>Coffrets</span>}
          </div>
          <div className="s-titre">
            <Pas n={4} />
            Combien prévoir ? <em>80 invités</em>
          </div>
          <div className="ev-mini-calc">
            <span>
              <b>{e80.sucre}</b>pièces sucrées
            </span>
            {e80.plateaux > 0 && (
              <span>
                <b>{e80.plateaux}</b>plateaux salés
              </span>
            )}
            {e80.parts > 0 && (
              <span>
                <b>{e80.parts}</b>parts de gâteau
              </span>
            )}
          </div>
          <div className="s-titre muet">
            Formulaire de devis · cases cochées : {cases.join(", ")}
          </div>
          {!e.visible && <p className="s-aide">Caché : la cliente ne voit pas cet événement.</p>}
        </>
      }
    />
  );
}

/* ---------------------------------------------------------------- Page Événements */

export function EcranPageEvenements() {
  const { ok, tous, config, recharger } = useEvenementsAdmin();
  const { message } = useV2();
  const [c, setC] = useState<EvenementConfig>(config);
  const [photo, setPhoto] = useState<{ apercu: string; fichier: File } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setC(config);
    setPhoto(null);
  }, [config]);
  const modifie = JSON.stringify(c) !== JSON.stringify(config) || !!photo;
  const image = photo?.apercu ?? resolveProductImage(c.page.image_url, c.page.image_key);
  const page = (k: "titre" | "texte", v: string) => setC({ ...c, page: { ...c.page, [k]: v } });
  const autre = (k: "titre" | "texte" | "visible", v: string | boolean) =>
    setC({ ...c, autre: { ...c.autre, [k]: v } });
  const etape = (i: number, j: 0 | 1, v: string) =>
    setC({
      ...c,
      etapes: c.etapes.map((x, k) =>
        k === i ? ((j === 0 ? [v, x[1]] : [x[0], v]) as [string, string]) : x,
      ),
    });
  const enregistrer = async () => {
    if (!ok) return message("La base n'a pas encore la partie Événements (migration 037).");
    setBusy(true);
    try {
      const image_url = photo ? await envoyerPhoto(photo.fichier) : undefined;
      await saveEvenementConfig({
        data: { config: image_url ? { ...c, page: { ...c.page, image_url } } : c },
      });
      await recharger();
      setPhoto(null);
      message("Page Événements enregistrée");
    } catch (e) {
      message(e instanceof Error ? e.message : "Non enregistré.");
    }
    setBusy(false);
  };

  return (
    <Ecran
      sous="Le haut et le bas de la page /evenements. Les événements s'y ajoutent tout seuls."
      bouton={
        modifie ? (
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              className="btn discret"
              onClick={() => {
                setC(config);
                setPhoto(null);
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
              <Ic n="check" /> {busy ? "Enregistrement…" : "Enregistrer"}
            </button>
          </div>
        ) : undefined
      }
      formes={
        <>
          {!ok && <SansBase />}
          <Bloc n={1} titre="Le bandeau" sous="En haut de la page « Événements ».">
            <div style={{ marginBottom: 14 }}>
              <ZonePhoto
                image={image}
                texte="Fond du bandeau"
                onFichier={(fi) => setPhoto({ apercu: URL.createObjectURL(fi), fichier: fi })}
              />
            </div>
            <div className="champ">
              <label htmlFor="evp-titre">Titre</label>
              <input
                id="evp-titre"
                value={c.page.titre}
                maxLength={80}
                onChange={(x) => page("titre", x.target.value)}
              />
            </div>
            <div className="champ">
              <label htmlFor="evp-texte">Phrase sous le titre</label>
              <textarea
                id="evp-texte"
                value={c.page.texte}
                maxLength={300}
                onChange={(x) => page("texte", x.target.value)}
              />
            </div>
          </Bloc>
          <Bloc n={2} titre="Comment ça se passe" sous="Les 4 étapes sous le bandeau.">
            {c.etapes.map(([t, d], i) => (
              <div className="grille2 ev-etape" key={i}>
                <div className="champ">
                  <label htmlFor={`evp-e${i}`}>Étape {i + 1}</label>
                  <input
                    id={`evp-e${i}`}
                    value={t}
                    maxLength={40}
                    onChange={(x) => etape(i, 0, x.target.value)}
                  />
                </div>
                <div className="champ">
                  <label htmlFor={`evp-d${i}`}>Détail</label>
                  <input
                    id={`evp-d${i}`}
                    value={d}
                    maxLength={140}
                    onChange={(x) => etape(i, 1, x.target.value)}
                  />
                </div>
              </div>
            ))}
          </Bloc>
          <Bloc
            n={3}
            titre="Un autre événement"
            sous="Le bloc en bas de la page, vers la demande de devis."
          >
            <div className="ligne-reglage" style={{ borderTop: 0, paddingTop: 0 }}>
              <div>
                <b>Afficher le bloc</b>
                <small>Pour un événement qui n'est pas dans la liste.</small>
              </div>
              <Inter
                on={c.autre.visible}
                oui="Affiché"
                non="Caché"
                onClick={() => autre("visible", !c.autre.visible)}
              />
            </div>
            {c.autre.visible && (
              <>
                <div className="champ">
                  <label htmlFor="evp-at">Titre</label>
                  <input
                    id="evp-at"
                    value={c.autre.titre}
                    maxLength={80}
                    onChange={(x) => autre("titre", x.target.value)}
                  />
                </div>
                <div className="champ">
                  <label htmlFor="evp-ax">Texte</label>
                  <input
                    id="evp-ax"
                    value={c.autre.texte}
                    maxLength={200}
                    onChange={(x) => autre("texte", x.target.value)}
                  />
                </div>
              </>
            )}
          </Bloc>
          <Bloc
            n={4}
            titre="Les demandes de devis"
            sous="Ce qui se passe quand une cliente envoie le formulaire."
          >
            <div className="ligne-reglage" style={{ borderTop: 0, paddingTop: 0 }}>
              <div>
                <b>Proposer aussi WhatsApp</b>
                <small>
                  Chaque demande arrive dans « Demandes de devis » ; en plus, la cliente peut vous
                  envoyer ses photos sur WhatsApp.
                </small>
              </div>
              <Inter
                on={c.whatsapp}
                oui="Oui"
                non="Non"
                onClick={() => setC({ ...c, whatsapp: !c.whatsapp })}
              />
            </div>
          </Bloc>
        </>
      }
      apercu={
        <>
          <div className="s-lab">La page Événements</div>
          <div className="s-band" style={fond(image)}>
            <Pas n={1} />
            <small>VOS MOMENTS PRÉCIEUX</small>
            <b>{c.page.titre}</b>
            <span>{c.page.texte}</span>
          </div>
          <div className="ev-mini-etapes">
            <Pas n={2} />
            {c.etapes.map(([t], i) => (
              <span key={i}>
                <b>{i + 1}</b>
                {t}
              </span>
            ))}
          </div>
          {GROUPES_EVENEMENT.map((g) => {
            const l = tous.filter((x) => x.groupe === g && x.visible);
            if (!l.length) return null;
            return (
              <div key={g}>
                <div className="s-titre">{g}</div>
                <div className="s-cartes">
                  {l.map((x) => (
                    <div className="s-carte" key={x.slug}>
                      <div className="s-ph" style={fond(x.image)} />
                      <b>{x.nom}</b>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
          {c.autre.visible ? (
            <div className="s-note">
              <Pas n={3} />
              <span>
                <b>{c.autre.titre}</b> {c.autre.texte}
              </span>
            </div>
          ) : (
            <div className="s-titre muet">
              <Pas n={3} />
              Bloc « autre événement » caché
            </div>
          )}
        </>
      }
    />
  );
}

/* ---------------------------------------------------------------- Demandes de devis */

const STATUTS: Record<StatutDevis, [string, string]> = {
  nouvelle: ["Nouvelle", "or"],
  envoye: ["Devis envoyé", "bleu"],
  accepte: ["Acceptée", "vert"],
  refuse: ["Sans suite", "gris"],
};

const dateFr = (iso: string | null) =>
  iso
    ? new Date(`${iso}T12:00:00`).toLocaleDateString("fr-FR", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "Date à définir";
const recue = (iso: string) =>
  new Date(iso).toLocaleString("fr-FR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

/** Lien pour répondre : WhatsApp pour un numéro, e-mail pour une adresse. */
function lienReponse(d: DevisRow): string | null {
  const c = d.contact.trim();
  if (/^\S+@\S+\.\S+$/.test(c))
    return `mailto:${c}?subject=${encodeURIComponent(`Votre demande de devis ${d.number}`)}`;
  let tel = c.replace(/[^\d+]/g, "");
  if (tel.startsWith("+")) tel = tel.slice(1);
  else if (tel.startsWith("00")) tel = tel.slice(2);
  else if (tel.startsWith("0")) tel = `33${tel.slice(1)}`;
  if (tel.length < 9) return null;
  const txt = `Bonjour ${d.client_name}, merci pour votre demande de devis ${d.number} (${d.event_name}).`;
  return `https://wa.me/${tel}?text=${encodeURIComponent(txt)}`;
}

export function EcranDevis() {
  const { devis, rechargerDevis, message } = useV2();
  const { tous } = useEvenementsAdmin();
  const [filtre, setFiltre] = useState<"tout" | StatutDevis>("tout");
  const [ouverte, setOuverte] = useState<DevisRow | null>(null);
  const liste = devis.filter((d) => filtre === "tout" || d.status === filtre);
  const nb = (s: StatutDevis) => devis.filter((d) => d.status === s).length;
  const changer = async (d: DevisRow, s: StatutDevis) => {
    try {
      await setDevisStatus({ data: { id: d.id, status: s } });
      await rechargerDevis();
      setOuverte(null);
      message(
        `Demande ${d.number} : ${STATUTS[s][0].toLowerCase()}`,
        () => void setDevisStatus({ data: { id: d.id, status: d.status } }).then(rechargerDevis),
      );
    } catch (e) {
      message(e instanceof Error ? e.message : "Non enregistré.");
    }
  };

  return (
    <>
      <div className="entete cf-entete">
        <p>Chaque demande envoyée depuis une page d'événement arrive ici. Répondez sous 48 h.</p>
      </div>
      <div className="puces">
        {(
          [
            ["tout", "Toutes", devis.length],
            ...(Object.keys(STATUTS) as StatutDevis[]).map((k) => [k, STATUTS[k][0], nb(k)]),
          ] as [typeof filtre, string, number][]
        ).map(([k, l, n]) => (
          <button
            type="button"
            key={k}
            className={`puce${filtre === k ? " on" : ""}`}
            onClick={() => setFiltre(k)}
          >
            {l} <small>{n}</small>
          </button>
        ))}
      </div>
      <div className="dv-liste">
        {liste.length ? (
          liste.map((d) => {
            const e = tous.find((x) => x.slug === d.event_slug);
            return (
              <button
                type="button"
                key={d.id}
                className={`carte dv${d.status === "nouvelle" ? " neuf" : ""}`}
                onClick={() => setOuverte(d)}
              >
                <span className="dv-ph">{e?.image && <img src={e.image} alt="" />}</span>
                <span className="dv-corps">
                  <b>
                    {d.client_name} <small>· {d.event_name}</small>
                  </b>
                  <small>
                    {dateFr(d.event_date)}
                    {d.guests ? ` · ${d.guests} invités` : ""}
                    {d.budget ? ` · ${d.budget}` : ""}
                  </small>
                  <small className="dv-recu">
                    {d.number}, reçue le {recue(d.created_at)}
                  </small>
                </span>
                <span className={`dv-st ${STATUTS[d.status][1]}`}>{STATUTS[d.status][0]}</span>
              </button>
            );
          })
        ) : (
          <div className="carte bloc" style={{ textAlign: "center" }}>
            {devis.length
              ? "Aucune demande ici."
              : "Aucune demande pour l'instant. Elles arriveront ici dès qu'une cliente enverra le formulaire d'un événement."}
          </div>
        )}
      </div>
      {ouverte && <FenetreDevis d={ouverte} onClose={() => setOuverte(null)} changer={changer} />}
    </>
  );
}

function FenetreDevis({
  d,
  onClose,
  changer,
}: {
  d: DevisRow;
  onClose: () => void;
  changer: (d: DevisRow, s: StatutDevis) => Promise<void>;
}) {
  const reponse = lienReponse(d);
  return (
    <Modale
      titre={`${d.client_name} · ${d.event_name}`}
      sous={`Demande ${d.number}, reçue le ${recue(d.created_at)}`}
      onClose={onClose}
      pied={
        <>
          <button type="button" className="btn discret" onClick={onClose}>
            Fermer
          </button>
          <div className="droite">
            {reponse && (
              <a className="btn second" href={reponse} target="_blank" rel="noreferrer">
                <Ic n="tel" /> Répondre
              </a>
            )}
            {d.status === "nouvelle" && (
              <button
                type="button"
                className="btn principal"
                onClick={() => void changer(d, "envoye")}
              >
                <Ic n="check" /> J'ai envoyé le devis
              </button>
            )}
          </div>
        </>
      }
    >
      <div className="champ">
        <label>Où en est-elle ?</label>
      </div>
      <div className="etapes">
        {(Object.keys(STATUTS) as StatutDevis[]).map((k) => (
          <button
            type="button"
            key={k}
            className={`etape${d.status === k ? " on" : ""}`}
            onClick={() => d.status !== k && void changer(d, k)}
          >
            {STATUTS[k][0]}
          </button>
        ))}
      </div>
      <div className="cmd-lignes">
        <div>
          <span>Date</span>
          <b>{dateFr(d.event_date)}</b>
        </div>
        <div>
          <span>Invités</span>
          <b>{d.guests ?? "—"}</b>
        </div>
        <div>
          <span>Budget</span>
          <b>{d.budget || "—"}</b>
        </div>
        <div>
          <span>Réception</span>
          <b>
            {d.reception || "—"}
            {d.address ? ` · ${d.address}` : ""}
          </b>
        </div>
        <div>
          <span>Intéressée par</span>
          <b>{d.interests.join(", ") || "—"}</b>
        </div>
      </div>
      {d.message && (
        <div className="champ">
          <label>Son message</label>
          <div className="dv-msg">{d.message}</div>
        </div>
      )}
      <div className="champ">
        <label>Contact</label>
        <input value={d.contact} readOnly />
      </div>
    </Modale>
  );
}
