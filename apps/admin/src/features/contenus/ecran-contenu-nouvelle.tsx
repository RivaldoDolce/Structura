import { useState } from "react";

import { useNavigate } from "react-router-dom";
import { peut } from "@contracts/permissions";

import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import { EtatErreur, EtatInterdit } from "@/components/etat";
import { useRessource } from "@/hooks/use-ressource";
import { cheminAdmin } from "@/navigation/chemins";
import { ErreurRepository } from "@/repositories/erreur-repository";

import { capacitesContenus } from "./capacites";
import { chargerDonneesFormulaire } from "./donnees-formulaire";
import { FormulaireContenu } from "./formulaire-contenu";
import { SqueletteFormulaire } from "@/components/etat";
import { valeursVierges, versSaisieCreation } from "./valeurs-formulaire-contenu";

import type { ValeursFormulaireContenu } from "./valeurs-formulaire-contenu";

/**
 * Création d'un contenu.
 *
 * Le formulaire n'est monté qu'une fois le référentiel lu : un sélecteur de
 * section vide obligerait à recharger la page pour créer, ou pire, à saisir un
 * identifiant. Un contenu naît toujours en brouillon (N3) ; la publication se
 * fait depuis la liste, sur une version enregistrée (N9).
 *
 * La création revient à la liste **complète** (N12) : un brouillon ne doit pas
 * se cacher derrière un filtre laissé par une visite précédente, ce qui ferait
 * croire à un échec.
 */
export function EcranContenuNouvelle() {
  const depot = useDepot();
  const session = useSessionCourante();
  const naviguer = useNavigate();
  const [tentative, setTentative] = useState(0);

  const role = session.utilisateur.role;
  const capacites = capacitesContenus(role);
  const peutLireMedias = peut(role, "media.read");

  const etat = useRessource(
    () =>
      capacites.creer
        ? chargerDonneesFormulaire(depot, peutLireMedias)
        : Promise.reject(
            new ErreurRepository("FORBIDDEN", "Ce rôle ne peut pas créer de contenu.")
          ),
    [depot, capacites.creer, peutLireMedias, tentative]
  );

  async function enregistrer(valeurs: ValeursFormulaireContenu): Promise<void> {
    const type = valeurs.type;
    if (type === "") {
      // Le formulaire l'exige déjà ; cette garde protège la construction de la
      // saisie, qui n'a de sens qu'avec un type.
      throw new ErreurRepository("VALIDATION_ERROR", "Choisissez le type du contenu.");
    }

    await depot.createContenu(versSaisieCreation({ ...valeurs, type }));
    naviguer(cheminAdmin("/contenus"));
  }

  return (
    <>
      <header className="mb-7">
        <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
          Nouveau contenu
        </h1>
        <p className="text-encre-2 mt-1 text-sm text-pretty">
          Le contenu naît en brouillon : il ne sera visible qu'après publication depuis la liste.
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
        <FormulaireContenu
          mode="creation"
          valeursInitiales={valeursVierges()}
          references={etat.donnees.references}
          medias={etat.donnees.medias}
          peutChoisirCouverture={peutLireMedias}
          onEnregistrer={enregistrer}
          onAnnuler={() => naviguer(cheminAdmin("/contenus"))}
        />
      ) : null}
    </>
  );
}
