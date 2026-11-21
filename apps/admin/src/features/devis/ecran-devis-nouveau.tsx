import { useState } from "react";

import { useNavigate } from "react-router-dom";

import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import { EtatErreur, EtatInterdit, SqueletteFormulaire } from "@/components/etat";
import { useRessource } from "@/hooks/use-ressource";
import { cheminAdmin } from "@/navigation/chemins";
import { ErreurRepository } from "@/repositories/erreur-repository";

import { capacitesDevis } from "./capacites";
import { chargerDonneesFormulaireDevis } from "./donnees-formulaire";
import { FormulaireDevis } from "./formulaire-devis";
import { valeursDevisVierges, versSaisieCreationDevis } from "./valeurs-formulaire-devis";

import type { ValeursFormulaireDevis } from "./valeurs-formulaire-devis";

/**
 * Création d'un devis.
 *
 * Le formulaire n'est monté qu'une fois les leads et la médiathèque lus : un
 * sélecteur vide obligerait à recharger la page. Le devis naît toujours
 * `RECU` ; sa qualification se fait depuis la liste, sur une fiche enregistrée.
 */
export function EcranDevisNouveau() {
  const depot = useDepot();
  const session = useSessionCourante();
  const naviguer = useNavigate();
  const [tentative, setTentative] = useState(0);

  const capacites = capacitesDevis(session.utilisateur.role);

  const etat = useRessource(
    () =>
      capacites.creer
        ? chargerDonneesFormulaireDevis(depot, capacites)
        : Promise.reject(
            new ErreurRepository("FORBIDDEN", "Ce rôle ne peut pas créer de devis.")
          ),
    [depot, capacites.creer, capacites.lireMedias, capacites.lireLeads, tentative]
  );

  async function enregistrer(valeurs: ValeursFormulaireDevis): Promise<void> {
    await depot.createDevis(versSaisieCreationDevis(valeurs));
    naviguer(cheminAdmin("/devis"));
  }

  return (
    <>
      <header className="mb-7">
        <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
          Nouveau devis
        </h1>
        <p className="text-encre-2 mt-1 text-sm text-pretty">
          Le devis naît en statut reçu. Sa référence est proposée depuis le nom
          du client, et le PDF reste facultatif tant que le document définitif
          n'est pas prêt.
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
        <FormulaireDevis
          mode="creation"
          valeursInitiales={valeursDevisVierges()}
          leads={etat.donnees.leads}
          medias={etat.donnees.medias}
          capacites={capacites}
          statutActuel={null}
          onEnregistrer={enregistrer}
          onAnnuler={() => naviguer(cheminAdmin("/devis"))}
        />
      ) : null}
    </>
  );
}
