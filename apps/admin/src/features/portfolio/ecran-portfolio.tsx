import { useMemo } from "react";

import { useNavigate, useSearchParams } from "react-router-dom";

import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import { Annonce, EtatErreur, EtatInterdit, EtatVide, SqueletteListe } from "@/components/etat";
import { Bouton, Cartouche } from "@/components/ui";
import { filtrerProjets } from "@/domaine/portfolio";
import { categoriesDe } from "@/features/references-editoriales";
import { cheminAdmin } from "@/navigation/chemins";
import { FILTRES_PROJETS_VIDES } from "@/schemas/portfolio";

import { actionsLignePossibles } from "./capacites";
import { BarreFiltresProjets } from "./barre-filtres";
import { ecrireFiltresProjets, lireFiltresProjets } from "./filtres-url";
import { TableProjets } from "./table-projets";
import { useProjetsEcran } from "./use-projets-ecran";

import type { ActionsProjets, DonneesProjets } from "./use-projets-ecran";
import type { CapacitesPortfolio } from "./capacites";
import type { MesureCartouche } from "@/components/ui";
import type { EtatRessource } from "@/hooks/use-ressource";
import type { Categorie } from "@/schemas/categorie";
import type { FiltresProjets, ProjetPortfolio } from "@/schemas/portfolio";

/**
 * Écran « Portfolio » — les réalisations du site public (cahier §10.1 et §23).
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
export function EcranPortfolio() {
  const depot = useDepot();
  const session = useSessionCourante();
  const role = session.utilisateur.role;
  const [parametres, setParametres] = useSearchParams();

  const { etat, projets, capacites, annonce, recharger, actions } = useProjetsEcran(depot, role);

  const requete = parametres.toString();
  const filtres = useMemo(() => lireFiltresProjets(requete), [requete]);
  const visibles = useMemo(() => filtrerProjets(projets, filtres), [projets, filtres]);

  const references = etat.statut === "succes" ? etat.donnees.references : null;
  const categories =
    references !== null && filtres.section !== null
      ? categoriesDe(references, filtres.section)
      : [];

  function changerFiltres(nouveaux: FiltresProjets): void {
    // `replace` : filtrer n'est pas une navigation, et l'historique ne doit pas
    // se remplir d'une entrée par frappe.
    setParametres(ecrireFiltresProjets(nouveaux), { replace: true });
  }

  return (
    <>
      <header className="mb-7">
        <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
          Portfolio
        </h1>
        <p className="text-encre-2 mt-1 text-sm text-pretty">
          Les réalisations qui racontent le travail de l'entreprise : couverture, récit, galerie
          et contenus associés.
        </p>
      </header>

      <Annonce
        texte={annonce ?? (etat.statut === "chargement" ? "Chargement du portfolio" : "")}
      />

      <Contenu
        etat={etat}
        projets={projets}
        visibles={visibles}
        filtres={filtres}
        categories={categories}
        capacites={capacites}
        actions={actions}
        onChangementFiltres={changerFiltres}
        onRecharger={recharger}
      />
    </>
  );
}

interface ProprietesContenu {
  etat: EtatRessource<DonneesProjets>;
  projets: ProjetPortfolio[];
  visibles: ProjetPortfolio[];
  filtres: FiltresProjets;
  categories: readonly Categorie[];
  capacites: CapacitesPortfolio;
  actions: ActionsProjets;
  onChangementFiltres: (filtres: FiltresProjets) => void;
  onRecharger: () => void;
}

function Contenu({
  etat,
  projets,
  visibles,
  filtres,
  categories,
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
            reference="Portfolio"
            statut={libelleStatut(projets.length)}
            misAJour={dernierEcrit(projets)}
            mesures={mesuresDe(projets)}
            note="Le site public n'est pas branché : publier enregistre un statut, pas encore une page en ligne."
          />

          {projets.length === 0 ? (
            <EtatVide
              titre="Aucun projet pour l'instant"
              message="Le portfolio est vide. Créez un premier projet pour raconter une réalisation de l'entreprise."
              action={
                capacites.creer ? (
                  <Bouton
                    variante="primaire"
                    onClick={() => naviguer(cheminAdmin("/contenu/portfolio/nouveau"))}
                  >
                    Créer un projet
                  </Bouton>
                ) : undefined
              }
            />
          ) : (
            <>
              <BarreFiltresProjets
                filtres={filtres}
                sections={etat.donnees.references.sections}
                categories={categories}
                resultats={visibles.length}
                total={projets.length}
                onChangement={onChangementFiltres}
              />

              {visibles.length === 0 ? (
                <EtatVide
                  titre="Aucun projet ne correspond à ces filtres"
                  message="D'autres projets existent. Réinitialisez les filtres pour les retrouver."
                  action={
                    <Bouton
                      variante="secondaire"
                      onClick={() => onChangementFiltres(FILTRES_PROJETS_VIDES)}
                    >
                      Réinitialiser les filtres
                    </Bouton>
                  }
                />
              ) : (
                <TableProjets
                  projets={visibles}
                  references={etat.donnees.references}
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
    return "Aucun projet";
  }
  return `${total} projet${total > 1 ? "s" : ""}`;
}

/** Dernière écriture du portfolio, ou absence assumée. */
function dernierEcrit(projets: ProjetPortfolio[]): string | null {
  return projets.reduce<string | null>(
    (derniere, projet) =>
      derniere === null || projet.misAJourLe > derniere ? projet.misAJourLe : derniere,
    null
  );
}

/** Mesures du cartouche : ce que le portfolio contient vraiment. */
function mesuresDe(projets: ProjetPortfolio[]): MesureCartouche[] {
  const compter = (statut: ProjetPortfolio["statut"]) =>
    projets.filter((projet) => projet.statut === statut).length;
  const images = projets.reduce((total, projet) => total + projet.galerie.length, 0);

  return [
    { libelle: "Brouillons", valeur: String(compter("BROUILLON")) },
    { libelle: "Publiés", valeur: String(compter("PUBLIE")) },
    { libelle: "Archivés", valeur: String(compter("ARCHIVE")) },
    { libelle: "Images", valeur: String(images) },
  ];
}
