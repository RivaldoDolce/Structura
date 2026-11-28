import { ExternalLink } from "lucide-react";

import { Badge, Panneau } from "@/components/ui";
import {
  LIBELLES_GRAVITES_HSE,
  LIBELLES_STATUTS_APPRO,
  LIBELLES_STATUTS_RAPPORT,
} from "@/domaine/chantiers";
import { formatDate, formatFcfa } from "@/lib/formatage";

import type {
  DemandeAppro,
  DocumentChantier,
  EquipeChantier,
  IncidentHSE,
  RapportJournalier,
} from "@/schemas/chantier";

/**
 * Sous-dossiers du chantier en lecture.
 *
 * Équipes, rapports, approvisionnements, HSE et documents restent consultables
 * sans ouvrir de mutation : le lot 4G sécurise d’abord la phase, les tâches, le
 * journal et les dépenses. Ces panneaux donnent le contexte opérationnel sans
 * promettre des actions que le service ne porte pas encore.
 */
export interface PanneauxDossierProps {
  equipes: EquipeChantier[];
  rapports: RapportJournalier[];
  approvisionnements: DemandeAppro[];
  incidents: IncidentHSE[];
  documents: DocumentChantier[];
}

export function PanneauxDossier({
  equipes,
  rapports,
  approvisionnements,
  incidents,
  documents,
}: PanneauxDossierProps) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <PanneauEquipes equipes={equipes} />
      <PanneauRapports rapports={rapports} />
      <PanneauApprovisionnements approvisionnements={approvisionnements} />
      <PanneauHse incidents={incidents} />
      <PanneauDocuments documents={documents} />
    </div>
  );
}

function PanneauEquipes({ equipes }: { equipes: EquipeChantier[] }) {
  return (
    <Panneau>
      <EnTetePanneau
        titre="Équipes"
        detail={`${equipes.length} ${equipes.length > 1 ? "équipes affectées" : "équipe affectée"}`}
      />
      {equipes.length === 0 ? (
        <Vide message="Aucune équipe affectée à ce chantier." />
      ) : (
        <ul className="divide-ligne divide-y">
          {equipes.map((equipe) => (
            <li key={equipe.id} className="px-4 py-3">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-encre text-sm font-medium">{equipe.nom}</p>
                <span className="text-encre-3 text-xs tabular-nums">
                  {`${equipe.effectif} personnes`}
                </span>
              </div>
              <p className="text-encre-2 mt-0.5 text-xs">
                {equipe.chefEquipe === null
                  ? "Chef d’équipe non renseigné"
                  : `Chef : ${equipe.chefEquipe}`}
                {equipe.specialite === null ? "" : ` — ${equipe.specialite}`}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Panneau>
  );
}

function PanneauRapports({ rapports }: { rapports: RapportJournalier[] }) {
  return (
    <Panneau>
      <EnTetePanneau
        titre="Rapports journaliers"
        detail={`${rapports.length} ${rapports.length > 1 ? "rapports" : "rapport"}`}
      />
      {rapports.length === 0 ? (
        <Vide message="Aucun rapport journalier pour ce chantier." />
      ) : (
        <ul className="divide-ligne divide-y">
          {rapports.map((rapport) => (
            <li key={rapport.id} className="px-4 py-3">
              <div className="flex items-baseline justify-between gap-2">
                <time
                  dateTime={rapport.date}
                  className="text-encre text-sm font-medium tabular-nums"
                >
                  {formatDate(rapport.date)}
                </time>
                <Badge ton={rapport.statut === "PUBLIE" ? "succes" : "neutre"}>
                  {LIBELLES_STATUTS_RAPPORT[rapport.statut]}
                </Badge>
              </div>
              <p className="text-encre-2 mt-1 line-clamp-2 text-xs text-pretty">
                {rapport.travaux}
              </p>
              <p className="text-encre-3 mt-1 text-xs tabular-nums">
                {`${rapport.effectif} personnes${rapport.meteo === null ? "" : ` — ${rapport.meteo}`}`}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Panneau>
  );
}

function PanneauApprovisionnements({
  approvisionnements,
}: {
  approvisionnements: DemandeAppro[];
}) {
  return (
    <Panneau>
      <EnTetePanneau
        titre="Approvisionnements"
        detail={`${approvisionnements.length} ${approvisionnements.length > 1 ? "demandes" : "demande"}`}
      />
      {approvisionnements.length === 0 ? (
        <Vide message="Aucune demande d’approvisionnement en cours." />
      ) : (
        <ul className="divide-ligne divide-y">
          {approvisionnements.map((appro) => (
            <li key={appro.id} className="px-4 py-3">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-encre text-sm font-medium">{appro.materiel}</p>
                <Badge ton={tonAppro(appro.statut)}>
                  {LIBELLES_STATUTS_APPRO[appro.statut]}
                </Badge>
              </div>
              <p className="text-encre-2 mt-0.5 text-xs">
                {`${appro.quantite} ${appro.unite}`}
                {appro.fournisseur === null ? "" : ` — ${appro.fournisseur}`}
              </p>
              <p className="text-encre-3 mt-0.5 text-xs tabular-nums">
                {appro.coutEstime === null
                  ? "Coût non estimé"
                  : `Coût estimé : ${formatFcfa(appro.coutEstime)}`}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Panneau>
  );
}

function PanneauHse({ incidents }: { incidents: IncidentHSE[] }) {
  return (
    <Panneau>
      <EnTetePanneau
        titre="Sécurité (HSE)"
        detail={
          incidents.length === 0
            ? "Aucun incident déclaré"
            : `${incidents.length} ${incidents.length > 1 ? "incidents déclarés" : "incident déclaré"}`
        }
      />
      {incidents.length === 0 ? (
        <Vide message="Aucun incident HSE déclaré sur ce chantier." />
      ) : (
        <ul className="divide-ligne divide-y">
          {incidents.map((incident) => (
            <li key={incident.id} className="px-4 py-3">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-encre text-sm font-medium">{incident.type}</p>
                <Badge ton={tonGravite(incident.gravite)}>
                  {LIBELLES_GRAVITES_HSE[incident.gravite]}
                </Badge>
              </div>
              <p className="text-encre-2 mt-1 line-clamp-2 text-xs text-pretty">
                {incident.description}
              </p>
              <p className="text-encre-3 mt-1 text-xs tabular-nums">
                {`${formatDate(incident.date)} — ${incident.blesses} blessé(s)`}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Panneau>
  );
}

function PanneauDocuments({ documents }: { documents: DocumentChantier[] }) {
  return (
    <Panneau>
      <EnTetePanneau
        titre="Documents"
        detail={`${documents.length} ${documents.length > 1 ? "fichiers" : "fichier"}`}
      />
      {documents.length === 0 ? (
        <Vide message="Aucun document partagé sur ce chantier." />
      ) : (
        <ul className="divide-ligne divide-y">
          {documents.map((document) => (
            <li key={document.id} className="px-4 py-3">
              <a
                href={document.fichierUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="text-encre inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
              >
                {document.nom}
                <ExternalLink
                  aria-hidden="true"
                  className="text-encre-3 size-3.5"
                  strokeWidth={1.75}
                />
              </a>
              <p className="text-encre-3 mt-0.5 text-xs">
                {`${document.type} — ${formatDate(document.creeLe.slice(0, 10))}`}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Panneau>
  );
}

function EnTetePanneau({ titre, detail }: { titre: string; detail: string }) {
  return (
    <div className="border-ligne border-b px-4 py-3">
      <h2 className="text-encre text-sm font-semibold tracking-tight">{titre}</h2>
      <p className="text-encre-3 mt-0.5 text-xs tabular-nums">{detail}</p>
    </div>
  );
}

function Vide({ message }: { message: string }) {
  return <p className="text-encre-2 px-4 py-6 text-sm">{message}</p>;
}

function tonAppro(statut: DemandeAppro["statut"]): "neutre" | "info" | "succes" | "danger" {
  switch (statut) {
    case "EN_ATTENTE":
      return "neutre";
    case "VALIDEE":
    case "COMMANDEE":
      return "info";
    case "RECUE":
      return "succes";
    case "REFUSEE":
      return "danger";
  }
}

function tonGravite(
  gravite: IncidentHSE["gravite"]
): "neutre" | "attention" | "danger" {
  switch (gravite) {
    case "MINEURE":
      return "neutre";
    case "MODEREE":
      return "attention";
    case "GRAVE":
    case "CRITIQUE":
      return "danger";
  }
}
