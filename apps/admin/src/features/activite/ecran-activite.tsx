import { useMemo, useState } from "react";

import { useSearchParams } from "react-router-dom";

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
import { filtrerEvenements, mesuresActivite } from "@/domaine/activite";
import { formatDateRelative } from "@/lib/formatage";
import { useRessource } from "@/hooks/use-ressource";
import { ErreurRepository } from "@/repositories/erreur-repository";
import { FILTRES_ACTIVITE_VIDES } from "@/schemas/activite";

import { BarreFiltresActivite } from "./barre-filtres";
import { capacitesActivite } from "./capacites";
import {
  ecrireFiltresActivite,
  filtresActiviteActifs,
  lireFiltresActivite,
} from "./filtres-url";
import { ListeActivite } from "./liste-activite";

import type { MesureCartouche } from "@/components/ui";
import type { EvenementAudit, FiltresActivite } from "@/schemas/activite";

const EVENEMENTS_VIDES: readonly EvenementAudit[] = [];

export interface ProprietesEcranActivite {
  /** Instant de référence des filtres de période, injecté par les tests. */
  maintenant?: Date;
}

/**
 * Journal d'activité (cahier §37).
 *
 * Lecture seule : aucune entrée ne se modifie ni ne s'exporte depuis cet
 * écran. Les filtres vivent dans l'adresse, le tri et le comptage dans le
 * domaine, et le journal rend simplement ce qu'il reçoit.
 */
export function EcranActivite({ maintenant }: ProprietesEcranActivite = {}) {
  const depot = useDepot();
  const session = useSessionCourante();
  const capacites = capacitesActivite(session.utilisateur);
  const [parametres, setParametres] = useSearchParams();
  const [tentative, setTentative] = useState(0);

  const instant = useMemo(() => maintenant ?? new Date(), [maintenant]);

  const etat = useRessource<EvenementAudit[]>(
    () =>
      capacites.lire
        ? depot.listerActivite()
        : Promise.reject(
            new ErreurRepository(
              "FORBIDDEN",
              "Ce rôle n'a pas le droit de consulter le journal d'activité."
            )
          ),
    [depot, tentative, capacites.lire]
  );

  const requete = parametres.toString();
  const filtres = useMemo(() => lireFiltresActivite(requete), [requete]);
  const donnees = etat.statut === "succes" ? etat.donnees : EVENEMENTS_VIDES;
  const mesures = useMemo(() => mesuresActivite(donnees), [donnees]);
  const visibles = useMemo(
    () => filtrerEvenements(donnees, filtres, instant),
    [donnees, filtres, instant]
  );

  function changerFiltres(nouveaux: FiltresActivite): void {
    setParametres(ecrireFiltresActivite(nouveaux), { replace: true });
  }

  function reinitialiser(): void {
    setParametres(ecrireFiltresActivite(FILTRES_ACTIVITE_VIDES), { replace: true });
  }

  return (
    <>
      <header className="mb-7">
        <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
          Activité
        </h1>
        <p className="text-encre-2 mt-1 text-sm text-pretty">
          Journal en ajout seul des écritures du back-office : qui a fait quoi,
          quand, et sur quel objet. Aucune entrée ne peut être modifiée ni
          supprimée depuis cette interface.
        </p>
      </header>

      <Annonce
        texte={etat.statut === "chargement" ? "Chargement du journal d'activité" : ""}
      />

      {etat.statut === "chargement" ? <SqueletteListe lignes={6} /> : null}
      {etat.statut === "interdit" ? <EtatInterdit /> : null}
      {etat.statut === "erreur" ? (
        <EtatErreur
          erreur={etat.erreur}
          relance={() => setTentative((compteur) => compteur + 1)}
        />
      ) : null}

      {etat.statut === "succes" ? (
        <div className="flex flex-col gap-5">
          <Cartouche
            reference="Journal d'audit"
            statut={
              mesures.total === 0
                ? "Aucun événement"
                : `${mesures.total} événement${mesures.total > 1 ? "s" : ""}`
            }
            mesures={mesuresCartouche(mesures, instant)}
            misAJour={mesures.dernier?.creeLe ?? null}
            note="Journal en ajout seul. L'export et la purge restent hors de l'interface d'exploitation."
          />

          <BarreFiltresActivite
            filtres={filtres}
            onChangement={changerFiltres}
            onReinitialiser={reinitialiser}
          />

          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-encre text-sm font-semibold tracking-tight">
              Entrées
            </h2>
            <p className="text-encre-2 text-sm tabular-nums">
              {visibles.length} sur {mesures.total}
            </p>
          </div>

          {visibles.length === 0 ? (
            <EtatVide
              titre={
                mesures.total === 0
                  ? "Aucune activité enregistrée"
                  : "Aucun événement pour ces filtres"
              }
              message={
                mesures.total === 0
                  ? "Les écritures du back-office apparaîtront ici dès la première action."
                  : "Élargissez la période ou effacez la recherche pour retrouver des entrées."
              }
              action={
                mesures.total > 0 && filtresActiviteActifs(filtres) ? (
                  <Bouton variante="secondaire" onClick={reinitialiser}>
                    Réinitialiser les filtres
                  </Bouton>
                ) : undefined
              }
            />
          ) : (
            <ListeActivite evenements={visibles} maintenant={instant} />
          )}
        </div>
      ) : null}
    </>
  );
}

function mesuresCartouche(
  mesures: ReturnType<typeof mesuresActivite>,
  instant: Date
): MesureCartouche[] {
  return [
    { libelle: "Acteurs", valeur: String(mesures.acteurs) },
    { libelle: "Sensibles", valeur: String(mesures.sensibles) },
    {
      libelle: "Dernier",
      valeur: mesures.dernier
        ? formatDateRelative(mesures.dernier.creeLe, instant)
        : "—",
    },
  ];
}
