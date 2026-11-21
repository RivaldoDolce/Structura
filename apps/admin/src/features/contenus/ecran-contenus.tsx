import { useMemo } from "react";

import { useNavigate, useSearchParams } from "react-router-dom";

import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import { Annonce, EtatErreur, EtatInterdit, EtatVide } from "@/components/etat";
import { Bouton, Cartouche } from "@/components/ui";
import { filtrerContenus } from "@/domaine/contenu";
import { cheminAdmin } from "@/navigation/chemins";
import { FILTRES_CONTENUS_VIDES } from "@/schemas/contenu";

import { auMoinsUneAction, capacitesContenus } from "./capacites";
import { BarreFiltres } from "./barre-filtres";
import { ecrireFiltresContenus, lireFiltresContenus } from "./filtres-url";
import { categoriesDe } from "@/features/references-editoriales";
import { TableContenus } from "./table-contenus";
import { useContenusEcran } from "./use-contenus-ecran";

import type { CapacitesContenus } from "./capacites";
import type { ActionsContenus, DonneesContenus } from "./use-contenus-ecran";
import type { MesureCartouche } from "@/components/ui";
import type { EtatRessource } from "@/hooks/use-ressource";
import type { Categorie } from "@/schemas/categorie";
import type { Contenu, FiltresContenus } from "@/schemas/contenu";

/**
 * Écran « Contenus » — le moteur éditorial du site public (cahier §8).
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
export function EcranContenus() {
  const depot = useDepot();
  const session = useSessionCourante();
  const role = session.utilisateur.role;
  const capacites = capacitesContenus(role);
  const [parametres, setParametres] = useSearchParams();

  const { etat, contenus, annonce, recharger, actions } = useContenusEcran(depot, role);

  const filtres = lireFiltresContenus(parametres.toString());
  const visibles = useMemo(() => filtrerContenus(contenus, filtres), [contenus, filtres]);

  const references = etat.statut === "succes" ? etat.donnees.references : null;
  const categories =
    references !== null && filtres.section !== null
      ? categoriesDe(references, filtres.section)
      : [];

  function changerFiltres(nouveaux: FiltresContenus): void {
    // `replace` : filtrer n'est pas une navigation, et l'historique ne doit pas
    // se remplir d'une entrée par frappe.
    setParametres(ecrireFiltresContenus(nouveaux), { replace: true });
  }

  return (
    <>
      <header className="mb-7">
        <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
          Contenus
        </h1>
        <p className="text-encre-2 mt-1 text-sm text-pretty">
          Le moteur éditorial du site public : chaque page est un contenu rattaché à une section.
        </p>
      </header>

      <Annonce
        texte={annonce ?? (etat.statut === "chargement" ? "Chargement des contenus" : "")}
      />

      <Contenu
        etat={etat}
        contenus={contenus}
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
  etat: EtatRessource<DonneesContenus>;
  contenus: Contenu[];
  visibles: Contenu[];
  filtres: FiltresContenus;
  categories: readonly Categorie[];
  capacites: CapacitesContenus;
  actions: ActionsContenus;
  onChangementFiltres: (filtres: FiltresContenus) => void;
  onRecharger: () => void;
}

function Contenu({
  etat,
  contenus,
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
      return <SqueletteTable />;

    case "erreur":
      return <EtatErreur erreur={etat.erreur} relance={onRecharger} />;

    case "interdit":
      return <EtatInterdit retour={() => naviguer(cheminAdmin("/"))} />;

    case "succes":
      return (
        <div className="flex flex-col gap-4">
          <Cartouche
            reference="Contenus"
            statut={libelleStatut(contenus.length)}
            misAJour={dernierEcrit(contenus)}
            mesures={mesuresDe(contenus)}
            note="Le site public n'est pas branché : publier enregistre un statut, pas encore une page en ligne."
          />

          {contenus.length === 0 ? (
            <EtatVide
              titre="Aucun contenu pour l'instant"
              message="Le moteur éditorial est vide. Créez un premier contenu pour alimenter le site public."
              action={
                capacites.creer ? (
                  <Bouton
                    variante="primaire"
                    onClick={() => naviguer(cheminAdmin("/contenus/nouvelle"))}
                  >
                    Créer un contenu
                  </Bouton>
                ) : undefined
              }
            />
          ) : (
            <>
              <BarreFiltres
                filtres={filtres}
                sections={etat.donnees.references.sections}
                categories={categories}
                resultats={visibles.length}
                total={contenus.length}
                onChangement={onChangementFiltres}
              />

              {visibles.length === 0 ? (
                <EtatVide
                  titre="Aucun contenu ne correspond à ces filtres"
                  message="D'autres contenus existent. Réinitialisez les filtres pour les retrouver."
                  action={
                    <Bouton
                      variante="secondaire"
                      onClick={() => onChangementFiltres(FILTRES_CONTENUS_VIDES)}
                    >
                      Réinitialiser les filtres
                    </Bouton>
                  }
                />
              ) : (
                <TableContenus
                  contenus={visibles}
                  references={etat.donnees.references}
                  capacites={capacites}
                  actions={actions}
                  colonneActions={auMoinsUneAction(capacites)}
                />
              )}
            </>
          )}
        </div>
      );
  }
}

/**
 * Squelettes calés sur les lignes réelles du tableau.
 *
 * Un anneau tournant au centre de l'écran ferait disparaître la structure ;
 * ici, l'interface garde exactement la forme qu'elle aura une fois chargée.
 */
function SqueletteTable() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-3">
      <div className="bg-surface-2 h-9 animate-pulse rounded" />
      <div className="bg-surface-2 h-16 animate-pulse rounded-lg" />
      <div className="flex flex-col gap-2">
        {Array.from({ length: 5 }, (_, rang) => (
          <div key={rang} className="bg-surface-2 h-12 animate-pulse rounded-lg" />
        ))}
      </div>
    </div>
  );
}

function libelleStatut(total: number): string {
  if (total === 0) {
    return "Aucun contenu";
  }
  return `${total} contenu${total > 1 ? "s" : ""}`;
}

/** Dernière écriture de la bibliothèque, ou absence assumée. */
function dernierEcrit(contenus: Contenu[]): string | null {
  return contenus.reduce<string | null>(
    (derniere, contenu) =>
      derniere === null || contenu.misAJourLe > derniere ? contenu.misAJourLe : derniere,
    null
  );
}

/** Mesures du cartouche : ce que la bibliothèque contient vraiment. */
function mesuresDe(contenus: Contenu[]): MesureCartouche[] {
  const compter = (statut: Contenu["statut"]) =>
    contenus.filter((contenu) => contenu.statut === statut).length;

  return [
    { libelle: "Brouillons", valeur: String(compter("BROUILLON")) },
    { libelle: "Publiés", valeur: String(compter("PUBLIE")) },
    { libelle: "Archivés", valeur: String(compter("ARCHIVE")) },
  ];
}
