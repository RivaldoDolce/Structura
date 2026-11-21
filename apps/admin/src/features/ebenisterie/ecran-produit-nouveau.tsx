import { useState } from "react";

import { useNavigate } from "react-router-dom";

import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import { EtatErreur, EtatInterdit, SqueletteFormulaire } from "@/components/etat";
import { useRessource } from "@/hooks/use-ressource";
import { cheminAdmin } from "@/navigation/chemins";
import { ErreurRepository } from "@/repositories/erreur-repository";

import { capacitesEbenisterie } from "./capacites";
import { chargerDonneesFormulaireProduit } from "./donnees-formulaire";
import { FormulaireProduit } from "./formulaire-produit";
import { valeursProduitVierges, versSaisieCreationProduit } from "./valeurs-formulaire-produit";

import type { ValeursFormulaireProduit } from "./valeurs-formulaire-produit";

/**
 * Création d'un produit d'ébénisterie.
 *
 * Le formulaire n'est monté qu'une fois la médiathèque lue : un sélecteur vide
 * obligerait à recharger la page pour choisir une couverture. Un produit naît
 * toujours en brouillon ; la publication se fait depuis la liste, sur une
 * version enregistrée.
 *
 * La création revient à la liste complète : un brouillon ne doit pas se cacher
 * derrière un filtre laissé par une visite précédente, ce qui ferait croire à
 * un échec.
 */
export function EcranProduitNouveau() {
  const depot = useDepot();
  const session = useSessionCourante();
  const naviguer = useNavigate();
  const [tentative, setTentative] = useState(0);

  const capacites = capacitesEbenisterie(session.utilisateur.role);

  const etat = useRessource(
    () =>
      capacites.creer
        ? chargerDonneesFormulaireProduit(depot, capacites)
        : Promise.reject(
            new ErreurRepository(
              "FORBIDDEN",
              "Ce rôle ne peut pas créer de produit d'ébénisterie."
            )
          ),
    [depot, capacites.creer, capacites.lireMedias, tentative]
  );

  async function enregistrer(valeurs: ValeursFormulaireProduit): Promise<void> {
    await depot.createProduitEbenisterie(versSaisieCreationProduit(valeurs));
    naviguer(cheminAdmin("/catalogue/ebenisterie"));
  }

  return (
    <>
      <header className="mb-7">
        <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
          Nouveau produit
        </h1>
        <p className="text-encre-2 mt-1 text-sm text-pretty">
          Le produit naît en brouillon : sa référence est proposée depuis le nom,
          et il sera publiable après enregistrement et choix d'une couverture.
        </p>
      </header>

      <p
        role="status"
        aria-live="polite"
        className="text-encre-2 mb-4 min-h-5 text-sm text-pretty empty:mb-0"
      >
        {etat.statut === "chargement" ? "Chargement du formulaire" : ""}
      </p>

      {etat.statut === "chargement" ? <SqueletteFormulaire /> : null}

      {etat.statut === "erreur" ? (
        <EtatErreur
          erreur={etat.erreur}
          relance={() => setTentative((compteur) => compteur + 1)}
        />
      ) : null}

      {etat.statut === "interdit" ? (
        <EtatInterdit retour={() => naviguer(cheminAdmin("/"))} />
      ) : null}

      {etat.statut === "succes" ? (
        <FormulaireProduit
          mode="creation"
          valeursInitiales={valeursProduitVierges()}
          medias={etat.donnees.medias}
          capacites={capacites}
          statutActuel={null}
          onEnregistrer={enregistrer}
          onAnnuler={() => naviguer(cheminAdmin("/catalogue/ebenisterie"))}
        />
      ) : null}
    </>
  );
}