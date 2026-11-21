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
  CARACTERISTIQUES_MAX,
  CHAMPS_SAISIE_PLAN,
  GALERIE_MAX,
  LIBELLES_TYPES_BATIMENT,
  LONGUEUR_CARACTERISTIQUE_MAX,
  LONGUEUR_DESCRIPTION_PLAN_MAX,
  LONGUEUR_REFERENCE_PLAN_MAX,
  LONGUEUR_TITRE_PLAN_MAX,
  PRIX_FCFA_MAX,
  SUPERFICIE_M2_MAX,
  TYPES_BATIMENT,
  raisonRefusPublicationPlan,
} from "@/domaine/plan";
import { ChoixCouverture } from "@/features/medias/choix-couverture";
import { ChoixDocument } from "@/features/medias/choix-document";
import { GalerieImages } from "@/features/medias/galerie-images";
import { messageRefusAction } from "@/lib/message-erreur";
import { normaliserErreur } from "@/repositories/erreur-repository";

import { ApercuPlan } from "./apercu-plan";
import {
  erreursFormulairePlan,
  referenceProposee,
  versSaisiePlan,
} from "./valeurs-formulaire-plan";

import type { ChampSaisiePlan } from "@/domaine/plan";
import type { CapacitesPlans } from "./capacites";
import type { ErreursFormulairePlan, ValeursFormulairePlan } from "./valeurs-formulaire-plan";
import type { MediaAsset } from "@/schemas/media";
import type { StatutPublication } from "@/schemas/base";

/**
 * Formulaire d'un plan du catalogue, en deux colonnes (cahier §20).
 *
 * À gauche, ce qui décide de la fiche : identité technique, titre, type, prix,
 * mesures, description et caractéristiques. À droite, ce qui décide de la
 * vente : couverture, fichier complet, galerie, readiness de publication et
 * aperçu de la carte.
 *
 * Aucune publication ici : on ne publie que ce qui est enregistré, et un
 * formulaire modifié publierait une version que l'aperçu ne montre pas. Le
 * panneau « Publication » dit seulement ce qui manque encore ; le geste reste
 * dans la liste, sur une ligne enregistrée.
 *
 * La référence suit le titre tant que l'opérateur ne l'a pas touchée ; dès
 * qu'il la corrige, sa décision prime. Elle est ensuite figée à l'édition :
 * l'adresse publique du plan est construite dessus.
 */
export interface FormulairePlanProps {
  mode: "creation" | "edition";
  valeursInitiales: ValeursFormulairePlan;
  medias: readonly MediaAsset[];
  capacites: CapacitesPlans;
  /** Statut courant, ou `null` à la création : le plan naît brouillon. */
  statutActuel: StatutPublication | null;
  /** Enregistre et navigue ; une erreur est affichée sans perdre la saisie. */
  onEnregistrer: (valeurs: ValeursFormulairePlan) => Promise<void>;
  onAnnuler: () => void;
}

const IDS_CHAMPS: Record<ChampSaisiePlan, string> = {
  titre: "plan-titre",
  typeBatiment: "plan-type",
  prixFcfa: "plan-prix",
  superficieM2: "plan-superficie",
  nbNiveaux: "plan-niveaux",
  nbChambres: "plan-chambres",
  nbSallesDeBain: "plan-salles-de-bain",
  description: "plan-description",
  caracteristiques: "plan-caracteristiques",
  couvertureMediaId: "plan-couverture",
  fichierMediaId: "plan-fichier",
  galerie: "plan-galerie",
};

const ID_REFERENCE = "plan-reference";

/** Champs dont la valeur est une chaîne libre : tout sauf les listes. */
type ChampTexte =
  | "reference"
  | "titre"
  | "typeBatiment"
  | "prixFcfa"
  | "superficieM2"
  | "nbNiveaux"
  | "nbChambres"
  | "nbSallesDeBain"
  | "description"
  | "caracteristiques";

export function FormulairePlan({
  mode,
  valeursInitiales,
  medias,
  capacites,
  statutActuel,
  onEnregistrer,
  onAnnuler,
}: FormulairePlanProps) {
  const [valeurs, setValeurs] = useState(valeursInitiales);
  const [erreurs, setErreurs] = useState<ErreursFormulairePlan>({});
  const [soumis, setSoumis] = useState(false);
  const [erreurGlobale, setErreurGlobale] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [referenceTouchee, setReferenceTouchee] = useState(mode === "edition");
  const [modifie, setModifie] = useState(false);
  const [sortieDemandee, setSortieDemandee] = useState(false);

  const couverture = medias.find((media) => media.id === valeurs.couvertureMediaId) ?? null;
  const fichier = medias.find((media) => media.id === valeurs.fichierMediaId) ?? null;
  const galerieMedias = valeurs.galerie
    .map((mediaId) => medias.find((media) => media.id === mediaId))
    .filter((media): media is MediaAsset => media !== undefined);

  const ciblePublication = {
    ...versSaisiePlan(valeurs),
    statut: statutActuel ?? "BROUILLON",
  };
  const refusPublication = raisonRefusPublicationPlan(ciblePublication);

  /** Signale une frappe : l'état devient « à enregistrer », l'erreur tombe. */
  function signaler(...champs: Array<ChampSaisiePlan | "reference">): void {
    setModifie(true);
    setErreurGlobale(null);
    setErreurs((courantes) => champs.reduce(effacerErreur, courantes));
  }

  function changerTexte(champ: ChampTexte, valeur: string): void {
    const referenceAuto = champ === "titre" && mode === "creation" && !referenceTouchee;

    setValeurs((courantes) => {
      const suivantes = { ...courantes, [champ]: valeur };

      // La référence suit le titre tant que l'opérateur ne l'a pas reprise.
      if (referenceAuto) {
        suivantes.reference = referenceProposee(valeur);
      }

      return suivantes;
    });

    const aSignaler: Array<ChampSaisiePlan | "reference"> = referenceAuto
      ? ["titre", "reference"]
      : [champ];
    signaler(...aSignaler);
  }

  function modifierReference(valeur: string): void {
    setReferenceTouchee(true);
    changerTexte("reference", valeur);
  }

  function changerCouverture(mediaId: string): void {
    setValeurs((courantes) => ({
      ...courantes,
      couvertureMediaId: mediaId,
      // La couverture et la galerie sont disjointes (cahier §20) : choisir
      // comme couverture une image déjà dans la galerie la retire de la
      // galerie, plutôt que de laisser le domaine refuser à l'enregistrement.
      galerie:
        mediaId === ""
          ? courantes.galerie
          : courantes.galerie.filter((imageId) => imageId !== mediaId),
    }));
    signaler("couvertureMediaId", "galerie");
  }

  function changerFichier(mediaId: string): void {
    setValeurs((courantes) => ({ ...courantes, fichierMediaId: mediaId }));
    signaler("fichierMediaId");
  }

  function changerGalerie(galerie: string[]): void {
    setValeurs((courantes) => ({ ...courantes, galerie }));
    signaler("galerie");
  }

  async function soumettre(evenement: FormEvent<HTMLFormElement>): Promise<void> {
    evenement.preventDefault();
    if (enCours) {
      return;
    }

    const prochaines = erreursFormulairePlan(valeurs, mode);
    setSoumis(true);
    setErreurs(prochaines);

    const premier =
      mode === "creation" && prochaines.reference !== undefined
        ? ID_REFERENCE
        : premierChampFautif(prochaines);
    if (premier !== null) {
      // Le focus dit où commencer : un message sous un champ hors écran ne
      // sert à rien. L'identifiant est stable, un seul formulaire par page.
      document.getElementById(premier)?.focus();
      return;
    }

    setErreurGlobale(null);
    setEnCours(true);
    try {
      await onEnregistrer(valeurs);
      setModifie(false);
    } catch (cause) {
      // La saisie reste intacte : un conflit de référence se corrige, il ne
      // se ressaisit pas.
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
                  id={ID_REFERENCE}
                  label="Référence"
                  value={valeurs.reference}
                  onChange={(evenement) => modifierReference(evenement.target.value)}
                  erreur={erreursVisibles.reference}
                  maxLength={LONGUEUR_REFERENCE_PLAN_MAX}
                  obligatoire
                  disabled={mode === "edition"}
                  indice={
                    mode === "edition"
                      ? "La référence est figée : l'adresse publique du plan est construite dessus."
                      : "Majuscules, chiffres et tirets simples. Elle est proposée depuis le titre et reste unique."
                  }
                />

                <Champ
                  id={IDS_CHAMPS.titre}
                  label="Titre"
                  value={valeurs.titre}
                  onChange={(evenement) => changerTexte("titre", evenement.target.value)}
                  erreur={erreursVisibles.titre}
                  maxLength={LONGUEUR_TITRE_PLAN_MAX}
                  obligatoire
                  indice={`${valeurs.titre.length}/${LONGUEUR_TITRE_PLAN_MAX} caractères. C'est ce que la carte affichera.`}
                />

                <Selecteur
                  id={IDS_CHAMPS.typeBatiment}
                  label="Type de bâtiment"
                  valeur={valeurs.typeBatiment}
                  options={[
                    { valeur: "", libelle: "Choisir un type" },
                    ...TYPES_BATIMENT.map((type) => ({
                      valeur: type,
                      libelle: LIBELLES_TYPES_BATIMENT[type],
                    })),
                  ]}
                  onChangement={(valeur) => changerTexte("typeBatiment", valeur)}
                  erreur={erreursVisibles.typeBatiment}
                />

                <Champ
                  id={IDS_CHAMPS.prixFcfa}
                  label="Prix (FCFA)"
                  value={valeurs.prixFcfa}
                  onChange={(evenement) => changerTexte("prixFcfa", evenement.target.value)}
                  erreur={erreursVisibles.prixFcfa}
                  inputMode="numeric"
                  maxLength={12}
                  obligatoire
                  placeholder="4500000"
                  indice={`Nombre entier, sans espace ni séparateur, jusqu'à ${PRIX_FCFA_MAX} FCFA.`}
                />
              </div>
            </Panneau>

            <Panneau titre="Mesures et récit">
              <div className="grid gap-4 p-4 sm:grid-cols-2">
                <Champ
                  id={IDS_CHAMPS.superficieM2}
                  label="Superficie (m²)"
                  value={valeurs.superficieM2}
                  onChange={(evenement) => changerTexte("superficieM2", evenement.target.value)}
                  erreur={erreursVisibles.superficieM2}
                  inputMode="numeric"
                  maxLength={7}
                  placeholder="340"
                  indice={`Facultative, jusqu'à ${SUPERFICIE_M2_MAX} m².`}
                />

                <Champ
                  id={IDS_CHAMPS.nbNiveaux}
                  label="Niveaux"
                  value={valeurs.nbNiveaux}
                  onChange={(evenement) => changerTexte("nbNiveaux", evenement.target.value)}
                  erreur={erreursVisibles.nbNiveaux}
                  inputMode="numeric"
                  maxLength={3}
                  placeholder="2"
                  indice="Facultatif. Deux niveaux correspondent à un R+1."
                />

                <Champ
                  id={IDS_CHAMPS.nbChambres}
                  label="Chambres"
                  value={valeurs.nbChambres}
                  onChange={(evenement) => changerTexte("nbChambres", evenement.target.value)}
                  erreur={erreursVisibles.nbChambres}
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="5"
                  indice="Facultatif."
                />

                <Champ
                  id={IDS_CHAMPS.nbSallesDeBain}
                  label="Salles de bain"
                  value={valeurs.nbSallesDeBain}
                  onChange={(evenement) => changerTexte("nbSallesDeBain", evenement.target.value)}
                  erreur={erreursVisibles.nbSallesDeBain}
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="4"
                  indice="Facultatif."
                />

                <div className="sm:col-span-2">
                  <Zone
                    id={IDS_CHAMPS.description}
                    label="Description"
                    rows={7}
                    value={valeurs.description}
                    onChange={(evenement) => changerTexte("description", evenement.target.value)}
                    erreur={erreursVisibles.description}
                    maxLength={LONGUEUR_DESCRIPTION_PLAN_MAX}
                    indice={`${valeurs.description.length}/${LONGUEUR_DESCRIPTION_PLAN_MAX} caractères. Texte brut, facultatif.`}
                  />
                </div>

                <div className="sm:col-span-2">
                  <Zone
                    id={IDS_CHAMPS.caracteristiques}
                    label="Caractéristiques"
                    rows={6}
                    value={valeurs.caracteristiques}
                    onChange={(evenement) =>
                      changerTexte("caracteristiques", evenement.target.value)
                    }
                    erreur={erreursVisibles.caracteristiques}
                    indice={`Une caractéristique par ligne, ${CARACTERISTIQUES_MAX} au maximum, ${LONGUEUR_CARACTERISTIQUE_MAX} caractères chacune.`}
                  />
                </div>
              </div>
            </Panneau>
          </div>

          <aside className="flex min-w-0 flex-col gap-4">
            <Panneau titre="Couverture" niveauTitre={3}>
              <div id={IDS_CHAMPS.couvertureMediaId} tabIndex={-1} className="p-4 focus:outline-none">
                <ChoixCouverture
                  medias={medias}
                  valeur={valeurs.couvertureMediaId}
                  onChange={changerCouverture}
                  peutChoisir={capacites.lireMedias}
                  exclus={valeurs.galerie}
                  descriptionSelecteur="Seules les images prêtes de la médiathèque peuvent illustrer un plan."
                />
                {erreursVisibles.couvertureMediaId !== undefined ? (
                  <p className="text-danger mt-2 text-xs leading-snug font-medium">
                    {erreursVisibles.couvertureMediaId}
                  </p>
                ) : null}
              </div>
            </Panneau>

            <Panneau titre="Fichier complet" niveauTitre={3}>
              <div id={IDS_CHAMPS.fichierMediaId} tabIndex={-1} className="p-4 focus:outline-none">
                <ChoixDocument
                  medias={medias}
                  valeur={valeurs.fichierMediaId}
                  onChange={changerFichier}
                  peutChoisir={capacites.lireMedias}
                />
                {erreursVisibles.fichierMediaId !== undefined ? (
                  <p className="text-danger mt-2 text-xs leading-snug font-medium">
                    {erreursVisibles.fichierMediaId}
                  </p>
                ) : null}
              </div>
            </Panneau>

            <Panneau titre="Galerie" niveauTitre={3}>
              <div id={IDS_CHAMPS.galerie} tabIndex={-1} className="p-4 focus:outline-none">
                <GalerieImages
                  medias={medias}
                  couvertureId={valeurs.couvertureMediaId}
                  valeurs={valeurs.galerie}
                  onChange={changerGalerie}
                  peutChoisir={capacites.lireMedias}
                  limite={GALERIE_MAX}
                  descriptionVide="La galerie montre le plan sous d'autres angles : façade, coupe ou détail."
                  erreur={erreursVisibles.galerie}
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
                    ? "Ce plan est publié. Enregistrer met à jour la fiche publiée ; pour le retirer, dépubliez-le depuis la liste."
                    : "Le plan est un brouillon. La publication se fait depuis la liste, après enregistrement."}
                </p>

                {refusPublication === null ? (
                  <p className="text-encre-2 text-xs leading-snug text-pretty">
                    Tous les champs requis sont réunis : le plan pourra être publié depuis la
                    liste.
                  </p>
                ) : (
                  <p className="text-danger text-xs leading-snug font-medium text-pretty">
                    {`Publication impossible pour l'instant : ${refusPublication}`}
                  </p>
                )}
              </div>
            </Panneau>

            <ApercuPlan
              valeurs={valeurs}
              couverture={couverture}
              galerie={galerieMedias}
              fichier={fichier}
            />
          </aside>
        </div>

        <div className="border-ligne bg-surface sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 border-t py-3">
          <p className="text-encre-3 text-xs text-pretty">
            {mode === "creation"
              ? "Le plan est créé en brouillon : la publication se fait depuis la liste, une fois la couverture choisie."
              : statutActuel === "PUBLIE"
                ? "Enregistrer met à jour la fiche publiée."
                : "La publication se fait depuis la liste, une fois les modifications enregistrées."}
          </p>

          <div className="flex items-center gap-2">
            <Bouton variante="secondaire" onClick={demanderSortie} disabled={enCours}>
              Annuler
            </Bouton>
            <Bouton type="submit" chargement={enCours} disabled={enCours}>
              {mode === "creation" ? "Créer le plan" : "Enregistrer les modifications"}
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
 * Premier champ fautif dans l'ordre de lecture.
 *
 * Le focus dit où commencer : un message sous un champ hors écran ne sert à
 * rien, et l'ordre des champs est celui que l'opérateur voit.
 */
function premierChampFautif(erreurs: ErreursFormulairePlan): string | null {
  for (const champ of CHAMPS_SAISIE_PLAN) {
    if (erreurs[champ] !== undefined) {
      return IDS_CHAMPS[champ];
    }
  }
  return null;
}

/**
 * Retire l'erreur d'un champ sans recopier la liste des champs fautifs.
 *
 * Le formulaire ne garde que les erreurs visibles : une erreur corrigée qui
 * resterait affichée ferait douter de la correction elle-même.
 */
function effacerErreur(
  erreurs: ErreursFormulairePlan,
  champ: ChampSaisiePlan | "reference"
): ErreursFormulairePlan {
  if (erreurs[champ] === undefined) {
    return erreurs;
  }

  const suivantes = { ...erreurs };
  delete suivantes[champ];
  return suivantes;
}
