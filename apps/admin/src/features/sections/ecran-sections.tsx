import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import { EtatErreur, EtatInterdit, EtatVide } from "@/components/etat";

import { auMoinsUneAction, capacitesSections } from "./capacites";
import { capacitesCategories } from "@/features/categories/capacites";
import { TableSections } from "./table-sections";
import { useSectionsEcran } from "./use-sections-ecran";

import type { RoleKey } from "@contracts/roles";
import type { CapacitesSections } from "./capacites";
import type { ActionsSections } from "./use-sections-ecran";
import type { EtatRessource } from "@/hooks/use-ressource";
import type { SectionMetier } from "@/schemas/section";

/**
 * Écran « Sections » — la file de travail éditoriale du site public.
 *
 * Les quatre états non-happy passent avant le happy path : le chargement
 * occupe la place exacte de la table pour que rien ne saute, l'écran vide
 * explique ce qui manque, l'erreur propose une relance, et le refus de
 * permission ne se confond jamais avec une panne — on ne réessaie pas un
 * droit qu'on n'a pas.
 *
 * Une seule région « live » porte tous les messages : celle du chargement, des
 * confirmations d'action et des refus. Deux régions concurrentes se
 * couperaient la parole au lecteur d'écran.
 */
export function EcranSections() {
  const depot = useDepot();
  const session = useSessionCourante();
  const capacites = capacitesSections(session.utilisateur.role);
  const { etat, sections, annonce, recharger, actions } = useSectionsEcran(
    depot,
    session.utilisateur.role
  );

  return (
    <>
      <h1 className="text-encre mb-6 text-xl leading-tight font-semibold tracking-tight">
        Sections
      </h1>

      <Annonce texte={annonce ?? (etat.statut === "chargement" ? "Chargement des sections" : "")} />

      <Contenu
        etat={etat}
        sections={sections}
        capacites={capacites}
        actions={actions}
        role={session.utilisateur.role}
        onRecharger={recharger}
      />
    </>
  );
}

/**
 * Région d'annonce unique, toujours montée.
 *
 * Elle existe avant que le message n'arrive : une région live ajoutée au
 * moment du message n'est pas annoncée par les lecteurs d'écran. Elle réserve
 * sa hauteur pour ne pas déplacer la table quand le texte apparaît.
 */
function Annonce({ texte }: { texte: string }) {
  return (
    <p
      role="status"
      aria-live="polite"
      className="text-encre-2 mb-4 min-h-5 text-sm text-pretty empty:mb-0"
    >
      {texte}
    </p>
  );
}

interface ProprietesContenu {
  etat: EtatRessource<SectionMetier[]>;
  sections: SectionMetier[];
  capacites: CapacitesSections;
  actions: ActionsSections;
  role: RoleKey;
  onRecharger: () => void;
}

function Contenu({
  etat,
  sections,
  capacites,
  actions,
  role,
  onRecharger,
}: ProprietesContenu) {
  switch (etat.statut) {
    case "chargement":
      return <SqueletteTable />;
    case "erreur":
      return <EtatErreur erreur={etat.erreur} relance={onRecharger} />;
    case "interdit":
      return <EtatInterdit />;
    case "succes":
      return sections.length === 0 ? (
        <EtatVide
          titre="Aucune section pour l'instant"
          message="Les sections structurent le site public : chacune regroupe les contenus d'une même activité. La création depuis le back-office n'est pas encore ouverte."
        />
      ) : (
        <TableSections
          sections={sections}
          capacites={capacites}
          actions={actions}
          colonneActions={auMoinsUneAction(capacites)}
          peutVoirCategories={capacitesCategories(role).lire}
        />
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
    <div aria-hidden="true" className="flex flex-col gap-2">
      {Array.from({ length: 3 }, (_, rang) => (
        <div key={rang} className="bg-surface-2 h-12 animate-pulse rounded-lg" />
      ))}
    </div>
  );
}
