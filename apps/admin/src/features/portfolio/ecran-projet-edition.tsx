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

import { capacitesPortfolio } from "./capacites";
import { chargerDonneesFormulaireProjet } from "./donnees-formulaire";
import { FicheProjetArchivee } from "./fiche-projet-archivee";
import { FormulaireProjet } from "./formulaire-projet";
import { valeursDepuisProjet, versSaisieProjet } from "./valeurs-formulaire-projet";

import type { DonneesFormulaireProjet } from "./donnees-formulaire";
import type { ValeursFormulaireProjet } from "./valeurs-formulaire-projet";
import type { ProjetPortfolio } from "@/schemas/portfolio";

interface DonneesEdition extends DonneesFormulaireProjet {
  projet: ProjetPortfolio | null;
}

/**
 * Édition d'un projet du portfolio.
 *
 * Le chargement est gardé par `portfolio.read` : un projet archivé reste
 * consultable en lecture seule, même pour un rôle qui ne peut pas modifier.
 * L'édition proprement dite exige `portfolio.update` ; un lecteur qui ouvre
 * l'adresse d'un projet vivant voit la page de permissions, pas un formulaire
 * désactivé qui laisserait croire à une panne.
 *
 * Le retour conserve la requête d'origine : revenir d'une édition doit
 * retrouver la file qu'on venait de quitter, avec ses filtres et sa recherche.
 * Le contrat n'expose pas de lecture unitaire : la liste fait foi et porte déjà
 * le tri. Une lecture unitaire viendra avec le service, sans changer cet écran.
 */
export function EcranProjetEdition() {
  const depot = useDepot();
  const session = useSessionCourante();
  const naviguer = useNavigate();
  const location = useLocation();
  const { projetId = "" } = useParams();
  const [tentative, setTentative] = useState(0);

  const capacites = capacitesPortfolio(session.utilisateur.role);

  const etat = useRessource<DonneesEdition>(
    () =>
      capacites.lire
        ? Promise.all([
            chargerDonneesFormulaireProjet(depot, capacites),
            depot.listProjetsPortfolio(),
          ]).then(([donnees, projets]) => ({
            ...donnees,
            projet: projets.find((projet) => projet.id === projetId) ?? null,
          }))
        : Promise.reject(
            new ErreurRepository("FORBIDDEN", "Ce rôle n'a pas le droit de lire le portfolio.")
          ),
    [depot, capacites.lire, capacites.lireMedias, capacites.lireContenus, projetId, tentative]
  );

  const projet = etat.statut === "succes" ? etat.donnees.projet : null;

  /**
   * En-tête de l'écran.
   *
   * Un projet archivé porte son titre, pas un libellé générique : la fiche
   * doit s'identifier avant de dire son statut. Un projet introuvable ne
   * s'annonce pas « Modifier » — l'état vide dirait le contraire.
   */
  let titreEcran = capacites.modifier ? "Modifier le projet" : "Consulter le projet";
  let descriptionEcran = etat.statut === "chargement" ? "Lecture de la fiche." : "";

  if (etat.statut === "succes") {
    if (projet === null) {
      titreEcran = "Projet introuvable";
    } else if (projet.statut === "ARCHIVE") {
      titreEcran = projet.titre;
      descriptionEcran = `Projet archivé le ${formatDate(projet.supprimeLe)} — lecture seule.`;
    } else {
      descriptionEcran = `« ${projet.titre} » — dernière modification le ${formatDate(projet.misAJourLe)}.`;
    }
  }

  /** Retour à la liste avec la requête d'origine, filtres compris. */
  function revenir(): void {
    naviguer({ pathname: cheminAdmin("/contenu/portfolio"), search: location.search });
  }

  async function enregistrer(valeurs: ValeursFormulaireProjet): Promise<void> {
    if (projet === null || !capacites.modifier) {
      return;
    }

    await depot.updateProjetPortfolio(projet.id, versSaisieProjet(valeurs));
    revenir();
  }

  return (
    <>
      <header className="mb-7">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
            {titreEcran}
          </h1>
          {projet !== null ? <BadgeStatut statut={projet.statut} /> : null}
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

      {etat.statut === "succes" && projet === null ? (
        <EtatVide
          titre="Aucun projet à cette adresse"
          message="Cette adresse ne correspond à aucun projet. Il a peut-être été supprimé, ou le lien est incomplet."
          action={
            <Bouton variante="secondaire" onClick={revenir}>
              Retour aux projets
            </Bouton>
          }
        />
      ) : null}

      {etat.statut === "succes" && projet?.statut === "ARCHIVE" ? (
        <FicheProjetArchivee
          projet={projet}
          references={etat.donnees.references}
          medias={etat.donnees.medias}
          contenus={etat.donnees.contenus}
          onRetour={revenir}
        />
      ) : null}

      {etat.statut === "succes" &&
      projet !== null &&
      projet.statut !== "ARCHIVE" &&
      !capacites.modifier ? (
        <EtatInterdit retour={() => naviguer(cheminAdmin("/"))} />
      ) : null}

      {etat.statut === "succes" &&
      projet !== null &&
      projet.statut !== "ARCHIVE" &&
      capacites.modifier ? (
        <FormulaireProjet
          key={projet.id}
          mode="edition"
          valeursInitiales={valeursDepuisProjet(projet)}
          references={etat.donnees.references}
          medias={etat.donnees.medias}
          contenus={etat.donnees.contenus}
          capacites={capacites}
          statutActuel={projet.statut}
          onEnregistrer={enregistrer}
          onAnnuler={revenir}
        />
      ) : null}
    </>
  );
}
