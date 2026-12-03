import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { useDepot } from "@/app/depot-admin";
import { EtatErreur, EtatInterdit } from "@/components/etat";
import { Bouton, Panneau } from "@/components/ui";
import { cheminAdmin } from "@/navigation/chemins";
import { ROUTE_PAR_MODULE } from "@/navigation/routes-modules";
import { useDashboard } from "@/hooks/use-dashboard";

import {
  ActiviteAdministrative,
  AlertesSysteme,
  FileATraiter,
  PublicationsRecentes,
  SectionsModifiees,
} from "./blocs";
import { CompteursVueGlobale } from "./compteurs";
import { BarrePipeline, BarresPhases, HistogrammePublications } from "./graphiques";
import { trierParPriorite } from "./priorite";

import type { TableauDeBord as Donnees } from "@/schemas/admin";

/**
 * Écran du tableau de bord (cahier §14.1).
 *
 * ## Ce que l'écran doit répondre
 *
 * Dans cet ordre, et dans cet ordre seulement : combien sommes-nous en retard,
 * que fais-je en premier, qu'a fait l'équipe. Les trois bandes du bas —
 * publications, sections, journal — ne sont pas de la supervision : ce sont
 * des points de sortie vers les écrans où le travail continue.
 *
 * La machine d'états est explicite — `chargement`, `succes`, `erreur`,
 * `interdit` — et non pilotée par un booléen `isLoading`, qui autoriserait des
 * états impossibles : à demi chargé, chargé et en erreur à la fois. La relance
 * passe par un compteur, pas par une nouvelle instance du dépôt : l'écran
 * rejoue la lecture sur le même dépôt, comme après un simple rechargement.
 */
export function EcranTableauDeBord() {
  const depot = useDepot();
  const [tentative, setTentative] = useState(0);
  const etat = useDashboard(depot, tentative);
  const recharger = () => setTentative((compteur) => compteur + 1);

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-encre">Tableau de bord</h1>
          <p className="text-encre-2 mt-1 text-sm text-pretty">
            Ce qui attend votre décision, et ce que l'équipe a déjà traité.
          </p>
        </div>
        <Bouton
          variante="secondaire"
          taille="petit"
          onClick={recharger}
          aria-label="Actualiser le tableau de bord"
          icone={<RefreshCw aria-hidden="true" className="size-3.5" strokeWidth={1.75} />}
        >
          Actualiser
        </Bouton>
      </div>

      <Contenu etat={etat} onRecharger={recharger} />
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
 * Le rail, puis la file à deux tiers et les alertes à un tiers : c'est
 * exactement la forme que prend le contenu. Un anneau de progression au milieu
 * de l'écran ferait sauter toute la mise en page à l'arrivée des données.
 */
function SqueletteDashboard() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-3">
      <span className="sr-only">Chargement du tableau de bord</span>

      <div aria-hidden="true" className="bg-ligne border-ligne grid grid-cols-2 gap-px overflow-hidden rounded-md border sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="bg-surface flex flex-col gap-2 px-4 py-3">
            <span className="bg-surface-3 h-3 w-24 rounded-xs" />
            <span className="bg-surface-3 h-7 w-10 rounded-xs" />
          </div>
        ))}
      </div>

      <div aria-hidden="true" className="grid gap-3 lg:grid-cols-3">
        <div className="border-ligne bg-surface h-52 rounded-md border lg:col-span-2" />
        <div className="border-ligne bg-surface h-52 rounded-md border" />
      </div>

      <div aria-hidden="true" className="grid gap-3 lg:grid-cols-3">
        <div className="border-ligne bg-surface h-72 rounded-md border lg:col-span-2" />
        <div className="flex min-w-0 flex-col gap-3">
          <div className="border-ligne bg-surface h-40 rounded-md border" />
          <div className="border-ligne bg-surface h-40 rounded-md border" />
        </div>
      </div>

      <div aria-hidden="true" className="grid gap-3 lg:grid-cols-2">
        <div className="border-ligne bg-surface h-48 rounded-md border" />
        <div className="border-ligne bg-surface h-48 rounded-md border" />
      </div>
    </div>
  );
}

/** Composition : le rail de mesures, la file de travail, puis les sorties. */
function VueGlobale({ donnees }: { donnees: Donnees }) {
  return (
    <div className="flex flex-col gap-3">
      <CompteursVueGlobale compteurs={donnees.compteurs} />

      {/* Le rythme d'abord, en deux tiers : c'est la seule courbe de l'écran,
          elle doit pouvoir se lire sans loupe. Le pipeline, à un tiers, tient
          dans une barre et quatre lignes. */}
      <div className="grid gap-3 lg:grid-cols-3">
        <Panneau
          indice="02"
          titre="Rythme éditorial"
          className="lg:col-span-2"
          action={<CompteurPanneau valeur={donnees.serieActivite.length} />}
        >
          <HistogrammePublications serie={donnees.serieActivite} />
        </Panneau>

        <Panneau indice="03" titre="Pipeline" action={<TotalSegment donnees={donnees} />}>
          <BarrePipeline segments={donnees.pipeline} />
        </Panneau>
      </div>

      {/* La file de travail occupe deux tiers de la largeur : c'est la seule
          bande où l'opérateur agit depuis cet écran. À sa droite, alertes et
          charge disent un risque et une occupation, sans demander de geste. */}
      <div className="grid gap-3 lg:grid-cols-3">
        <Panneau
          indice="04"
          titre="File de travail"
          className="carte-liser lg:col-span-2"
          action={<CompteurPanneau valeur={donnees.aTraiter.length} />}
        >
          {donnees.aTraiter.length > 0 ? (
            <FileATraiter actions={trierParPriorite(donnees.aTraiter)} />
          ) : (
            <MessageVide texte="Rien à traiter pour l'instant." />
          )}
        </Panneau>

        <div className="flex min-w-0 flex-col gap-3">
          <Panneau
            indice="05"
            titre="Alertes système"
            action={<CompteurPanneau valeur={donnees.alertes.length} />}
          >
            {donnees.alertes.length > 0 ? (
              <AlertesSysteme alertes={donnees.alertes} />
            ) : (
              <MessageVide texte="Aucune alerte système." />
            )}
          </Panneau>

          <Panneau
            indice="06"
            titre="Charge par phase"
            action={<CompteurPanneau valeur={donnees.chantiersParPhase.length} />}
          >
            <BarresPhases segments={donnees.chantiersParPhase} />
          </Panneau>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Panneau
          indice="07"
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
          indice="08"
          titre="Sections récemment modifiées"
          action={
            <>
              <CompteurPanneau valeur={donnees.sectionsModifiees.length} />
              <LienSortie libelle="Toutes les sections" route={ROUTE_PAR_MODULE.sections} />
            </>
          }
        >
          {donnees.sectionsModifiees.length > 0 ? (
            <SectionsModifiees sections={donnees.sectionsModifiees} />
          ) : (
            <MessageVide texte="Aucune section modifiée récemment." />
          )}
        </Panneau>
      </div>

      <Panneau
        indice="09"
        titre="Activité administrative"
        action={
          <>
            <CompteurPanneau valeur={donnees.activite.length} />
            <LienSortie libelle="Journal complet" route={ROUTE_PAR_MODULE.activite} />
          </>
        }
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
 * Sortie de bande : le panneau n'est pas un cul-de-sac.
 *
 * Le libellé nomme la destination — « Journal complet », pas « Voir plus » —
 * parce qu'un lien dont on ne sait pas où il mène se clique au hasard.
 */
function LienSortie({ libelle, route }: { libelle: string; route: string }) {
  return (
    <Link
      to={cheminAdmin(route)}
      className="text-encre-2 hover:text-accent-fond font-mono text-xs whitespace-nowrap uppercase transition-colors"
    >
      {libelle}
    </Link>
  );
}

/** Combien d'affaires tiennent dans le pipeline, écrit en entête. */
function TotalSegment({ donnees }: { donnees: Donnees }) {
  const totale = donnees.pipeline.reduce((somme, segment) => somme + segment.valeur, 0);
  return <CompteurPanneau valeur={totale} />;
}

/**
 * Compteur d'entête de panneau.
 *
 * Le nombre est réel (longueur de la liste affichée) et doublé d'un libellé
 * masqué : « 04 » seul ne dit rien à un lecteur d'écran, « 4 éléments » oui.
 * L'index visuel reste à deux chiffres pour tenir la colonne du rail.
 */
function CompteurPanneau({ valeur }: { valeur: number }) {
  return (
    <span className="text-encre-3 font-mono text-xs tabular-nums">
      <span className="sr-only">
        {valeur} {valeur > 1 ? "éléments" : "élément"}
      </span>
      <span aria-hidden="true">{String(valeur).padStart(2, "0")}</span>
    </span>
  );
}

/**
 * Vide annoncé, jamais nu.
 *
 * Une bande vide n'est pas une erreur : elle est l'état normal d'une journée
 * calme. Le texte reste à gauche, dans la colonne de lecture, et ne réclame
 * pas l'attention d'un message centré.
 */
function MessageVide({ texte }: { texte: string }) {
  return <p className="text-encre-2 px-4 py-4 text-sm italic">{texte}</p>;
}
