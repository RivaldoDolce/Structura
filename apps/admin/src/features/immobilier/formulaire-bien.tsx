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
  CHAMPS_SAISIE_BIEN,
  DOCUMENTS_JURIDIQUES_MAX,
  GALERIE_MAX,
  LIBELLES_TYPES_TRANSACTION,
  LONGUEUR_DESCRIPTION_BIEN_MAX,
  LONGUEUR_LOCALISATION_BIEN_MAX,
  LONGUEUR_QUARTIER_BIEN_MAX,
  LONGUEUR_REFERENCE_BIEN_MAX,
  LONGUEUR_TITRE_BIEN_MAX,
  NB_CHAMBRES_MAX,
  NB_PIECES_MAX,
  PRIX_FCFA_MAX,
  SURFACE_M2_MAX,
  TYPES_TRANSACTION,
  raisonRefusPublicationBien,
} from "@/domaine/immobilier";
import { ChoixCouverture } from "@/features/medias/choix-couverture";
import { GalerieImages } from "@/features/medias/galerie-images";
import { messageRefusAction } from "@/lib/message-erreur";
import { normaliserErreur } from "@/repositories/erreur-repository";

import { ChoixDocumentsBien } from "./choix-documents";
import {
  erreursFormulaireBien,
  referenceProposee,
  versSaisieBien,
} from "./valeurs-formulaire-bien";

import type { ChampSaisieBien } from "@/domaine/immobilier";
import type { CapacitesImmobilier } from "./capacites";
import type {
  ErreursFormulaireBien,
  ValeursFormulaireBien,
} from "./valeurs-formulaire-bien";
import type { MediaAsset } from "@/schemas/media";
import type { StatutPublication } from "@/schemas/base";

/**
 * Formulaire d'un bien immobilier, en deux colonnes (cahier §22).
 *
 * À gauche, ce qui décide de l'annonce : identité technique, titre, type de
 * transaction, localisation, prix, mesures et récit. À droite, ce qui décide
 * de la publication : couverture, galerie, documents juridiques et readiness.
 *
 * Aucune publication ici : on ne publie que ce qui est enregistré, et un
 * formulaire modifié publierait une version que la liste ne montre pas encore.
 * Le panneau « Publication » dit seulement ce qui manque ; le geste reste dans
 * la liste, sur une ligne enregistrée.
 *
 * La référence suit le titre tant que l'opérateur ne l'a pas touchée ; dès
 * qu'il la corrige, sa décision prime. Elle est ensuite figée à l'édition :
 * l'adresse publique du bien est construite dessus.
 */
export interface FormulaireBienProps {
  mode: "creation" | "edition";
  valeursInitiales: ValeursFormulaireBien;
  medias: readonly MediaAsset[];
  capacites: CapacitesImmobilier;
  /** Statut courant, ou `null` à la création : le bien naît brouillon. */
  statutActuel: StatutPublication | null;
  /** Enregistre et navigue ; une erreur est affichée sans perdre la saisie. */
  onEnregistrer: (valeurs: ValeursFormulaireBien) => Promise<void>;
  onAnnuler: () => void;
}

const IDS_CHAMPS: Record<ChampSaisieBien, string> = {
  titre: "bien-titre",
  typeTransaction: "bien-type",
  localisation: "bien-localisation",
  quartier: "bien-quartier",
  prixFcfa: "bien-prix",
  surfaceM2: "bien-surface",
  nbPieces: "bien-pieces",
  nbChambres: "bien-chambres",
  description: "bien-description",
  documentsJuridiques: "bien-documents",
  couvertureMediaId: "bien-couverture",
  galerie: "bien-galerie",
};

const ID_REFERENCE = "bien-reference";

/** Champs dont la valeur est une chaîne libre : tout sauf les listes. */
type ChampTexte =
  | "reference"
  | "titre"
  | "typeTransaction"
  | "localisation"
  | "quartier"
  | "prixFcfa"
  | "surfaceM2"
  | "nbPieces"
  | "nbChambres"
  | "description";

export function FormulaireBien({
  mode,
  valeursInitiales,
  medias,
  capacites,
  statutActuel,
  onEnregistrer,
  onAnnuler,
}: FormulaireBienProps) {
  const [valeurs, setValeurs] = useState(valeursInitiales);
  const [erreurs, setErreurs] = useState<ErreursFormulaireBien>({});
  const [soumis, setSoumis] = useState(false);
  const [erreurGlobale, setErreurGlobale] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [referenceTouchee, setReferenceTouchee] = useState(mode === "edition");
  const [modifie, setModifie] = useState(false);
  const [sortieDemandee, setSortieDemandee] = useState(false);

  const ciblePublication = {
    ...versSaisieBien(valeurs),
    statut: statutActuel ?? "BROUILLON",
  };
  const refusPublication = raisonRefusPublicationBien(ciblePublication);

  /** Signale une frappe : l'état devient « à enregistrer », l'erreur tombe. */
  function signaler(...champs: Array<ChampSaisieBien | "reference">): void {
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

    const aSignaler: Array<ChampSaisieBien | "reference"> = referenceAuto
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
      // La couverture et la galerie sont disjointes (cahier §22) : choisir
      // comme couverture une image déjà dans la galerie la retire de la
      // galerie, plutôt que de laisser le domaine refuser à l'enregistrement.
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

  function changerDocuments(documentsJuridiques: string[]): void {
    setValeurs((courantes) => ({ ...courantes, documentsJuridiques }));
    signaler("documentsJuridiques");
  }

  async function soumettre(evenement: FormEvent<HTMLFormElement>): Promise<void> {
    evenement.preventDefault();
    if (enCours) {
      return;
    }

    const prochaines = erreursFormulaireBien(valeurs, mode);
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
                  maxLength={LONGUEUR_REFERENCE_BIEN_MAX}
                  obligatoire
                  disabled={mode === "edition"}
                  indice={
                    mode === "edition"
                      ? "La référence est figée : l'adresse publique du bien est construite dessus."
                      : "Majuscules, chiffres et tirets simples. Elle est proposée depuis le titre et reste unique."
                  }
                />

                <Champ
                  id={IDS_CHAMPS.titre}
                  label="Titre de l'annonce"
                  value={valeurs.titre}
                  onChange={(evenement) => changerTexte("titre", evenement.target.value)}
                  erreur={erreursVisibles.titre}
                  maxLength={LONGUEUR_TITRE_BIEN_MAX}
                  obligatoire
                  indice={`${valeurs.titre.length}/${LONGUEUR_TITRE_BIEN_MAX} caractères. C'est ce que l'annonce affichera.`}
                />

                <Selecteur
                  id={IDS_CHAMPS.typeTransaction}
                  label="Type de transaction"
                  valeur={valeurs.typeTransaction}
                  options={[
                    { valeur: "", libelle: "Choisir un type" },
                    ...TYPES_TRANSACTION.map((type) => ({
                      valeur: type,
                      libelle: LIBELLES_TYPES_TRANSACTION[type],
                    })),
                  ]}
                  onChangement={(valeur) => changerTexte("typeTransaction", valeur)}
                  erreur={erreursVisibles.typeTransaction}
                />

                <Champ
                  id={IDS_CHAMPS.localisation}
                  label="Localisation"
                  value={valeurs.localisation}
                  onChange={(evenement) =>
                    changerTexte("localisation", evenement.target.value)
                  }
                  erreur={erreursVisibles.localisation}
                  maxLength={LONGUEUR_LOCALISATION_BIEN_MAX}
                  obligatoire
                  placeholder="Dakar, Plateau"
                  indice="Ville et zone, telles qu'un acheteur les cherche."
                />

                <Champ
                  id={IDS_CHAMPS.quartier}
                  label="Quartier"
                  value={valeurs.quartier}
                  onChange={(evenement) => changerTexte("quartier", evenement.target.value)}
                  erreur={erreursVisibles.quartier}
                  maxLength={LONGUEUR_QUARTIER_BIEN_MAX}
                  placeholder="Plateau"
                  indice="Facultatif. Précise la localisation sans la répéter."
                />
              </div>
            </Panneau>

            <Panneau titre="Prix et mesures">
              <div className="grid gap-4 p-4 sm:grid-cols-2">
                <Champ
                  id={IDS_CHAMPS.prixFcfa}
                  label="Prix (FCFA)"
                  value={valeurs.prixFcfa}
                  onChange={(evenement) => changerTexte("prixFcfa", evenement.target.value)}
                  erreur={erreursVisibles.prixFcfa}
                  inputMode="numeric"
                  maxLength={12}
                  obligatoire
                  placeholder="45000000"
                  indice={`Nombre entier, sans espace ni séparateur, jusqu'à ${PRIX_FCFA_MAX} FCFA.`}
                />

                <Champ
                  id={IDS_CHAMPS.surfaceM2}
                  label="Surface (m²)"
                  value={valeurs.surfaceM2}
                  onChange={(evenement) => changerTexte("surfaceM2", evenement.target.value)}
                  erreur={erreursVisibles.surfaceM2}
                  inputMode="numeric"
                  maxLength={7}
                  placeholder="85"
                  indice={`Facultative, jusqu'à ${SURFACE_M2_MAX} m².`}
                />

                <Champ
                  id={IDS_CHAMPS.nbPieces}
                  label="Pièces"
                  value={valeurs.nbPieces}
                  onChange={(evenement) => changerTexte("nbPieces", evenement.target.value)}
                  erreur={erreursVisibles.nbPieces}
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="4"
                  indice={`Facultatif, de 1 à ${NB_PIECES_MAX} pièces.`}
                />

                <Champ
                  id={IDS_CHAMPS.nbChambres}
                  label="Chambres"
                  value={valeurs.nbChambres}
                  onChange={(evenement) => changerTexte("nbChambres", evenement.target.value)}
                  erreur={erreursVisibles.nbChambres}
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="3"
                  indice={`Facultatif, jusqu'à ${NB_CHAMBRES_MAX} chambres.`}
                />

                <div className="sm:col-span-2">
                  <Zone
                    id={IDS_CHAMPS.description}
                    label="Description"
                    rows={7}
                    value={valeurs.description}
                    onChange={(evenement) =>
                      changerTexte("description", evenement.target.value)
                    }
                    erreur={erreursVisibles.description}
                    maxLength={LONGUEUR_DESCRIPTION_BIEN_MAX}
                    indice={`${valeurs.description.length}/${LONGUEUR_DESCRIPTION_BIEN_MAX} caractères. Texte brut, facultatif.`}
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
                  descriptionSelecteur="Seules les images prêtes de la médiathèque peuvent illustrer une annonce immobilière."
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
                <GalerieImages
                  medias={medias}
                  couvertureId={valeurs.couvertureMediaId}
                  valeurs={valeurs.galerie}
                  onChange={changerGalerie}
                  peutChoisir={capacites.lireMedias}
                  limite={GALERIE_MAX}
                  descriptionVide="La galerie montre le bien sous d'autres angles : séjour, extérieur, dépendances."
                  erreur={erreursVisibles.galerie}
                />
              </div>
            </Panneau>

            <Panneau titre="Documents juridiques" niveauTitre={3}>
              <div id={IDS_CHAMPS.documentsJuridiques} tabIndex={-1} className="p-4 focus:outline-none">
                <ChoixDocumentsBien
                  medias={medias}
                  valeurs={valeurs.documentsJuridiques}
                  onChange={changerDocuments}
                  peutChoisir={capacites.lireMedias}
                  limite={DOCUMENTS_JURIDIQUES_MAX}
                  erreur={erreursVisibles.documentsJuridiques}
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
                    ? "Ce bien est publié. Enregistrer met à jour l'annonce publiée ; pour la retirer, dépubliez-la depuis la liste."
                    : "Le bien est un brouillon. La publication se fait depuis la liste, après enregistrement."}
                </p>

                {refusPublication === null ? (
                  <p className="text-encre-2 text-xs leading-snug text-pretty">
                    Tous les champs requis sont réunis : le bien pourra être publié depuis la
                    liste.
                  </p>
                ) : (
                  <p className="text-danger text-xs leading-snug font-medium text-pretty">
                    {`Publication impossible pour l'instant : ${refusPublication}`}
                  </p>
                )}
              </div>
            </Panneau>
          </aside>
        </div>

        <div className="border-ligne bg-surface sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 border-t py-3">
          <p className="text-encre-3 text-xs text-pretty">
            {mode === "creation"
              ? "Le bien est créé en brouillon : la publication se fait depuis la liste, une fois la couverture choisie."
              : statutActuel === "PUBLIE"
                ? "Enregistrer met à jour la fiche publiée."
                : "La publication se fait depuis la liste, une fois les modifications enregistrées."}
          </p>

          <div className="flex items-center gap-2">
            <Bouton variante="secondaire" onClick={demanderSortie} disabled={enCours}>
              Annuler
            </Bouton>
            <Bouton type="submit" chargement={enCours} disabled={enCours}>
              {mode === "creation" ? "Créer le bien" : "Enregistrer les modifications"}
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
function premierChampFautif(erreurs: ErreursFormulaireBien): string | null {
  for (const champ of CHAMPS_SAISIE_BIEN) {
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
  erreurs: ErreursFormulaireBien,
  champ: ChampSaisieBien | "reference"
): ErreursFormulaireBien {
  if (erreurs[champ] === undefined) {
    return erreurs;
  }

  const suivantes = { ...erreurs };
  delete suivantes[champ];
  return suivantes;
}
