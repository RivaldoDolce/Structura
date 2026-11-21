import { useState } from "react";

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
import { formatDate } from "@/lib/formatage";
import { useRessource } from "@/hooks/use-ressource";
import { cheminAdmin } from "@/navigation/chemins";
import { ErreurRepository } from "@/repositories/erreur-repository";

import { BadgeStatutDevis } from "./badge-statut-devis";
import { capacitesDevis } from "./capacites";
import { chargerDonneesFormulaireDevis } from "./donnees-formulaire";
import { FicheDevisClose } from "./fiche-devis-close";
import { FormulaireDevis } from "./formulaire-devis";
import { valeursDepuisDevis, versSaisieDevis } from "./valeurs-formulaire-devis";

import type { DonneesFormulaireDevis } from "./donnees-formulaire";
import type { ValeursFormulaireDevis } from "./valeurs-formulaire-devis";
import type { Devis } from "@/schemas/devis";

interface DonneesEdition extends DonneesFormulaireDevis {
  devis: Devis | null;
}

/**
 * Édition d'un devis.
 *
 * Un devis clos — accepté, refusé, expiré — s'ouvre en lecture seule : sa
 * décision est définitive, et un formulaire désactivé laisserait croire qu'un
 * champ va s'ouvrir. Un devis ouvert mais non modifiable par le rôle affiche
 * un refus explicite, jamais un écran vide.
 */
export function EcranDevisEdition() {
  const depot = useDepot();
  const session = useSessionCourante();
  const naviguer = useNavigate();
  const location = useLocation();
  const { devisId = "" } = useParams();
  const [tentative, setTentative] = useState(0);

  const capacites = capacitesDevis(session.utilisateur.role);

  const etat = useRessource<DonneesEdition>(
    () =>
      capacites.lire
        ? Promise.all([
            chargerDonneesFormulaireDevis(depot, capacites),
            depot.listDevis(),
          ]).then(([donnees, devis]) => ({
            ...donnees,
            devis: devis.find((fiche) => fiche.id === devisId) ?? null,
          }))
        : Promise.reject(
            new ErreurRepository(
              "FORBIDDEN",
              "Ce rôle n'a pas le droit de lire les devis."
            )
          ),
    [depot, capacites.lire, capacites.lireMedias, capacites.lireLeads, devisId, tentative]
  );

  const devis = etat.statut === "succes" ? etat.donnees.devis : null;
  const clos =
    devis !== null && ["ACCEPTE", "REFUSE", "EXPIRE"].includes(devis.statut);

  let titreEcran = capacites.modifier ? "Modifier le devis" : "Consulter le devis";
  let descriptionEcran = etat.statut === "chargement" ? "Lecture de la fiche." : "";

  if (etat.statut === "succes") {
    if (devis === null) {
      titreEcran = "Devis introuvable";
    } else {
      descriptionEcran = `« ${devis.reference} » — dernière modification le ${formatDate(devis.misAJourLe)}.`;
    }
  }

  function revenir(): void {
    naviguer({ pathname: cheminAdmin("/devis"), search: location.search });
  }

  async function enregistrer(valeurs: ValeursFormulaireDevis): Promise<void> {
    if (devis === null || !capacites.modifier) {
      return;
    }

    await depot.updateDevis(devis.id, versSaisieDevis(valeurs));
    revenir();
  }

  return (
    <>
      <header className="mb-7">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
            {titreEcran}
          </h1>
          {devis !== null ? <BadgeStatutDevis statut={devis.statut} /> : null}
        </div>
        <p className="text-encre-2 mt-1 min-h-5 text-sm text-pretty">
          {descriptionEcran}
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

      {etat.statut === "succes" && devis === null ? (
        <EtatVide
          titre="Aucun devis à cette adresse"
          message="Cette adresse ne correspond à aucun devis. Il a peut-être été supprimé, ou le lien est incomplet."
          action={
            <Bouton variante="secondaire" onClick={revenir}>
              Retour aux devis
            </Bouton>
          }
        />
      ) : null}

      {etat.statut === "succes" && devis !== null && clos ? (
        <FicheDevisClose
          devis={devis}
          medias={etat.donnees.medias}
          onRetour={revenir}
        />
      ) : null}

      {etat.statut === "succes" &&
      devis !== null &&
      !clos &&
      !capacites.modifier ? (
        <EtatInterdit retour={() => naviguer(cheminAdmin("/"))} />
      ) : null}

      {etat.statut === "succes" &&
      devis !== null &&
      !clos &&
      capacites.modifier ? (
        <FormulaireDevis
          key={devis.id}
          mode="edition"
          valeursInitiales={valeursDepuisDevis(devis)}
          leads={etat.donnees.leads}
          medias={etat.donnees.medias}
          capacites={capacites}
          statutActuel={devis.statut}
          onEnregistrer={enregistrer}
          onAnnuler={revenir}
        />
      ) : null}
    </>
  );
}
