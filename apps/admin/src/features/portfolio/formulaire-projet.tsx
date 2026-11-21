import { useState } from "react";

import type { FormEvent } from "react";

import {
  BadgeStatut,
  Bouton,
  Champ,
  ConfirmationAction,
  Panneau,
  Selecteur,
  Zone,
} from "@/components/ui";
import {
  ANNEE_MAX,
  ANNEE_MIN,
  CHAMPS_SAISIE_PROJET,
  LONGUEUR_DESCRIPTION_PROJET_MAX,
  LONGUEUR_LOCALISATION_MAX,
  LONGUEUR_RESUME_PROJET_MAX,
  LONGUEUR_SLUG_PROJET_MAX,
  LONGUEUR_SURFACE_MAX,
  LONGUEUR_TITRE_PROJET_MAX,
  raisonRefusPublicationProjet,
} from "@/domaine/portfolio";
import { ChoixCouverture } from "@/features/medias/choix-couverture";
import { messageRefusAction } from "@/lib/message-erreur";
import { normaliserErreur } from "@/repositories/erreur-repository";

import { ApercuProjet } from "./apercu-projet";
import { ContenusAssocies } from "./contenus-associes";
import { GalerieProjet } from "./galerie-projet";
import { erreursFormulaireProjet, slugPropose, versSaisieProjet } from "./valeurs-formulaire-projet";

import type { ChampSaisieProjet, ErreursSaisieProjet } from "@/domaine/portfolio";
import type { ReferencesEditoriales } from "@/features/references-editoriales";
import type { CapacitesPortfolio } from "./capacites";
import type { ValeursFormulaireProjet } from "./valeurs-formulaire-projet";
import type { Contenu } from "@/schemas/contenu";
import type { MediaAsset } from "@/schemas/media";
import type { StatutPublication } from "@/schemas/base";

/**
 * Formulaire d'un projet du portfolio, en deux colonnes (cahier §23).
 *
 * À gauche, ce qui décide de la fiche : identité, adresse, récit, lieu et
 * rattachement. À droite, ce qui décide de la carte : couverture, galerie,
 * contenus associés, readiness de publication et aperçu.
 *
 * Aucune publication ici (N19) : on ne publie que ce qui est enregistré, et un
 * formulaire modifié publierait une version que l'aperçu ne montre pas. Le
 * panneau « Publication » dit seulement ce qui manque encore ; le geste reste
 * dans la liste, sur une ligne enregistrée.
 *
 * Le slug suit le titre tant que l'opérateur ne l'a pas touché ; dès qu'il le
 * corrige, sa décision prime. Une adresse recopiée à la main pour chaque projet
 * est une faute en attente.
 */
export interface FormulaireProjetProps {
  mode: "creation" | "edition";
  valeursInitiales: ValeursFormulaireProjet;
  references: ReferencesEditoriales;
  medias: readonly MediaAsset[];
  contenus: readonly Contenu[];
  capacites: CapacitesPortfolio;
  /** Statut courant, ou `null` à la création : le projet naît brouillon. */
  statutActuel: StatutPublication | null;
  /** Enregistre et navigue ; une erreur est affichée sans perdre la saisie. */
  onEnregistrer: (valeurs: ValeursFormulaireProjet) => Promise<void>;
  onAnnuler: () => void;
}

const IDS_CHAMPS: Record<ChampSaisieProjet, string> = {
  titre: "projet-titre",
  slug: "projet-slug",
  resume: "projet-resume",
  description: "projet-description",
  localisation: "projet-localisation",
  annee: "projet-annee",
  surface: "projet-surface",
  sectionId: "projet-section",
  categorieId: "projet-categorie",
  couvertureMediaId: "projet-couverture",
  galerie: "projet-galerie",
  contenusAssocies: "projet-contenus",
};

/** Champs dont la valeur est une chaîne libre : tout sauf les listes. */
type ChampTexte =
  | "titre"
  | "slug"
  | "resume"
  | "description"
  | "localisation"
  | "annee"
  | "surface"
  | "sectionId"
  | "categorieId";

export function FormulaireProjet({
  mode,
  valeursInitiales,
  references,
  medias,
  contenus,
  capacites,
  statutActuel,
  onEnregistrer,
  onAnnuler,
}: FormulaireProjetProps) {
  const [valeurs, setValeurs] = useState(valeursInitiales);
  const [erreurs, setErreurs] = useState<ErreursSaisieProjet>({});
  const [soumis, setSoumis] = useState(false);
  const [erreurGlobale, setErreurGlobale] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [slugTouche, setSlugTouche] = useState(mode === "edition");
  const [modifie, setModifie] = useState(false);
  const [sortieDemandee, setSortieDemandee] = useState(false);

  const categories = references.categoriesParSection.get(valeurs.sectionId) ?? [];
  const section = references.sectionsParId.get(valeurs.sectionId);
  const categorie =
    valeurs.categorieId === "" ? undefined : references.categoriesParId.get(valeurs.categorieId);
  const couverture = medias.find((media) => media.id === valeurs.couvertureMediaId) ?? null;
  const galerieMedias = valeurs.galerie
    .map((mediaId) => medias.find((media) => media.id === mediaId))
    .filter((media): media is MediaAsset => media !== undefined);

  const ciblePublication = {
    ...versSaisieProjet(valeurs),
    statut: statutActuel ?? "BROUILLON",
  };
  const refusPublication = raisonRefusPublicationProjet(ciblePublication);

  /** Signale une frappe : l'état devient « à enregistrer », l'erreur tombe. */
  function signaler(...champs: ChampSaisieProjet[]): void {
    setModifie(true);
    setErreurGlobale(null);
    setErreurs((courantes) => champs.reduce(effacerErreur, courantes));
  }

  function changerTexte(champ: ChampTexte, valeur: string): void {
    const slugAuto = champ === "titre" && !slugTouche;

    setValeurs((courantes) => {
      const suivantes = { ...courantes, [champ]: valeur };

      // Le slug suit le titre tant que l'opérateur ne l'a pas repris.
      if (slugAuto) {
        suivantes.slug = slugPropose(valeur);
      }

      // La catégorie appartient à sa section : changer de section vide la
      // sélection, sinon le formulaire enregistrerait un croisement impossible.
      if (champ === "sectionId") {
        suivantes.categorieId = "";
      }

      return suivantes;
    });

    const aSignaler: ChampSaisieProjet[] = slugAuto ? ["titre", "slug"] : [champ];
    signaler(...aSignaler);
  }

  function modifierSlug(valeur: string): void {
    setSlugTouche(true);
    changerTexte("slug", valeur);
  }

  function changerCouverture(mediaId: string): void {
    setValeurs((courantes) => ({
      ...courantes,
      couvertureMediaId: mediaId,
      // La couverture et la galerie sont disjointes (N20) : choisir comme
      // couverture une image déjà dans la galerie la retire de la galerie,
      // plutôt que de laisser le domaine refuser à l'enregistrement.
      galerie:
        mediaId === ""
          ? courantes.galerie
          : courantes.galerie.filter((imageId) => imageId !== mediaId),
    }));
    signaler("couvertureMediaId", "galerie");
  }

  function changerGalerie(galerie: string[]): void {
    setValeurs((courantes) => ({ ...courantes, galerie }));
    signaler("galerie");
  }

  function changerContenus(contenusAssocies: string[]): void {
    setValeurs((courantes) => ({ ...courantes, contenusAssocies }));
    signaler("contenusAssocies");
  }

  async function soumettre(evenement: FormEvent<HTMLFormElement>): Promise<void> {
    evenement.preventDefault();
    if (enCours) {
      return;
    }

    const prochaines = erreursFormulaireProjet(valeurs);
    setSoumis(true);
    setErreurs(prochaines);

    const premier = CHAMPS_SAISIE_PROJET.find((champ) => prochaines[champ] !== undefined);
    if (premier !== undefined) {
      // Le focus dit où commencer : un message sous un champ hors écran ne
      // sert à rien. L'identifiant est stable, un seul formulaire par page.
      document.getElementById(IDS_CHAMPS[premier])?.focus();
      return;
    }

    setErreurGlobale(null);
    setEnCours(true);
    try {
      await onEnregistrer(valeurs);
      setModifie(false);
    } catch (cause) {
      // La saisie reste intacte : un conflit d'adresse se corrige, il ne se
      // ressaisit pas.
      setErreurGlobale(messageRefusAction(normaliserErreur(cause)));
    } finally {
      setEnCours(false);
    }
  }

  function demanderSortie(): void {
    if (modifie) {
      setSortieDemandee(true);
    } else {
      onAnnuler();
    }
  }

  const erreursVisibles = soumis ? erreurs : {};
  const nombreErreurs = Object.keys(erreursVisibles).length;

  return (
    <>
      <form
        noValidate
        onSubmit={(evenement) => void soumettre(evenement)}
        className="flex flex-col gap-4"
      >
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="flex min-w-0 flex-col gap-4">
            {erreurGlobale !== null ? (
              <p
                role="alert"
                className="border-danger/40 bg-danger/5 text-danger rounded-md border px-3 py-2 text-sm text-pretty"
              >
                {erreurGlobale}
              </p>
            ) : null}

            {nombreErreurs > 0 ? (
              <p
                role="alert"
                className="border-danger/40 bg-danger/5 text-danger rounded-md border px-3 py-2 text-sm text-pretty"
              >
                {nombreErreurs === 1
                  ? "Un point doit être corrigé avant d'enregistrer."
                  : `${nombreErreurs} points doivent être corrigés avant d'enregistrer.`}
              </p>
            ) : null}

            <Panneau titre="Identification">
              <div className="flex flex-col gap-4 p-4">
                <Champ
                  id={IDS_CHAMPS.titre}
                  label="Titre"
                  value={valeurs.titre}
                  onChange={(evenement) => changerTexte("titre", evenement.target.value)}
                  erreur={erreursVisibles.titre}
                  maxLength={LONGUEUR_TITRE_PROJET_MAX}
                  obligatoire
                  indice={`${valeurs.titre.length}/${LONGUEUR_TITRE_PROJET_MAX} caractères. C'est ce que la carte affichera.`}
                />

                <Champ
                  id={IDS_CHAMPS.slug}
                  label="Adresse (slug)"
                  value={valeurs.slug}
                  onChange={(evenement) => modifierSlug(evenement.target.value)}
                  erreur={erreursVisibles.slug}
                  maxLength={LONGUEUR_SLUG_PROJET_MAX}
                  obligatoire
                  indice="Minuscules, chiffres et tirets simples. Cette adresse doit rester unique."
                />

                <Zone
                  id={IDS_CHAMPS.resume}
                  label="Résumé"
                  rows={3}
                  value={valeurs.resume}
                  onChange={(evenement) => changerTexte("resume", evenement.target.value)}
                  erreur={erreursVisibles.resume}
                  maxLength={LONGUEUR_RESUME_PROJET_MAX}
                  obligatoire
                  indice={`${valeurs.resume.length}/${LONGUEUR_RESUME_PROJET_MAX} caractères. C'est le texte de la carte.`}
                />

                <Zone
                  id={IDS_CHAMPS.description}
                  label="Description"
                  rows={8}
                  value={valeurs.description}
                  onChange={(evenement) => changerTexte("description", evenement.target.value)}
                  erreur={erreursVisibles.description}
                  maxLength={LONGUEUR_DESCRIPTION_PROJET_MAX}
                  indice={`${valeurs.description.length}/${LONGUEUR_DESCRIPTION_PROJET_MAX} caractères. Texte brut, facultatif.`}
                />
              </div>
            </Panneau>

            <Panneau titre="Contexte">
              <div className="grid gap-4 p-4 sm:grid-cols-2">
                <Selecteur
                  id={IDS_CHAMPS.sectionId}
                  label="Section"
                  valeur={valeurs.sectionId}
                  options={[
                    { valeur: "", libelle: "Choisir une section" },
                    ...references.sections.map((candidate) => ({
                      valeur: candidate.id,
                      libelle:
                        candidate.supprimeLe === null
                          ? candidate.nom
                          : `${candidate.nom} (archivée)`,
                    })),
                  ]}
                  onChangement={(valeur) => changerTexte("sectionId", valeur)}
                  erreur={erreursVisibles.sectionId}
                />

                <Selecteur
                  id={IDS_CHAMPS.categorieId}
                  label="Catégorie"
                  valeur={valeurs.categorieId}
                  disabled={valeurs.sectionId === ""}
                  options={[
                    {
                      valeur: "",
                      libelle:
                        valeurs.sectionId === ""
                          ? "Choisissez une section"
                          : "Sans catégorie",
                    },
                    ...categories.map((candidate) => ({
                      valeur: candidate.id,
                      libelle:
                        candidate.supprimeLe === null
                          ? candidate.nom
                          : `${candidate.nom} (archivée)`,
                    })),
                    ...(valeurs.categorieId !== "" &&
                    !categories.some((candidate) => candidate.id === valeurs.categorieId)
                      ? [{ valeur: valeurs.categorieId, libelle: "Catégorie archivée" }]
                      : []),
                  ]}
                  onChangement={(valeur) => changerTexte("categorieId", valeur)}
                  erreur={erreursVisibles.categorieId}
                  indice="Facultative : elle précise le rattachement sans le remplacer."
                />

                <div className="sm:col-span-2">
                  <Champ
                    id={IDS_CHAMPS.localisation}
                    label="Localisation"
                    value={valeurs.localisation}
                    onChange={(evenement) =>
                      changerTexte("localisation", evenement.target.value)
                    }
                    erreur={erreursVisibles.localisation}
                    maxLength={LONGUEUR_LOCALISATION_MAX}
                    obligatoire
                    placeholder="Yaoundé, Cameroun"
                    indice="La carte publique doit dire où se trouve le projet."
                  />
                </div>

                <Champ
                  id={IDS_CHAMPS.annee}
                  label="Année"
                  value={valeurs.annee}
                  onChange={(evenement) => changerTexte("annee", evenement.target.value)}
                  erreur={erreursVisibles.annee}
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="2025"
                  indice={`Facultative, entre ${ANNEE_MIN} et ${ANNEE_MAX}.`}
                />

                <Champ
                  id={IDS_CHAMPS.surface}
                  label="Surface"
                  value={valeurs.surface}
                  onChange={(evenement) => changerTexte("surface", evenement.target.value)}
                  erreur={erreursVisibles.surface}
                  maxLength={LONGUEUR_SURFACE_MAX}
                  placeholder="340 m²"
                  indice="Chaîne d'affichage, facultative."
                />
              </div>
            </Panneau>
          </div>

          <aside className="flex min-w-0 flex-col gap-4">
            <Panneau titre="Couverture" niveauTitre={3}>
              <div
                id={IDS_CHAMPS.couvertureMediaId}
                tabIndex={-1}
                className="p-4 focus:outline-none"
              >
                <ChoixCouverture
                  medias={medias}
                  valeur={valeurs.couvertureMediaId}
                  onChange={changerCouverture}
                  peutChoisir={capacites.lireMedias}
                  exclus={valeurs.galerie}
                  descriptionSelecteur="Seules les images prêtes de la médiathèque peuvent illustrer un projet."
                />
                {erreursVisibles.couvertureMediaId !== undefined ? (
                  <p className="text-danger mt-2 text-xs leading-snug font-medium">
                    {erreursVisibles.couvertureMediaId}
                  </p>
                ) : null}
              </div>
            </Panneau>

            <Panneau titre="Galerie" niveauTitre={3}>
              <div id={IDS_CHAMPS.galerie} tabIndex={-1} className="p-4 focus:outline-none">
                <GalerieProjet
                  medias={medias}
                  couvertureId={valeurs.couvertureMediaId}
                  valeurs={valeurs.galerie}
                  onChange={changerGalerie}
                  peutChoisir={capacites.lireMedias}
                  erreur={erreursVisibles.galerie}
                />
              </div>
            </Panneau>

            <Panneau titre="Contenus associés" niveauTitre={3}>
              <div id={IDS_CHAMPS.contenusAssocies} tabIndex={-1} className="p-4 focus:outline-none">
                <ContenusAssocies
                  contenus={contenus}
                  references={references}
                  valeurs={valeurs.contenusAssocies}
                  onChange={changerContenus}
                  peutChoisir={capacites.lireContenus}
                  erreur={erreursVisibles.contenusAssocies}
                />
              </div>
            </Panneau>

            <Panneau titre="Publication" niveauTitre={3}>
              <div className="flex flex-col gap-2 p-4">
                <div className="flex items-center gap-2">
                  <BadgeStatut statut={statutActuel ?? "BROUILLON"} />
                </div>

                <p className="text-encre-2 text-xs leading-snug text-pretty">
                  {statutActuel === "PUBLIE"
                    ? "Ce projet est publié. Enregistrer met à jour la fiche publiée ; pour le retirer, dépubliez-le depuis la liste."
                    : "Le projet est un brouillon. La publication se fait depuis la liste, après enregistrement."}
                </p>

                {refusPublication === null ? (
                  <p className="text-encre-2 text-xs leading-snug text-pretty">
                    Tous les champs requis sont réunis : le projet pourra être publié depuis la
                    liste.
                  </p>
                ) : (
                  <p className="text-danger text-xs leading-snug font-medium text-pretty">
                    {`Publication impossible pour l'instant : ${refusPublication}`}
                  </p>
                )}
              </div>
            </Panneau>

            <ApercuProjet
              valeurs={valeurs}
              section={section}
              categorie={categorie}
              couverture={couverture}
              galerie={galerieMedias}
            />
          </aside>
        </div>

        <div className="border-ligne bg-surface sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 border-t py-3">
          <p className="text-encre-3 text-xs text-pretty">
            {mode === "creation"
              ? "Le projet est créé en brouillon : la publication se fait depuis la liste, une fois la couverture choisie."
              : statutActuel === "PUBLIE"
                ? "Enregistrer met à jour la fiche publiée."
                : "La publication se fait depuis la liste, une fois les modifications enregistrées."}
          </p>

          <div className="flex items-center gap-2">
            <Bouton variante="secondaire" onClick={demanderSortie} disabled={enCours}>
              Annuler
            </Bouton>
            <Bouton type="submit" chargement={enCours} disabled={enCours}>
              {mode === "creation" ? "Créer le projet" : "Enregistrer les modifications"}
            </Bouton>
          </div>
        </div>
      </form>

      {sortieDemandee ? (
        <ConfirmationAction
          titre="Abandonner les modifications ?"
          consequence="Les champs saisis ne seront pas enregistrés."
          libelleConfirmer="Abandonner"
          onConfirmer={() => {
            setSortieDemandee(false);
            onAnnuler();
          }}
          onFermer={() => setSortieDemandee(false)}
        />
      ) : null}
    </>
  );
}

/**
 * Retire l'erreur d'un champ sans recopier la liste des champs fautifs.
 *
 * Le formulaire ne garde que les erreurs visibles : une erreur corrigée qui
 * resterait affichée ferait douter de la correction elle-même.
 */
function effacerErreur(
  erreurs: ErreursSaisieProjet,
  champ: ChampSaisieProjet
): ErreursSaisieProjet {
  if (erreurs[champ] === undefined) {
    return erreurs;
  }

  const suivantes = { ...erreurs };
  delete suivantes[champ];
  return suivantes;
}
