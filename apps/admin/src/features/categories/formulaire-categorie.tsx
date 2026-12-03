import { useState } from "react";

import { Bouton, Champ, Panneau, Zone } from "@/components/ui";
import { erreursSaisieCategorie, PROFONDEUR_MAX } from "@/domaine/categories";
import { slugDepuisNom } from "@/domaine/sections";
import {
  versSaisieCreationCategorie,
  versSaisieModificationCategorie,
} from "./valeurs-formulaire-categorie";

import type { ChampSaisie } from "@/domaine/sections";
import type {
  PlacementCategorie,
  ValeursFormulaireCategorie,
} from "./valeurs-formulaire-categorie";
import type { SaisieCategorie, SaisieCreationCategorie } from "@/schemas/categorie";

/**
 * Formulaire de catégorie : identité à gauche, emplacement fixé à droite.
 *
 * L'adresse est proposée depuis le nom tant que l'opérateur ne l'a pas
 * corrigée — la dérivation se fait à l'écriture, jamais dans un effet,
 * sinon le rendu suivant écraserait la correction. L'emplacement est
 * affiché en lecture seule : la place dans l'arbre se choisit à la création
 * (parent porté par l'URL) ou par déplacement, jamais ici.
 */
export interface ProprietesFormulaireCategorie {
  mode?: "creation" | "edition";
  valeursInitiales: ValeursFormulaireCategorie;
  placement: PlacementCategorie;
  erreurService?: string | null;
  envoiEnCours?: boolean;
  onSoumettre: (saisie: SaisieCreationCategorie | SaisieCategorie) => void;
  onAnnuler?: () => void;
  /** Signalé à chaque frappe : l'écran d'édition sait alors qu'un départ doit être confirmé. */
  onModifier?: () => void;
}

type ErreursChamps = Partial<Record<ChampSaisie, string>>;

export function FormulaireCategorie({
  mode = "creation",
  valeursInitiales,
  placement,
  erreurService,
  envoiEnCours = false,
  onSoumettre,
  onAnnuler,
  onModifier,
}: ProprietesFormulaireCategorie) {
  const [valeurs, setValeurs] = useState(valeursInitiales);
  const [erreurs, setErreurs] = useState<ErreursChamps>({});
  // En édition, l'adresse lue est canonique : la réécrire à chaque nom
  // casserait l'URL publique de la page.
  const [adresseTouchee, setAdresseTouchee] = useState(valeursInitiales.slug.trim().length > 0);

  function modifier(partiel: Partial<ValeursFormulaireCategorie>): void {
    const suitNom = partiel.nom !== undefined && !adresseTouchee;
    setValeurs((precedentes) => {
      const suivantes = { ...precedentes, ...partiel };
      if (suitNom && partiel.nom !== undefined) {
        suivantes.slug = slugDepuisNom(partiel.nom);
      }
      return suivantes;
    });
    onModifier?.();
  }

  function effacerErreur(champ: ChampSaisie): void {
    setErreurs((precedentes) => {
      if (!precedentes[champ]) return precedentes;
      const suivantes = { ...precedentes };
      delete suivantes[champ];
      return suivantes;
    });
  }

  function soumettre(evenement: React.FormEvent): void {
    evenement.preventDefault();
    const saisie =
      mode === "creation"
        ? versSaisieCreationCategorie(valeurs, placement)
        : versSaisieModificationCategorie(valeurs);
    const fautes = erreursSaisieCategorie(saisie);
    setErreurs(fautes);
    if (Object.keys(fautes).length > 0) return;
    onSoumettre(saisie);
  }

  return (
    <form
      onSubmit={soumettre}
      noValidate
      className="grid items-start gap-4 lg:grid-cols-[1fr_22rem]"
    >
      <Panneau titre={mode === "creation" ? "Identité de la catégorie" : "Général"}>
        <div className="flex flex-col gap-4 px-4 py-4">
          <Champ
            id="categorie-nom"
            label="Nom"
            obligatoire
            value={valeurs.nom}
            onChange={(e) => {
              modifier({ nom: e.target.value });
              effacerErreur("nom");
            }}
            erreur={erreurs.nom}
            indice="Le nom tel qu'il apparaîtra sur le site public."
            disabled={envoiEnCours}
            autoComplete="off"
            maxLength={80}
          />
          <Champ
            id="categorie-adresse"
            label="Adresse"
            value={valeurs.slug}
            onChange={(e) => {
              setAdresseTouchee(true);
              modifier({ slug: e.target.value });
              effacerErreur("slug");
            }}
            erreur={erreurs.slug}
            indice="Proposée depuis le nom, corrigeable : identifiant unique d'URL."
            disabled={envoiEnCours}
            autoComplete="off"
            maxLength={160}
          />
          <Zone
            id="categorie-description"
            label="Description"
            value={valeurs.description}
            onChange={(e) => {
              modifier({ description: e.target.value });
              effacerErreur("description");
            }}
            erreur={erreurs.description}
            indice="Texte long, optionnel. Une ligne blanche n'est pas une description."
            disabled={envoiEnCours}
            rows={5}
            maxLength={4000}
          />
          <Champ
            id="categorie-ordre"
            label="Ordre"
            obligatoire
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={valeurs.ordre}
            onChange={(e) => {
              modifier({ ordre: e.target.value });
              effacerErreur("ordre");
            }}
            erreur={erreurs.ordre}
            indice="Rang parmi les sœurs, 0 = premier."
            disabled={envoiEnCours}
          />
          {erreurService ? (
            <p role="alert" className="text-danger text-sm leading-snug font-medium">
              {erreurService}
            </p>
          ) : null}
          <div className="border-ligne flex justify-end gap-2 border-t pt-4">
            {onAnnuler ? (
              <Bouton
                type="button"
                variante="secondaire"
                onClick={onAnnuler}
                disabled={envoiEnCours}
              >
                Annuler
              </Bouton>
            ) : null}
            <Bouton type="submit" variante="primaire" chargement={envoiEnCours}>
              {mode === "creation" ? "Créer la catégorie" : "Enregistrer"}
            </Bouton>
          </div>
        </div>
      </Panneau>

      <Emplacement placement={placement} />
    </form>
  );
}

/**
 * Emplacement dans l'arbre, en lecture seule.
 *
 * Trois informations et rien d'autre : la section qui reçoit, la position
 * exacte (racine ou sous quel parent), et le niveau atteint — car un
 * opérateur qui place une catégorie doit voir tout de suite si l'arbre
 * lui permet encore d'y enfouir la suite.
 */
function Emplacement({ placement }: { placement: PlacementCategorie }) {
  const dernierParent =
    placement.cheminParents.length > 0
      ? placement.cheminParents[placement.cheminParents.length - 1]
      : null;
  const niveau = placement.cheminParents.length + 1;

  return (
    <Panneau titre="Emplacement dans l'arbre">
      <div className="flex flex-col gap-2 px-4 py-4">
        <p className="font-mono text-encre-3 text-xs font-medium tracking-[0.04em] uppercase">Section</p>
        <p className="text-encre font-medium">{placement.libelleSection}</p>

        <p className="font-mono text-encre-3 mt-2 text-xs font-medium tracking-[0.04em] uppercase">Position</p>
        <p className="text-encre text-sm">
          {dernierParent ? `Sous « ${dernierParent} »` : "Racine de la section"}
        </p>

        <p className="text-encre-2 text-sm">
          Niveau {niveau} sur {PROFONDEUR_MAX + 1}
        </p>

        <p className="text-encre-2 text-xs leading-snug">
          La place dans l'arbre se choisit à la création, puis par déplacement : ce formulaire
          ne la change pas.
        </p>
      </div>
    </Panneau>
  );
}
