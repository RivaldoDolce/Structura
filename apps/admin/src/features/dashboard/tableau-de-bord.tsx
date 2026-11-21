import { useState } from "react";

import { useDepot } from "@/app/depot-admin";
import { EtatErreur, EtatInterdit } from "@/components/etat";
import { Panneau } from "@/components/ui";
import { useDashboard } from "@/hooks/use-dashboard";

import {
  ActiviteAdministrative,
  AlertesSysteme,
  FileATraiter,
  PublicationsRecentes,
  SectionsModifiees,
} from "./blocs";
import { CompteursVueGlobale } from "./compteurs";
import { trierParPriorite } from "./priorite";

import type { TableauDeBord as Donnees } from "@/schemas/admin";

/**
 * Écran du tableau de bord (cahier §14.1).
 *
 * La machine d'états est explicite — `chargement`, `succes`, `erreur`,
 * `interdit` — et non pilotée par un booléen `isLoading`, qui autoriserait
 * des états impossibles : à demi chargé, chargé et en erreur à la fois.
 *
 * La relance passe par un compteur, pas par une nouvelle instance du
 * repository : l'écran rejoue la lecture sur le même dépôt, comme il le
 * ferait après un simple rechargement de page.
 */
export function EcranTableauDeBord() {
  const depot = useDepot();
  const [tentative, setTentative] = useState(0);
  const etat = useDashboard(depot, tentative);

  return (
    <>
      <h1 className="text-encre mb-7 text-2xl leading-tight font-semibold tracking-tight">
        Tableau de bord
      </h1>

      <Contenu etat={etat} onRecharger={() => setTentative((compteur) => compteur + 1)} />
    </>
  );
}

interface ProprietesContenu {
  etat: ReturnType<typeof useDashboard>;
  onRecharger: () => void;
}

function Contenu({ etat, onRecharger }: ProprietesContenu) {
  switch (etat.statut) {
    case "chargement":
      return <SqueletteDashboard />;
    case "erreur":
      return <EtatErreur erreur={etat.erreur} relance={onRecharger} />;
    case "interdit":
      return <EtatInterdit />;
    case "succes":
      return <VueGlobale donnees={etat.donnees} />;
  }
}

/**
 * Squelettes calés sur la grille finale.
 *
 * Quatre tuiles de compteurs puis deux colonnes : c'est exactement la forme
 * qu'aura le contenu. Un anneau de progression au milieu de l'écran ferait
 * sauter toute la mise en page à l'arrivée des données.
 */
function SqueletteDashboard() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-4">
      <span className="sr-only">Chargement du tableau de bord</span>

      <div aria-hidden="true" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="bg-surface-2 h-[4.5rem] animate-pulse rounded-lg" />
        ))}
      </div>

      <div aria-hidden="true" className="grid gap-3 lg:grid-cols-2">
        <div className="bg-surface-2 h-64 animate-pulse rounded-lg" />
        <div className="bg-surface-2 h-64 animate-pulse rounded-lg" />
      </div>
    </div>
  );
}

/** Composition du tableau de bord : compteurs, files d'attente, puis historique. */
function VueGlobale({ donnees }: { donnees: Donnees }) {
  return (
    <div className="flex flex-col gap-4">
      <CompteursVueGlobale compteurs={donnees.compteurs} />

      <div className="grille-scene grid gap-3 lg:grid-cols-2">
        <Panneau titre="À traiter" action={<CompteurPanneau valeur={donnees.aTraiter.length} />}>
          {donnees.aTraiter.length > 0 ? (
            <FileATraiter actions={trierParPriorite(donnees.aTraiter)} />
          ) : (
            <MessageVide texte="Rien à traiter pour l'instant." />
          )}
        </Panneau>

        <Panneau
          titre="Publications récentes"
          action={<CompteurPanneau valeur={donnees.publicationsRecentes.length} />}
        >
          {donnees.publicationsRecentes.length > 0 ? (
            <PublicationsRecentes publications={donnees.publicationsRecentes} />
          ) : (
            <MessageVide texte="Aucune publication récente." />
          )}
        </Panneau>

        <Panneau
          titre="Sections récemment modifiées"
          action={<CompteurPanneau valeur={donnees.sectionsModifiees.length} />}
        >
          {donnees.sectionsModifiees.length > 0 ? (
            <SectionsModifiees sections={donnees.sectionsModifiees} />
          ) : (
            <MessageVide texte="Aucune section modifiée récemment." />
          )}
        </Panneau>

        <Panneau titre="Alertes système" action={<CompteurPanneau valeur={donnees.alertes.length} />}>
          {donnees.alertes.length > 0 ? (
            <AlertesSysteme alertes={donnees.alertes} />
          ) : (
            <MessageVide texte="Aucune alerte système." />
          )}
        </Panneau>
      </div>

      <Panneau
        titre="Activité administrative"
        action={<CompteurPanneau valeur={donnees.activite.length} />}
      >
        {donnees.activite.length > 0 ? (
          <ActiviteAdministrative activite={donnees.activite} />
        ) : (
          <MessageVide texte="Aucune activité enregistrée." />
        )}
      </Panneau>
    </div>
  );
}

/**
 * Compteur d'entête de panneau.
 *
 * Le nombre est réel (longueur de la liste affichée) et doublé d'un libellé
 * masqué : « 04 » seul ne dit rien à un lecteur d'écran, « 4 éléments » oui.
 * L'index visuel reste à deux chiffres pour tenir la colonne du HUD.
 */
function CompteurPanneau({ valeur }: { valeur: number }) {
  return (
    <span className="text-encre-3 font-mono text-[0.625rem] tracking-[0.16em] tabular-nums uppercase">
      <span className="sr-only">
        {valeur} {valeur > 1 ? "éléments" : "élément"}
      </span>
      <span aria-hidden="true">{String(valeur).padStart(2, "0")}</span>
    </span>
  );
}

function MessageVide({ texte }: { texte: string }) {
  return <p className="text-encre-2 px-4 py-6 text-center text-sm">{texte}</p>;
}
