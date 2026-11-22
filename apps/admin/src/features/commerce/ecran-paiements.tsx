import { useMemo } from "react";

import { useNavigate, useSearchParams } from "react-router-dom";

import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import {
  Annonce,
  EtatErreur,
  EtatInterdit,
  EtatVide,
  SqueletteListe,
} from "@/components/etat";
import { Bouton, Cartouche } from "@/components/ui";
import { filtrerPaiements } from "@/domaine/commerce";
import { formatFcfa } from "@/lib/formatage";
import { cheminAdmin } from "@/navigation/chemins";
import { FILTRES_PAIEMENTS_VIDES } from "@/schemas/commerce";

import { BarreFiltresPaiements } from "./barre-filtres-paiements";
import { actionsPaiementPossibles } from "./capacites";
import { ecrireFiltresPaiements, lireFiltresPaiements } from "./filtres-url";
import { TablePaiements } from "./table-paiements";
import { useCommerceEcran } from "./use-commerce-ecran";

import type { CapacitesCommerce } from "./capacites";
import type { ActionsCommerce, DonneesCommerce } from "./use-commerce-ecran";
import type { MesureCartouche } from "@/components/ui";
import type { EtatRessource } from "@/hooks/use-ressource";
import type { FiltresPaiements, Paiement } from "@/schemas/commerce";

/**
 * Liste des paiements (cahier §26).
 *
 * C’est le registre des encaissements CinetPay. L’écran montre la preuve, mais
 * ne compose jamais un montant : réconcilier, déclarer un échec ou rembourser
 * sont des transitions motivées, inscrites à l’audit de la commande.
 */
export function EcranPaiements() {
  const depot = useDepot();
  const session = useSessionCourante();
  const role = session.utilisateur.role;
  const [parametres, setParametres] = useSearchParams();

  const { etat, commandes, paiements, capacites, annonce, recharger, actions } =
    useCommerceEcran(depot, role, "paiements");

  const requete = parametres.toString();
  const filtres = useMemo(() => lireFiltresPaiements(requete), [requete]);
  const visibles = useMemo(
    () => filtrerPaiements(paiements, filtres),
    [paiements, filtres]
  );

  function changerFiltres(nouveaux: FiltresPaiements): void {
    setParametres(ecrireFiltresPaiements(nouveaux), { replace: true });
  }

  return (
    <>
      <header className="mb-7">
        <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
          Paiements
        </h1>
        <p className="text-encre-2 mt-1 text-sm text-pretty">
          Encaissements transmis par CinetPay. Une réconciliation affirme
          qu’un paiement a réellement été reçu ; un remboursement rend la
          totalité d’une commande payée, avant livraison.
        </p>
      </header>

      <Annonce
        texte={
          annonce ??
          (etat.statut === "chargement" ? "Chargement des paiements" : "")
        }
      />

      <Contenu
        etat={etat}
        commandes={commandes}
        paiements={paiements}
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
  etat: EtatRessource<DonneesCommerce>;
  commandes: DonneesCommerce["commandes"];
  paiements: Paiement[];
  visibles: Paiement[];
  filtres: FiltresPaiements;
  capacites: CapacitesCommerce;
  actions: ActionsCommerce;
  onChangementFiltres: (filtres: FiltresPaiements) => void;
  onRecharger: () => void;
}

function Contenu({
  etat,
  commandes,
  paiements,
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
            reference="Paiements"
            statut={libelleStatut(paiements.length)}
            misAJour={dernierRecu(paiements)}
            mesures={mesuresDe(paiements)}
            note="Les montants affichés viennent du prestataire. Aucune saisie manuelle n’est possible depuis cet écran."
          />

          {paiements.length === 0 ? (
            <EtatVide
              titre="Aucun paiement pour l’instant"
              message="Les paiements apparaissent ici dès qu’une transaction CinetPay est initiée."
              action={
                <Bouton
                  variante="secondaire"
                  onClick={() => naviguer(cheminAdmin("/commandes"))}
                >
                  Voir les commandes
                </Bouton>
              }
            />
          ) : (
            <>
              <BarreFiltresPaiements
                filtres={filtres}
                resultats={visibles.length}
                total={paiements.length}
                onChangement={onChangementFiltres}
              />

              {visibles.length === 0 ? (
                <EtatVide
                  titre="Aucun paiement ne correspond à ces filtres"
                  message="D’autres paiements existent. Réinitialisez les filtres pour les retrouver."
                  action={
                    <Bouton
                      variante="secondaire"
                      onClick={() => onChangementFiltres(FILTRES_PAIEMENTS_VIDES)}
                    >
                      Réinitialiser les filtres
                    </Bouton>
                  }
                />
              ) : (
                <TablePaiements
                  paiements={visibles}
                  commandes={commandes}
                  capacites={capacites}
                  actions={actions}
                  colonneActions={actionsPaiementPossibles(capacites)}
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
    return "Aucun paiement";
  }
  return `${total} paiements`;
}

function dernierRecu(paiements: Paiement[]): string | null {
  return paiements.reduce<string | null>(
    (derniere, paiement) =>
      derniere === null || paiement.recuLe > derniere ? paiement.recuLe : derniere,
    null
  );
}

function mesuresDe(paiements: Paiement[]): MesureCartouche[] {
  const compter = (statut: Paiement["statut"]) =>
    paiements.filter((paiement) => paiement.statut === statut).length;
  const encaisse = paiements.reduce(
    (total, paiement) =>
      paiement.statut === "SUCCES" ? total + paiement.montantFcfa : total,
    0
  );

  return [
    { libelle: "En attente", valeur: String(compter("EN_ATTENTE")) },
    { libelle: "Succès", valeur: String(compter("SUCCES")) },
    { libelle: "Échecs", valeur: String(compter("ECHEC")) },
    { libelle: "Encaissé", valeur: formatFcfa(encaisse) },
  ];
}
