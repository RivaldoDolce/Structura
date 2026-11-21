import { useState } from "react";

import { useLocation, useNavigate, useParams } from "react-router-dom";
import { peut } from "@contracts/permissions";

import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import { EtatErreur, EtatInterdit, EtatVide } from "@/components/etat";
import { BadgeStatut, Bouton } from "@/components/ui";
import { formatDate } from "@/lib/formatage";
import { useRessource } from "@/hooks/use-ressource";
import { cheminAdmin } from "@/navigation/chemins";
import { ErreurRepository } from "@/repositories/erreur-repository";

import { capacitesContenus } from "./capacites";
import { chargerDonneesFormulaire } from "./donnees-formulaire";
import { FormulaireContenu } from "./formulaire-contenu";
import { SqueletteFormulaire } from "@/components/etat";
import { valeursDepuisContenu, versSaisieModification } from "./valeurs-formulaire-contenu";

import type { DonneesFormulaireContenu } from "./donnees-formulaire";
import type { ValeursFormulaireContenu } from "./valeurs-formulaire-contenu";
import type { Contenu } from "@/schemas/contenu";

interface DonneesEdition extends DonneesFormulaireContenu {
  contenu: Contenu | null;
}

/**
 * Édition d'un contenu.
 *
 * Le type est figé (N4) : le formulaire l'affiche désactivé, et la saisie
 * envoyée ne le porte pas. Le retour conserve la requête d'origine (N12) :
 * revenir d'une édition doit retrouver la file qu'on venait de quitter, avec
 * ses filtres et sa recherche.
 *
 * Le contrat n'expose pas encore de lecture unitaire : la liste fait foi et
 * porte déjà le tri. Une lecture unitaire viendra avec le service, sans
 * changer cet écran — seul le chargeur bougera.
 */
export function EcranContenuEdition() {
  const depot = useDepot();
  const session = useSessionCourante();
  const naviguer = useNavigate();
  const location = useLocation();
  const { contenuId = "" } = useParams();
  const [tentative, setTentative] = useState(0);

  const role = session.utilisateur.role;
  const capacites = capacitesContenus(role);
  const peutLireMedias = peut(role, "media.read");

  const etat = useRessource<DonneesEdition>(
    () =>
      capacites.modifier
        ? Promise.all([chargerDonneesFormulaire(depot, peutLireMedias), depot.listContenus()]).then(
            ([donnees, contenus]) => ({
              ...donnees,
              contenu: contenus.find((contenu) => contenu.id === contenuId) ?? null,
            })
          )
        : Promise.reject(
            new ErreurRepository("FORBIDDEN", "Ce rôle ne peut pas modifier de contenu.")
          ),
    [depot, capacites.modifier, peutLireMedias, contenuId, tentative]
  );

  const contenu = etat.statut === "succes" ? etat.donnees.contenu : null;

  /** Retour à la liste avec la requête d'origine, filtres compris. */
  function revenir(): void {
    naviguer({ pathname: cheminAdmin("/contenus"), search: location.search });
  }

  async function enregistrer(valeurs: ValeursFormulaireContenu): Promise<void> {
    if (contenu === null) {
      return;
    }

    await depot.updateContenu(contenu.id, versSaisieModification(valeurs));
    revenir();
  }

  return (
    <>
      <header className="mb-7">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
            Modifier le contenu
          </h1>
          {contenu !== null ? <BadgeStatut statut={contenu.statut} /> : null}
        </div>
        <p className="text-encre-2 mt-1 min-h-5 text-sm text-pretty">
          {contenu === null
            ? ""
            : `« ${contenu.titre} » — dernière modification le ${formatDate(contenu.misAJourLe)}.`}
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

      {etat.statut === "succes" && etat.donnees.contenu === null ? (
        <EtatVide
          titre="Contenu introuvable"
          message="Cette adresse ne correspond à aucun contenu. Il a peut-être été supprimé, ou le lien est incomplet."
          action={
            <Bouton variante="secondaire" onClick={revenir}>
              Retour aux contenus
            </Bouton>
          }
        />
      ) : null}

      {etat.statut === "succes" && etat.donnees.contenu?.statut === "ARCHIVE" ? (
        <EtatVide
          titre="Contenu archivé"
          message="Un contenu archivé ne se modifie plus. Il reste consultable depuis la liste en filtrant sur les archivés."
          action={
            <Bouton variante="secondaire" onClick={revenir}>
              Retour aux contenus
            </Bouton>
          }
        />
      ) : null}

      {etat.statut === "succes" &&
      etat.donnees.contenu !== null &&
      etat.donnees.contenu.statut !== "ARCHIVE" ? (
        <FormulaireContenu
          key={etat.donnees.contenu.id}
          mode="edition"
          valeursInitiales={valeursDepuisContenu(etat.donnees.contenu)}
          references={etat.donnees.references}
          medias={etat.donnees.medias}
          peutChoisirCouverture={peutLireMedias}
          onEnregistrer={enregistrer}
          onAnnuler={revenir}
        />
      ) : null}
    </>
  );
}
