import { useLocation, useNavigate, useParams } from "react-router-dom";

import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import {
  EtatErreur,
  EtatInterdit,
  EtatVide,
  SqueletteFormulaire,
} from "@/components/etat";
import { Bouton } from "@/components/ui";
import { BadgeStatutCommande } from "@/features/commerce/badge-statut-commande";
import { useCommerceEcran } from "@/features/commerce/use-commerce-ecran";
import { FicheCommande } from "@/features/commerce/fiche-commande";
import { formatDate } from "@/lib/formatage";
import { cheminAdmin } from "@/navigation/chemins";

/**
 * Détail d’une commande (cahier §26).
 *
 * Route dédiée pour que le détail ait une adresse partageable : un opérateur
 * peut envoyer le lien d’une commande à un collègue sans décrire où cliquer.
 * L’écran réutilise le hook Commerce, donc une transition met à jour la fiche
 * et les listes sans recharger la page.
 */
export function EcranCommandeDetail() {
  const depot = useDepot();
  const session = useSessionCourante();
  const naviguer = useNavigate();
  const location = useLocation();
  const { commandeId = "" } = useParams();

  const { etat, commandes, paiements, capacites, annonce, recharger, actions } =
    useCommerceEcran(depot, session.utilisateur.role, "commandes");

  const commande =
    etat.statut === "succes"
      ? (commandes.find((candidat) => candidat.id === commandeId) ?? null)
      : null;

  function revenir(): void {
    naviguer({ pathname: cheminAdmin("/commandes"), search: location.search });
  }

  return (
    <>
      <header className="mb-7">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
            {commande === null ? "Commande" : `Commande ${commande.reference}`}
          </h1>
          {commande !== null ? (
            <BadgeStatutCommande statut={commande.statut} />
          ) : null}
        </div>
        <p className="text-encre-2 mt-1 min-h-5 text-sm text-pretty">
          {commande === null
            ? "Lecture de la commande."
            : `Dernière modification le ${formatDate(commande.misAJourLe)}. Les montants sont recalculés depuis les paiements.`}
        </p>
      </header>

      <p
        role="status"
        aria-live="polite"
        className="text-encre-2 mb-4 min-h-5 text-sm text-pretty empty:mb-0"
      >
        {annonce ??
          (etat.statut === "chargement" ? "Chargement de la commande" : "")}
      </p>

      {etat.statut === "chargement" ? <SqueletteFormulaire /> : null}

      {etat.statut === "erreur" ? (
        <EtatErreur erreur={etat.erreur} relance={recharger} />
      ) : null}

      {etat.statut === "interdit" ? (
        <EtatInterdit retour={() => naviguer(cheminAdmin("/"))} />
      ) : null}

      {etat.statut === "succes" && commande === null ? (
        <EtatVide
          titre="Aucune commande à cette adresse"
          message="Cette adresse ne correspond à aucune commande. Elle a peut-être été supprimée, ou le lien est incomplet."
          action={
            <Bouton variante="secondaire" onClick={revenir}>
              Retour aux commandes
            </Bouton>
          }
        />
      ) : null}

      {etat.statut === "succes" && commande !== null ? (
        <FicheCommande
          commande={commande}
          paiements={paiements}
          capacites={capacites}
          actions={actions}
          onRetour={revenir}
        />
      ) : null}
    </>
  );
}
