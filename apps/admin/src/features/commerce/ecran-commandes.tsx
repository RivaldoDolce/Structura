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
import { filtrerCommandes } from "@/domaine/commerce";
import { formatFcfa } from "@/lib/formatage";
import { cheminAdmin } from "@/navigation/chemins";
import { FILTRES_COMMANDES_VIDES } from "@/schemas/commerce";

import { BarreFiltresCommandes } from "./barre-filtres-commandes";
import { actionsCommandePossibles } from "./capacites";
import { ecrireFiltresCommandes, lireFiltresCommandes } from "./filtres-url";
import { TableCommandes } from "./table-commandes";
import { useCommerceEcran } from "./use-commerce-ecran";

import type { CapacitesCommerce } from "./capacites";
import type { ActionsCommerce, DonneesCommerce } from "./use-commerce-ecran";
import type { MesureCartouche } from "@/components/ui";
import type { EtatRessource } from "@/hooks/use-ressource";
import type { Commande, FiltresCommandes } from "@/schemas/commerce";

/**
 * Liste des commandes (cahier §26).
 *
 * Aucune création : une commande naît du tunnel public, pas d’un formulaire
 * administratif. La page suit les statuts, filtre la file et ouvre le détail
 * qui porte les paiements et l’audit.
 */
export function EcranCommandes() {
  const depot = useDepot();
  const session = useSessionCourante();
  const role = session.utilisateur.role;
  const [parametres, setParametres] = useSearchParams();

  const { etat, commandes, paiements, capacites, annonce, recharger, actions } =
    useCommerceEcran(depot, role, "commandes");

  const requete = parametres.toString();
  const filtres = useMemo(() => lireFiltresCommandes(requete), [requete]);
  const visibles = useMemo(
    () => filtrerCommandes(commandes, filtres),
    [commandes, filtres]
  );

  function changerFiltres(nouveaux: FiltresCommandes): void {
    setParametres(ecrireFiltresCommandes(nouveaux), { replace: true });
  }

  return (
    <>
      <header className="mb-7">
        <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
          Commandes
        </h1>
        <p className="text-encre-2 mt-1 text-sm text-pretty">
          Commandes issues du site et de l’application. La vérité financière
          reste serveur : le back-office déclenche des transitions limitées,
          motivées et tracées, sans jamais saisir un montant encaissé.
        </p>
      </header>

      <Annonce
        texte={
          annonce ??
          (etat.statut === "chargement" ? "Chargement des commandes" : "")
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
  commandes: Commande[];
  paiements: DonneesCommerce["paiements"];
  visibles: Commande[];
  filtres: FiltresCommandes;
  capacites: CapacitesCommerce;
  actions: ActionsCommerce;
  onChangementFiltres: (filtres: FiltresCommandes) => void;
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
  const paiementsTrouves = paiements.length;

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
            reference="Commandes"
            statut={libelleStatut(commandes.length)}
            misAJour={dernierEcrit(commandes)}
            mesures={mesuresDe(commandes)}
            note={`${paiementsTrouves} paiements suivis. Les montants encaissés sont recalculés depuis les succès CinetPay, jamais saisis dans l’admin.`}
          />

          {commandes.length === 0 ? (
            <EtatVide
              titre="Aucune commande pour l’instant"
              message="Les commandes apparaissent ici dès qu’un achat est initié depuis le site public."
              action={
                <Bouton
                  variante="secondaire"
                  onClick={() => naviguer(cheminAdmin("/paiements"))}
                >
                  Voir les paiements
                </Bouton>
              }
            />
          ) : (
            <>
              <BarreFiltresCommandes
                filtres={filtres}
                resultats={visibles.length}
                total={commandes.length}
                onChangement={onChangementFiltres}
              />

              {visibles.length === 0 ? (
                <EtatVide
                  titre="Aucune commande ne correspond à ces filtres"
                  message="D’autres commandes existent. Réinitialisez les filtres pour les retrouver."
                  action={
                    <Bouton
                      variante="secondaire"
                      onClick={() => onChangementFiltres(FILTRES_COMMANDES_VIDES)}
                    >
                      Réinitialiser les filtres
                    </Bouton>
                  }
                />
              ) : (
                <TableCommandes
                  commandes={visibles}
                  capacites={capacites}
                  actions={actions}
                  colonneActions={actionsCommandePossibles(capacites)}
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
    return "Aucune commande";
  }
  return `${total} commandes`;
}

function dernierEcrit(commandes: Commande[]): string | null {
  return commandes.reduce<string | null>(
    (derniere, commande) =>
      derniere === null || commande.misAJourLe > derniere
        ? commande.misAJourLe
        : derniere,
    null
  );
}

function mesuresDe(commandes: Commande[]): MesureCartouche[] {
  const compter = (statut: Commande["statut"]) =>
    commandes.filter((commande) => commande.statut === statut).length;
  const encaisse = commandes.reduce(
    (total, commande) => total + commande.montantPayeFcfa,
    0
  );

  return [
    { libelle: "En attente", valeur: String(compter("EN_ATTENTE")) },
    { libelle: "Payées", valeur: String(compter("PAYE")) },
    { libelle: "Livrées", valeur: String(compter("LIVRE")) },
    { libelle: "Encaissé", valeur: formatFcfa(encaisse) },
  ];
}
