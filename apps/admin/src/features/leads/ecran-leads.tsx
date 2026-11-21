import { useMemo } from "react";

import { useNavigate, useSearchParams } from "react-router-dom";

import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import {
  Annonce,
  EtatErreur,
  EtatInterdit,
  EtatVide,
  SqueletteListe,
} from "@/components/etat";
import { Bouton, Cartouche } from "@/components/ui";
import { filtrerLeads } from "@/domaine/leads";
import { cheminAdmin } from "@/navigation/chemins";
import { FILTRES_LEADS_VIDES } from "@/schemas/leads";

import { BarreFiltresLeads } from "./barre-filtres";
import { actionsLignePossibles } from "./capacites";
import { ecrireFiltresLeads, lireFiltresLeads } from "./filtres-url";
import { TableLeads } from "./table-leads";
import { useLeadsEcran } from "./use-leads-ecran";

import type { CapacitesLeads } from "./capacites";
import type { ActionsLeads, DonneesLeads } from "./use-leads-ecran";
import type { MesureCartouche } from "@/components/ui";
import type { EtatRessource } from "@/hooks/use-ressource";
import type { FiltresLeads, Lead } from "@/schemas/leads";

/**
 * File de travail des leads (cahier §24).
 *
 * La page ne décide de rien : elle lit les filtres de l'adresse, demande les
 * données au dépôt une seule fois via `useLeadsEcran`, puis délègue l'affichage
 * à une vue qui ne connaît que ses propriétés. Les mutations sont appliquées
 * par le hook, qui remplace la ligne renvoyée par le service sans recharger
 * toute la table.
 */
export function EcranLeads() {
  const depot = useDepot();
  const session = useSessionCourante();
  const role = session.utilisateur.role;
  const [parametres, setParametres] = useSearchParams();

  const { etat, leads, capacites, annonce, recharger, actions } =
    useLeadsEcran(depot, role);

  const requete = parametres.toString();
  const filtres = useMemo(() => lireFiltresLeads(requete), [requete]);
  const visibles = useMemo(() => filtrerLeads(leads, filtres), [leads, filtres]);

  function changerFiltres(nouveaux: FiltresLeads): void {
    setParametres(ecrireFiltresLeads(nouveaux), { replace: true });
  }

  return (
    <>
      <header className="mb-7">
        <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
          Leads
        </h1>
        <p className="text-encre-2 mt-1 text-sm text-pretty">
          Relation client : suivi des prospects, de la première prise de contact
          à la conversion. Chaque lead possède une source, un statut et un score
          calculé automatiquement.
        </p>
      </header>

      <Annonce
        texte={
          annonce ??
          (etat.statut === "chargement" ? "Chargement des leads" : "")
        }
      />

      <Contenu
        etat={etat}
        leads={leads}
        visibles={visibles}
        filtres={filtres}
        capacites={capacites}
        actions={actions}
        onChangementFiltres={changerFiltres}
        onRecharger={recharger}
      />
    </>
  );
}

interface ProprietesContenu {
  etat: EtatRessource<DonneesLeads>;
  leads: Lead[];
  visibles: Lead[];
  filtres: FiltresLeads;
  capacites: CapacitesLeads;
  actions: ActionsLeads;
  onChangementFiltres: (filtres: FiltresLeads) => void;
  onRecharger: () => void;
}

function Contenu({
  etat,
  leads,
  visibles,
  filtres,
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
            reference="Leads"
            statut={libelleStatut(leads.length)}
            misAJour={dernierEcrit(leads)}
            mesures={mesuresDe(leads)}
            note="Le site public n'est pas branché : les leads restent dans l'admin."
          />

          {leads.length === 0 ? (
            <EtatVide
              titre="Aucun lead pour l'instant"
              message="Aucun lead n'a été enregistré. Les leads apparaissent ici dès qu'ils sont créés."
              action={
                capacites.creer ? (
                  <Bouton
                    variante="primaire"
                    onClick={() => naviguer(cheminAdmin("/leads/nouveau"))}
                  >
                    Créer un lead
                  </Bouton>
                ) : undefined
              }
            />
          ) : (
            <>
              <BarreFiltresLeads
                filtres={filtres}
                resultats={visibles.length}
                total={leads.length}
                onChangement={onChangementFiltres}
              />

              {visibles.length === 0 ? (
                <EtatVide
                  titre="Aucun lead ne correspond à ces filtres"
                  message="D'autres leads existent. Réinitialisez les filtres pour les retrouver."
                  action={
                    <Bouton
                      variante="secondaire"
                      onClick={() => onChangementFiltres(FILTRES_LEADS_VIDES)}
                    >
                      Réinitialiser les filtres
                    </Bouton>
                  }
                />
              ) : (
                <TableLeads
                  leads={visibles}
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

/** Compteur de tête du cartouche : un nombre, et son unité au pluriel juste. */
function libelleStatut(total: number): string {
  if (total === 0) {
    return "Aucun lead";
  }
  return `${total} lead${total > 1 ? "s" : ""}`;
}

/** Dernière activité connue, ou absence assumée. */
function dernierEcrit(leads: Lead[]): string | null {
  return leads.reduce<string | null>(
    (derniere, lead) =>
      derniere === null || (lead.derniereActivite ?? "") > derniere
        ? (lead.derniereActivite ?? derniere)
        : derniere,
    null
  );
}

/** Mesures du cartouche : ce que la file contient réellement, par statut. */
function mesuresDe(leads: Lead[]): MesureCartouche[] {
  const compter = (statut: Lead["statut"]) =>
    leads.filter((lead) => lead.statut === statut).length;

  return [
    { libelle: "Nouveaux", valeur: String(compter("NOUVEAU")) },
    { libelle: "Qualifiés", valeur: String(compter("QUALIFIE")) },
    { libelle: "En cours", valeur: String(compter("EN_COURS")) },
    { libelle: "Convertis", valeur: String(compter("CONVERTI")) },
  ];
}
