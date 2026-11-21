import { useState } from "react";

import { useNavigate } from "react-router-dom";

import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import { EtatErreur, EtatInterdit, SqueletteFormulaire } from "@/components/etat";
import { useRessource } from "@/hooks/use-ressource";
import { cheminAdmin } from "@/navigation/chemins";
import { ErreurRepository } from "@/repositories/erreur-repository";

import { capacitesImmobilier } from "./capacites";
import { chargerDonneesFormulaireBien } from "./donnees-formulaire";
import { FormulaireBien } from "./formulaire-bien";
import { valeursBienVierges, versSaisieCreationBien } from "./valeurs-formulaire-bien";

import type { ValeursFormulaireBien } from "./valeurs-formulaire-bien";

export function EcranBienNouveau() {
  const depot = useDepot();
  const session = useSessionCourante();
  const naviguer = useNavigate();
  const [tentative, setTentative] = useState(0);

  const capacites = capacitesImmobilier(session.utilisateur.role);

  const etat = useRessource(
    () =>
      capacites.creer
        ? chargerDonneesFormulaireBien(depot, capacites)
        : Promise.reject(
            new ErreurRepository(
              "FORBIDDEN",
              "Ce rôle ne peut pas créer de bien immobilier."
            )
          ),
    [depot, capacites.creer, capacites.lireMedias, tentative]
  );

  async function enregistrer(valeurs: ValeursFormulaireBien): Promise<void> {
    await depot.createBienImmobilier(versSaisieCreationBien(valeurs));
    naviguer(cheminAdmin("/catalogue/immobilier"));
  }

  return (
    <>
      <header className="mb-7">
        <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
          Nouveau bien
        </h1>
        <p className="text-encre-2 mt-1 text-sm text-pretty">
          Le bien naît en brouillon : sa référence est proposée depuis le titre,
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
        <FormulaireBien
          mode="creation"
          valeursInitiales={valeursBienVierges()}
          medias={etat.donnees.medias}
          capacites={capacites}
          statutActuel={null}
          onEnregistrer={enregistrer}
          onAnnuler={() => naviguer(cheminAdmin("/catalogue/immobilier"))}
        />
      ) : null}
    </>
  );
}
