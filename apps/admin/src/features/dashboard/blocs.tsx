import { Badge } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatDate, formatDateRelative } from "@/lib/formatage";

import { LIBELLES_PRIORITE } from "./priorite";

import type {
  ActionATraiter,
  ActiviteAdmin,
  AlerteSysteme,
  NiveauAlerte,
  PrioriteAction,
  PublicationRecente,
  ResumeSection,
} from "@/schemas/admin";
import type { StatutPublication } from "@/schemas/base";

/**
 * Blocs du tableau de bord.
 *
 * Chaque bloc répond à « que dois-je faire maintenant ? ». Aucun n'est
 * décoratif, aucun n'est décoratif : si un bloc ne sert pas la décision du
 * jour, il saute (§14.1).
 *
 * Les tons de badge ne remplacent jamais un mot : la priorité est écrite,
 * le statut est écrit, le niveau d'alerte est écrit. La couleur confirme,
 * elle n'explique pas.
 */

const TON_PRIORITE: Record<PrioriteAction, "danger" | "attention" | "neutre"> = {
  HAUTE: "danger",
  MOYENNE: "attention",
  BASSE: "neutre",
};

const LIBELLE_STATUT: Record<StatutPublication, string> = {
  BROUILLON: "Brouillon",
  PUBLIE: "Publié",
  ARCHIVE: "Archivé",
};

const TON_STATUT: Record<StatutPublication, "neutre" | "succes" | "attention"> = {
  BROUILLON: "attention",
  PUBLIE: "succes",
  ARCHIVE: "neutre",
};

const LIBELLE_NIVEAU: Record<NiveauAlerte, string> = {
  INFO: "Information",
  ATTENTION: "Attention",
  CRITIQUE: "Critique",
};

const TON_NIVEAU: Record<NiveauAlerte, "info" | "attention" | "danger"> = {
  INFO: "info",
  ATTENTION: "attention",
  CRITIQUE: "danger",
};

const ligne = "flex items-center justify-between gap-3 px-4 py-2.5";

export function FileATraiter({ actions }: { actions: ActionATraiter[] }) {
  return (
    <ul aria-label="Actions à traiter" className="divide-ligne flex flex-col divide-y">
      {actions.map((action) => (
        <li key={action.id} className={cn(ligne, "items-start")}>
          <div className="min-w-0">
            <p className="text-encre truncate text-sm font-medium">{action.libelle}</p>
            <p className="text-encre-2 truncate text-xs">{action.detail}</p>
          </div>
          <Badge ton={TON_PRIORITE[action.priorite]} className="shrink-0">
            {LIBELLES_PRIORITE[action.priorite]}
          </Badge>
        </li>
      ))}
    </ul>
  );
}

export function PublicationsRecentes({ publications }: { publications: PublicationRecente[] }) {
  return (
    <ul aria-label="Publications récentes" className="divide-ligne flex flex-col divide-y">
      {publications.map((publication) => (
        <li key={publication.id} className={ligne}>
          <div className="min-w-0">
            <p className="text-encre truncate text-sm font-medium">{publication.titre}</p>
            <p className="text-encre-2 truncate text-xs">{publication.auteur}</p>
          </div>
          <time
            dateTime={publication.publieLe}
            className="text-encre-2 shrink-0 text-xs whitespace-nowrap tabular-nums"
          >
            {formatDateRelative(publication.publieLe)}
          </time>
        </li>
      ))}
    </ul>
  );
}

export function SectionsModifiees({ sections }: { sections: ResumeSection[] }) {
  return (
    <ul aria-label="Sections modifiées" className="divide-ligne flex flex-col divide-y">
      {sections.map((section) => (
        <li key={section.id} className={ligne}>
          <div className="min-w-0">
            <p className="text-encre truncate text-sm font-medium">{section.nom}</p>
            <time
              dateTime={section.modifieLe}
              className="text-encre-2 text-xs whitespace-nowrap tabular-nums"
            >
              {formatDate(section.modifieLe)}
            </time>
          </div>
          <Badge ton={TON_STATUT[section.statut]} className="shrink-0">
            {LIBELLE_STATUT[section.statut]}
          </Badge>
        </li>
      ))}
    </ul>
  );
}

export function AlertesSysteme({ alertes }: { alertes: AlerteSysteme[] }) {
  return (
    <ul aria-label="Alertes" className="divide-ligne flex flex-col divide-y">
      {alertes.map((alerte) => (
        <li key={alerte.id} className={cn(ligne, "items-start")}>
          <p className="text-encre min-w-0 text-sm">{alerte.message}</p>
          <Badge ton={TON_NIVEAU[alerte.niveau]} className="shrink-0">
            {LIBELLE_NIVEAU[alerte.niveau]}
          </Badge>
        </li>
      ))}
    </ul>
  );
}

export function ActiviteAdministrative({ activite }: { activite: ActiviteAdmin[] }) {
  return (
    <ul aria-label="Activité" className="divide-ligne flex flex-col divide-y">
      {activite.map(({ id, acteur, libelle, entite, date }) => (
        <li key={id} className={ligne}>
          <p className="text-encre min-w-0 truncate text-sm">
            <span className="font-medium">{acteur}</span> {libelle}{" "}
            <span className="text-encre-2">{entite}</span>
          </p>
          <time
            dateTime={date}
            className="text-encre-2 shrink-0 text-xs whitespace-nowrap tabular-nums"
          >
            {formatDateRelative(date)}
          </time>
        </li>
      ))}
    </ul>
  );
}
