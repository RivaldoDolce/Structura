import { useState } from "react";

import { useNavigate } from "react-router-dom";

import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import { EtatErreur, EtatInterdit, SqueletteFormulaire } from "@/components/etat";
import { useRessource } from "@/hooks/use-ressource";
import { cheminAdmin } from "@/navigation/chemins";
import { ErreurRepository } from "@/repositories/erreur-repository";

import { capacitesPlans } from "./capacites";
import { chargerDonneesFormulairePlan } from "./donnees-formulaire";
import { FormulairePlan } from "./formulaire-plan";
import { valeursPlanVierges, versSaisieCreationPlan } from "./valeurs-formulaire-plan";

import type { ValeursFormulairePlan } from "./valeurs-formulaire-plan";

/**
 * Création d'un plan du catalogue.
 *
 * Le formulaire n'est monté qu'une fois la médiathèque lue : un sélecteur vide
 * obligerait à recharger la page pour choisir une couverture. Un plan naît
 * toujours en brouillon ; la publication se fait depuis la liste, sur une
 * version enregistrée.
 *
 * La création revient à la liste **complète** : un brouillon ne doit pas se
 * cacher derrière un filtre laissé par une visite précédente, ce qui ferait
 * croire à un échec.
 */
export function EcranPlanNouveau() {
  const depot = useDepot();
  const session = useSessionCourante();
  const naviguer = useNavigate();
  const [tentative, setTentative] = useState(0);

  const capacites = capacitesPlans(session.utilisateur.role);

  const etat = useRessource(
    () =>
      capacites.creer
        ? chargerDonneesFormulairePlan(depot, capacites)
        : Promise.reject(
            new ErreurRepository("FORBIDDEN", "Ce rôle ne peut pas créer de plan.")
          ),
    [depot, capacites.creer, capacites.lireMedias, tentative]
  );

  async function enregistrer(valeurs: ValeursFormulairePlan): Promise<void> {
    await depot.createPlan(versSaisieCreationPlan(valeurs));
    naviguer(cheminAdmin("/catalogue/plans"));
  }

  return (
    <>
      <header className="mb-7">
        <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
          Nouveau plan
        </h1>
        <p className="text-encre-2 mt-1 text-sm text-pretty">
          Le plan naît en brouillon : sa référence est proposée depuis le titre, et il ne sera
          publiable qu'après enregistrement et choix d'une couverture.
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
        <EtatErreur erreur={etat.erreur} relance={() => setTentative((compteur) => compteur + 1)} />
      ) : null}

      {etat.statut === "interdit" ? (
        <EtatInterdit retour={() => naviguer(cheminAdmin("/"))} />
      ) : null}

      {etat.statut === "succes" ? (
        <FormulairePlan
          mode="creation"
          valeursInitiales={valeursPlanVierges()}
          medias={etat.donnees.medias}
          capacites={capacites}
          statutActuel={null}
          onEnregistrer={enregistrer}
          onAnnuler={() => naviguer(cheminAdmin("/catalogue/plans"))}
        />
      ) : null}
    </>
  );
}
