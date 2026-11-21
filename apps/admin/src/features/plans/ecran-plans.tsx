import { useMemo } from "react";

import { useNavigate, useSearchParams } from "react-router-dom";

import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import { Annonce, EtatErreur, EtatInterdit, EtatVide, SqueletteListe } from "@/components/etat";
import { Bouton, Cartouche } from "@/components/ui";
import { filtrerPlans } from "@/domaine/plan";
import { cheminAdmin } from "@/navigation/chemins";
import { FILTRES_PLANS_VIDES } from "@/schemas/plan";

import { BarreFiltresPlans } from "./barre-filtres";
import { actionsLignePossibles } from "./capacites";
import { ecrireFiltresPlans, lireFiltresPlans } from "./filtres-url";
import { TablePlans } from "./table-plans";
import { usePlansEcran } from "./use-plans-ecran";

import type { ActionsPlans, DonneesPlans } from "./use-plans-ecran";
import type { CapacitesPlans } from "./capacites";
import type { MesureCartouche } from "@/components/ui";
import type { EtatRessource } from "@/hooks/use-ressource";
import type { FiltresPlans, Plan } from "@/schemas/plan";

/**
 * Écran « Plans » — le catalogue des produits vendus (cahier §20).
 *
 * Les états non-happy passent avant le happy path : le chargement occupe la
 * place exacte de la table, le vide global et le vide filtré sont deux écrans
 * distincts — l'un appelle une création, l'autre une réinitialisation — et le
 * refus de permission ne se confond jamais avec une panne.
 *
 * Les filtres vivent dans l'adresse : une vue filtrée se partage telle quelle,
 * et l'édition transporte la sélection pour retrouver la liste d'où l'on vient.
 * Une seule région « live » porte les messages : deux régions concurrentes se
 * couperaient la parole.
 */
export function EcranPlans() {
  const depot = useDepot();
  const session = useSessionCourante();
  const role = session.utilisateur.role;
  const [parametres, setParametres] = useSearchParams();

  const { etat, plans, capacites, annonce, recharger, actions } = usePlansEcran(depot, role);

  const requete = parametres.toString();
  const filtres = useMemo(() => lireFiltresPlans(requete), [requete]);
  const visibles = useMemo(() => filtrerPlans(plans, filtres), [plans, filtres]);

  function changerFiltres(nouveaux: FiltresPlans): void {
    // `replace` : filtrer n'est pas une navigation, et l'historique ne doit pas
    // se remplir d'une entrée par frappe.
    setParametres(ecrireFiltresPlans(nouveaux), { replace: true });
  }

  return (
    <>
      <header className="mb-7">
        <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">Plans</h1>
        <p className="text-encre-2 mt-1 text-sm text-pretty">
          Le catalogue des plans vendus : référence technique, mesures, prix en FCFA et fichier
          complet livré après paiement.
        </p>
      </header>

      <Annonce
        texte={annonce ?? (etat.statut === "chargement" ? "Chargement du catalogue" : "")}
      />

      <Contenu
        etat={etat}
        plans={plans}
        visibles={visibles}
        filtres={filtres}
        capacites={capacites}
        actions={actions}
        onChangementFiltres={changerFiltres}
        onRecharger={recharger}
      />
    </>
  );
}

interface ProprietesContenu {
  etat: EtatRessource<DonneesPlans>;
  plans: Plan[];
  visibles: Plan[];
  filtres: FiltresPlans;
  capacites: CapacitesPlans;
  actions: ActionsPlans;
  onChangementFiltres: (filtres: FiltresPlans) => void;
  onRecharger: () => void;
}

function Contenu({
  etat,
  plans,
  visibles,
  filtres,
  capacites,
  actions,
  onChangementFiltres,
  onRecharger,
}: ProprietesContenu) {
  const naviguer = useNavigate();

  switch (etat.statut) {
    case "chargement":
      return <SqueletteListe />;

    case "erreur":
      return <EtatErreur erreur={etat.erreur} relance={onRecharger} />;

    case "interdit":
      return <EtatInterdit retour={() => naviguer(cheminAdmin("/"))} />;

    case "succes":
      return (
        <div className="flex flex-col gap-4">
          <Cartouche
            reference="Plans"
            statut={libelleStatut(plans.length)}
            misAJour={dernierEcrit(plans)}
            mesures={mesuresDe(plans)}
            note="Le site public n'est pas branché : publier enregistre un statut, pas encore une page de catalogue."
          />

          {plans.length === 0 ? (
            <EtatVide
              titre="Aucun plan pour l'instant"
              message="Le catalogue est vide. Créez un premier plan pour vendre un modèle de l'entreprise."
              action={
                capacites.creer ? (
                  <Bouton
                    variante="primaire"
                    onClick={() => naviguer(cheminAdmin("/catalogue/plans/nouveau"))}
                  >
                    Créer un plan
                  </Bouton>
                ) : undefined
              }
            />
          ) : (
            <>
              <BarreFiltresPlans
                filtres={filtres}
                resultats={visibles.length}
                total={plans.length}
                onChangement={onChangementFiltres}
              />

              {visibles.length === 0 ? (
                <EtatVide
                  titre="Aucun plan ne correspond à ces filtres"
                  message="D'autres plans existent. Réinitialisez les filtres pour les retrouver."
                  action={
                    <Bouton
                      variante="secondaire"
                      onClick={() => onChangementFiltres(FILTRES_PLANS_VIDES)}
                    >
                      Réinitialiser les filtres
                    </Bouton>
                  }
                />
              ) : (
                <TablePlans
                  plans={visibles}
                  medias={etat.donnees.medias}
                  capacites={capacites}
                  actions={actions}
                  colonneActions={actionsLignePossibles(capacites)}
                />
              )}
            </>
          )}
        </div>
      );
  }
}

function libelleStatut(total: number): string {
  if (total === 0) {
    return "Aucun plan";
  }
  return `${total} plan${total > 1 ? "s" : ""}`;
}

/** Dernière écriture du catalogue, ou absence assumée. */
function dernierEcrit(plans: Plan[]): string | null {
  return plans.reduce<string | null>(
    (derniere, plan) =>
      derniere === null || plan.misAJourLe > derniere ? plan.misAJourLe : derniere,
    null
  );
}

/** Mesures du cartouche : ce que le catalogue contient vraiment. */
function mesuresDe(plans: Plan[]): MesureCartouche[] {
  const compter = (statut: Plan["statut"]) => plans.filter((plan) => plan.statut === statut).length;
  // Les ventes d'un plan archivé restent des ventes réelles : le total les
  // conserve, il ne raconte pas l'histoire du catalogue autrement qu'elle est.
  const ventes = plans.reduce((total, plan) => total + plan.nbVentes, 0);

  return [
    { libelle: "Brouillons", valeur: String(compter("BROUILLON")) },
    { libelle: "Publiés", valeur: String(compter("PUBLIE")) },
    { libelle: "Archivés", valeur: String(compter("ARCHIVE")) },
    { libelle: "Ventes", valeur: String(ventes) },
  ];
}
