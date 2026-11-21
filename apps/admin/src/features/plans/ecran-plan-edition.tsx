import { useState } from "react";

import { useLocation, useNavigate, useParams } from "react-router-dom";

import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import { EtatErreur, EtatInterdit, EtatVide, SqueletteFormulaire } from "@/components/etat";
import { BadgeStatut, Bouton } from "@/components/ui";
import { formatDate } from "@/lib/formatage";
import { useRessource } from "@/hooks/use-ressource";
import { cheminAdmin } from "@/navigation/chemins";
import { ErreurRepository } from "@/repositories/erreur-repository";

import { capacitesPlans } from "./capacites";
import { chargerDonneesFormulairePlan } from "./donnees-formulaire";
import { FichePlanArchivee } from "./fiche-plan-archivee";
import { FormulairePlan } from "./formulaire-plan";
import { valeursDepuisPlan, versSaisiePlan } from "./valeurs-formulaire-plan";

import type { DonneesFormulairePlan } from "./donnees-formulaire";
import type { ValeursFormulairePlan } from "./valeurs-formulaire-plan";
import type { Plan } from "@/schemas/plan";

interface DonneesEdition extends DonneesFormulairePlan {
  plan: Plan | null;
}

/**
 * Édition d'un plan du catalogue.
 *
 * Le chargement est gardé par `plans.read` : un plan archivé reste consultable
 * en lecture seule, même pour un rôle qui ne peut pas modifier. L'édition
 * proprement dite exige `plans.update` ; un lecteur qui ouvre l'adresse d'un
 * plan vivant voit la page de permissions, pas un formulaire désactivé qui
 * laisserait croire à une panne.
 *
 * Le retour conserve la requête d'origine : revenir d'une édition doit
 * retrouver la file qu'on venait de quitter, avec ses filtres et sa recherche.
 * Le contrat n'expose pas de lecture unitaire : la liste fait foi et porte déjà
 * le tri. Une lecture unitaire viendra avec le service, sans changer cet écran.
 *
 * Le titre du plan n'est pas répété dans l'en-tête : la fiche archivée le porte
 * elle-même, et un fait ne s'écrit pas deux fois dans un écran.
 */
export function EcranPlanEdition() {
  const depot = useDepot();
  const session = useSessionCourante();
  const naviguer = useNavigate();
  const location = useLocation();
  const { planId = "" } = useParams();
  const [tentative, setTentative] = useState(0);

  const capacites = capacitesPlans(session.utilisateur.role);

  const etat = useRessource<DonneesEdition>(
    () =>
      capacites.lire
        ? Promise.all([chargerDonneesFormulairePlan(depot, capacites), depot.listPlans()]).then(
            ([donnees, plans]) => ({
              ...donnees,
              plan: plans.find((plan) => plan.id === planId) ?? null,
            })
          )
        : Promise.reject(
            new ErreurRepository("FORBIDDEN", "Ce rôle n'a pas le droit de lire le catalogue.")
          ),
    [depot, capacites.lire, capacites.lireMedias, planId, tentative]
  );

  const plan = etat.statut === "succes" ? etat.donnees.plan : null;

  /**
   * En-tête de l'écran.
   *
   * Un plan archivé garde un libellé générique : c'est sa fiche qui porte le
   * titre. Un plan introuvable ne s'annonce pas « Modifier » — l'état vide
   * dirait le contraire.
   */
  let titreEcran = capacites.modifier ? "Modifier le plan" : "Consulter le plan";
  let descriptionEcran = etat.statut === "chargement" ? "Lecture de la fiche." : "";

  if (etat.statut === "succes") {
    if (plan === null) {
      titreEcran = "Plan introuvable";
    } else if (plan.statut !== "ARCHIVE") {
      descriptionEcran = `« ${plan.reference} » — dernière modification le ${formatDate(plan.misAJourLe)}.`;
    }
  }

  /** Retour à la liste avec la requête d'origine, filtres compris. */
  function revenir(): void {
    naviguer({ pathname: cheminAdmin("/catalogue/plans"), search: location.search });
  }

  async function enregistrer(valeurs: ValeursFormulairePlan): Promise<void> {
    if (plan === null || !capacites.modifier) {
      return;
    }

    await depot.updatePlan(plan.id, versSaisiePlan(valeurs));
    revenir();
  }

  return (
    <>
      <header className="mb-7">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
            {titreEcran}
          </h1>
          {plan !== null && plan.statut !== "ARCHIVE" ? (
            <BadgeStatut statut={plan.statut} />
          ) : null}
        </div>
        <p className="text-encre-2 mt-1 min-h-5 text-sm text-pretty">{descriptionEcran}</p>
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

      {etat.statut === "succes" && plan === null ? (
        <EtatVide
          titre="Aucun plan à cette adresse"
          message="Cette adresse ne correspond à aucun plan. Il a peut-être été supprimé, ou le lien est incomplet."
          action={
            <Bouton variante="secondaire" onClick={revenir}>
              Retour aux plans
            </Bouton>
          }
        />
      ) : null}

      {etat.statut === "succes" && plan?.statut === "ARCHIVE" ? (
        <FichePlanArchivee plan={plan} medias={etat.donnees.medias} onRetour={revenir} />
      ) : null}

      {etat.statut === "succes" && plan !== null && plan.statut !== "ARCHIVE" && !capacites.modifier ? (
        <EtatInterdit retour={() => naviguer(cheminAdmin("/"))} />
      ) : null}

      {etat.statut === "succes" &&
      plan !== null &&
      plan.statut !== "ARCHIVE" &&
      capacites.modifier ? (
        <FormulairePlan
          key={plan.id}
          mode="edition"
          valeursInitiales={valeursDepuisPlan(plan)}
          medias={etat.donnees.medias}
          capacites={capacites}
          statutActuel={plan.statut}
          onEnregistrer={enregistrer}
          onAnnuler={revenir}
        />
      ) : null}
    </>
  );
}
