import { useState } from "react";

import type { FormEvent } from "react";

import { Bouton, Champ, ConfirmationAction, Panneau, Selecteur } from "@/components/ui";
import { ChoixCouverture } from "@/features/medias/choix-couverture";
import { GalerieImages } from "@/features/medias/galerie-images";
import { referenceProposee } from "./valeurs-formulaire-produit";
import { erreursFormulaireProduit } from "./valeurs-formulaire-produit";
import { messageRefusAction } from "@/lib/message-erreur";
import { normaliserErreur } from "@/repositories/erreur-repository";

import type { ChampSaisieProduit } from "@/domaine/ebenisterie";
import type { CapacitesEbenisterie } from "./capacites";
import type { ErreursFormulaireProduit, ValeursFormulaireProduit } from "./valeurs-formulaire-produit";
import type { MediaAsset } from "@/schemas/media";
import type { StatutPublication } from "@/schemas/base";

import { ESSENCES_BOIS, GALERIE_MAX } from "@/domaine/ebenisterie";

export interface FormulaireProduitProps {
  mode: "creation" | "edition";
  valeursInitiales: ValeursFormulaireProduit;
  medias: readonly MediaAsset[];
  capacites: CapacitesEbenisterie;
  statutActuel: StatutPublication | null;
  onEnregistrer: (valeurs: ValeursFormulaireProduit) => Promise<void>;
  onAnnuler: () => void;
}

const IDS_CHAMPS: Record<ChampSaisieProduit, string> = {
  nom: "produit-nom",
  essenceBois: "produit-essence",
  prixFcfa: "produit-prix",
  longueurCm: "produit-longueur",
  largeurCm: "produit-largeur",
  hauteurCm: "produit-hauteur",
  description: "produit-description",
  options: "produit-options",
  couvertureMediaId: "produit-couverture",
  galerie: "produit-galerie",
};


/** Champs dont la valeur est une chaîne libre : tout sauf les listes. */
type ChampTexte =
  | "reference"
  | "nom"
  | "essenceBois"
  | "prixFcfa"
  | "longueurCm"
  | "largeurCm"
  | "hauteurCm"
  | "description"
  | "options";

export function FormulaireProduit({
  mode,
  valeursInitiales,
  medias,
  capacites,
  statutActuel,
  onEnregistrer,
  onAnnuler,
}: FormulaireProduitProps) {
  const [valeurs, setValeurs] = useState<ValeursFormulaireProduit>(valeursInitiales);
  const [erreurs, setErreurs] = useState<ErreursFormulaireProduit>({});
  const [enCours, setEnCours] = useState(false);
  const [sortieDemandee, setSortieDemandee] = useState(false);
  const [referenceVerrouillee, setReferenceVerrouillee] = useState(false);

  const dynamique = mode === "creation" && !referenceVerrouillee;
  const reference = dynamique ? referenceProposee(valeurs.nom) : valeurs.reference;

  function changer(champ: ChampTexte, valeur: string): void {
    setValeurs((precedentes: ValeursFormulaireProduit) => ({ ...precedentes, [champ]: valeur }));
    if (champ === "nom" && dynamique && !referenceVerrouillee) {
      setValeurs((precedentes: ValeursFormulaireProduit) => ({
        ...precedentes,
        reference: referenceProposee(valeur),
      }));
    }
    setErreurs((precedents) => {
      const suivantes = { ...precedents };
      delete suivantes[champ];
      return suivantes;
    });
  }

  function changerReference(valeur: string): void {
    setValeurs((precedentes: ValeursFormulaireProduit) => ({
      ...precedentes,
      reference: valeur,
    }));
    setReferenceVerrouillee(true);
    setErreurs((precedents) => {
      const suivantes = { ...precedents };
      delete suivantes.reference;
      return suivantes;
    });
  }

  function changerEssence(valeur: string): void {
    setValeurs((precedentes: ValeursFormulaireProduit) => ({ ...precedentes, essenceBois: valeur }));
    setErreurs((precedents) => {
      const suivantes = { ...precedents };
      delete suivantes.essenceBois;
      return suivantes;
    });
  }

  function changerPrix(valeur: string): void {
    setValeurs((precedentes: ValeursFormulaireProduit) => ({ ...precedentes, prixFcfa: valeur }));
    setErreurs((precedents) => {
      const suivantes = { ...precedents };
      delete suivantes.prixFcfa;
      return suivantes;
    });
  }

  function changerDescription(valeur: string): void {
    setValeurs((precedentes: ValeursFormulaireProduit) => ({ ...precedentes, description: valeur }));
    setErreurs((precedents) => {
      const suivantes = { ...precedents };
      delete suivantes.description;
      return suivantes;
    });
  }

  function changerOptions(valeur: string): void {
    setValeurs((precedentes: ValeursFormulaireProduit) => ({ ...precedentes, options: valeur }));
    setErreurs((precedents) => {
      const suivantes = { ...precedents };
      delete suivantes.options;
      return suivantes;
    });
  }

  function changerCouverture(id: string | null): void {
    setValeurs((precedentes: ValeursFormulaireProduit) => ({
      ...precedentes,
      couvertureMediaId: id ?? "",
    }));
    setErreurs((precedents) => {
      const suivantes = { ...precedents };
      delete suivantes.couvertureMediaId;
      return suivantes;
    });
  }

  function changerGalerie(ids: string[]): void {
    setValeurs((precedentes: ValeursFormulaireProduit) => ({ ...precedentes, galerie: [...ids] }));
    setErreurs((precedents) => {
      const suivantes = { ...precedents };
      delete suivantes.galerie;
      return suivantes;
    });
  }


  async function soumettre(evenement: FormEvent): Promise<void> {
    evenement.preventDefault();
    const prochain = erreursFormulaireProduit(valeurs, mode);
    setErreurs(prochain);
    if (Object.keys(prochain).length > 0) {
      return;
    }
    setEnCours(true);
    try {
      await onEnregistrer(valeurs);
    } catch (cause) {
      setEnCours(false);
      const refus = normaliserErreur(cause);
      setErreurs((precedents) => ({
        ...precedents,
        __service: messageRefusAction(refus),
      }));
      return;
    }
    setEnCours(false);
  }

  function demanderSortie(): void {
    setSortieDemandee(true);
  }

  return (
    <form onSubmit={soumettre} noValidate className="flex flex-col gap-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 flex flex-col gap-6">
          <Panneau>
            <div className="flex items-center justify-between gap-2 mb-4">
              <h3 className="font-mono text-encre text-sm font-medium uppercase text-xs">
                Identité
              </h3>
              {mode === "creation" ? (
                <span className="text-encre-3 text-xs">Proposée depuis le nom</span>
              ) : (
                <span className="text-danger text-xs font-medium">Figée</span>
              )}
            </div>

            <Champ
              id="produit-reference"
              label="Référence technique"
              value={reference}
              placeholder="Ex. EB-TABLE-PAD-12"
              onChange={(evenement) => changerReference(evenement.target.value)}
              indice={
                mode === "creation"
                  ? "Majuscules, chiffres et tirets simples uniquement."
                  : "Figée après création : l'adresse publique du produit est construite dessus."
              }
              obligatoire={false}
            />

            <Champ
              id={IDS_CHAMPS.nom}
              label="Nom du produit"
              value={valeurs.nom}
              placeholder="Ex. Table de réunion en padouk"
              onChange={(evenement) => changer("nom", evenement.target.value)}
              indice="Le nom porte la référence tant qu'elle n'est pas corrigée."
              obligatoire={false}
            />

            <Selecteur
              id={IDS_CHAMPS.essenceBois}
              label="Essence de bois"
              valeur={valeurs.essenceBois}
              options={[
                { valeur: "", libelle: "Choisir une essence" },
                ...ESSENCES_BOIS.map((essence) => ({
                  valeur: essence,
                  libelle: essence.charAt(0).toUpperCase() + essence.slice(1),
                })),
              ]}
              erreur={erreurs.essenceBois}
              onChangement={(valeur) => changerEssence(valeur)}
              indice=""
            />

            <Champ
              id={IDS_CHAMPS.prixFcfa}
              label="Prix de base (FCFA)"
              type="number"
              value={valeurs.prixFcfa}
              onChange={(evenement) => changerPrix(evenement.target.value)}
              obligatoire={false}
            />

            <div className="grid grid-cols-3 gap-4">
              <Champ
                id={IDS_CHAMPS.longueurCm}
                label="Longueur (cm)"
                type="number"
                value={valeurs.longueurCm}
                onChange={(evenement) => changer("longueurCm", evenement.target.value)}
                obligatoire={false}
              />
              <Champ
                id={IDS_CHAMPS.largeurCm}
                label="Largeur (cm)"
                type="number"
                value={valeurs.largeurCm}
                onChange={(evenement) => changer("largeurCm", evenement.target.value)}
                obligatoire={false}
              />
              <Champ
                id={IDS_CHAMPS.hauteurCm}
                label="Hauteur (cm)"
                type="number"
                value={valeurs.hauteurCm}
                onChange={(evenement) => changer("hauteurCm", evenement.target.value)}
                obligatoire={false}
              />
            </div>
          </Panneau>

          <Panneau>
            <div className="flex items-center justify-between gap-2 mb-4">
              <h3 className="font-mono text-encre text-sm font-medium uppercase text-xs">
                Description et options
              </h3>
            </div>

            <Champ
              id={IDS_CHAMPS.description}
              label="Description"
              value={valeurs.description}
              onChange={(evenement) => changerDescription(evenement.target.value)}
              obligatoire={false}
            />

            <Champ
              id={IDS_CHAMPS.options}
              label="Options / caractéristiques"
              value={valeurs.options}
              onChange={(evenement) => changerOptions(evenement.target.value)}
              obligatoire={false}
            />
          </Panneau>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-6">
          <Panneau>
            <h3 className="font-mono text-encre text-sm font-medium uppercase mb-4 text-xs">
              Couverture et galerie
            </h3>
            <ChoixCouverture
              valeur={valeurs.couvertureMediaId}
              medias={medias}
              onChange={changerCouverture}
              peutChoisir={capacites.lireMedias}
            />
            <GalerieImages
              couvertureId={valeurs.couvertureMediaId ?? ""}
              valeurs={valeurs.galerie}
              medias={medias}
              onChange={changerGalerie}
              peutChoisir={capacites.lireMedias}
              limite={GALERIE_MAX}
              descriptionVide="Aucune image dans la galerie : ajoutez des photos du produit depuis la médiathèque."
            />
          </Panneau>

          <Panneau>
            <h3 className="font-mono text-encre text-sm font-medium uppercase mb-4 text-xs">
              Publication
            </h3>
            <p className="text-encre-2 text-xs leading-snug text-pretty mb-4">
              Un produit naît brouillon. La publication se décide depuis la
              liste, une fois la fiche enregistrée.
            </p>
            <div className="space-y-3">
              <div className="flex items-start gap-2">
                <span className="text-encre text-xs mt-0.5">
                  {statutActuel === "PUBLIE" ? "Publié" : "Brouillon"}
                </span>
              </div>
              <p className="text-encre-2 text-xs leading-snug text-pretty">
                Tous les champs requis sont réunis : le produit pourra être
                publié depuis la liste.
              </p>
            </div>
          </Panneau>
        </div>
      </div>

      <div className="border-ligne bg-surface sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 border-t py-3">
        <p className="text-encre-3 text-xs text-pretty">
          {mode === "creation"
            ? "Le produit est créé en brouillon : la publication se fait depuis la liste, une fois la couverture choisie."
            : statutActuel === "PUBLIE"
              ? "Enregistrer met à jour la fiche publiée."
              : "La publication se fait depuis la liste, une fois les modifications enregistrées."}
        </p>

        <div className="flex items-center gap-2">
          <Bouton variante="secondaire" onClick={demanderSortie} disabled={enCours}>
            Annuler
          </Bouton>
          <Bouton type="submit" chargement={enCours} disabled={enCours}>
            {mode === "creation" ? "Créer le produit" : "Enregistrer les modifications"}
          </Bouton>
        </div>
      </div>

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
    </form>
  );
}
