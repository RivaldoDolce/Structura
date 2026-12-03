import { Link } from "react-router-dom";

import { cn } from "@/lib/cn";
import { cheminAdmin } from "@/navigation/chemins";
import { ROUTE_PAR_MODULE } from "@/navigation/routes-modules";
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
 * Chaque bloc répond à une seule question : « que dois-je faire maintenant ? ».
 * Aucun n'est décoratif : si un bloc ne sert pas la décision du jour, il saute
 * (§14.1).
 *
 * ## Le repère remplace la boîte
 *
 * Une priorité, un statut, un niveau d'alerte s'écrivent. La couleur vient
 * confirmer le mot, jamais le remplacer — c'est pourquoi le mot reste. Mais il
 * n'a pas besoin d'une caisse autour de lui : quatre-vingts rectangles teintés
 * par écran ne hiérarchisent plus rien, ils font du bruit. Un carré de six
 * pixels, posé devant le mot en monospace, tient la même information dans un
 * dixième de la surface, et l'œil descend la liste sans accroche.
 *
 * ## La ligne se clique
 *
 * Une ligne de file qui ne mène nulle part oblige à chercher le module dans le
 * menu alors que l'écran sait déjà de quel module elle parle. Le lien est posé
 * sur toute la ligne : la zone cliquable est la ligne, pas un bouton de
 * vingt pixels au bout.
 */

/** Teinte du repère. Elle ne porte jamais le sens : le mot à côté l'écrit. */
const REPERE: Record<"neutre" | "succes" | "attention" | "danger" | "info", string> = {
  neutre: "bg-ligne",
  succes: "bg-succes",
  attention: "bg-attention",
  danger: "bg-danger",
  info: "bg-encre-3",
};

/**
 * Seule la priorité haute prend la couleur d'alerte : dans une file où les
 * trois niveaux sont teintés, plus rien n'accroche et l'exception devient du
 * fond. « Normale » et « Basse » restent à l'encre secondaire.
 */
const TON_PRIORITE: Record<PrioriteAction, "danger" | "neutre"> = {
  HAUTE: "danger",
  MOYENNE: "neutre",
  BASSE: "neutre",
};

/** Valeur de l'attribut `data-priorite`, exposée pour les tests et la CSS. */
const CLE_PRIORITE: Record<PrioriteAction, "haute" | "normale" | "basse"> = {
  HAUTE: "haute",
  MOYENNE: "normale",
  BASSE: "basse",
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

/** Ce que le visiteur a publié, nommé en clair plutôt qu'en code d'origine. */
const LIBELLE_ORIGINE: Record<PublicationRecente["origine"], string> = {
  SECTION: "Section",
  CONTENU: "Contenu",
  PLAN: "Plan",
  PRODUIT: "Produit",
  BIEN: "Bien",
};

const ligne = "flex items-center justify-between gap-3 px-4 py-2.5";

interface ProprietesRepere {
  texte: string;
  ton: keyof typeof REPERE;
  /** Marqueur de priorité, exposé en attribut : la file se filtre aussi au style. */
  priorite?: PrioriteAction;
}

function Repere({ texte, ton, priorite }: ProprietesRepere) {
  return (
    <span
      {...(priorite ? { "data-priorite": CLE_PRIORITE[priorite] } : {})}
      className="text-encre-2 inline-flex shrink-0 items-center gap-1.5 font-mono text-xs whitespace-nowrap uppercase"
    >
      <span aria-hidden="true" className={cn("size-1.5 shrink-0", REPERE[ton])} />
      {texte}
    </span>
  );
}

export function FileATraiter({ actions }: { actions: ActionATraiter[] }) {
  return (
    <ul aria-label="Actions à traiter" className="divide-ligne flex flex-col divide-y">
      {actions.map((action) => (
        <li key={action.id} className="hover:bg-surface-2 transition-colors">
          <Link to={cheminAdmin(ROUTE_PAR_MODULE[action.module])} className={cn(ligne, "items-start")}>
            <span className="min-w-0">
              <span className="text-encre block truncate text-sm font-medium">{action.libelle}</span>
              <span className="text-encre-2 block truncate text-xs">{action.detail}</span>
            </span>
            <Repere texte={LIBELLES_PRIORITE[action.priorite]} ton={TON_PRIORITE[action.priorite]} priorite={action.priorite} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function PublicationsRecentes({ publications }: { publications: PublicationRecente[] }) {
  return (
    <ul aria-label="Publications récentes" className="divide-ligne flex flex-col divide-y">
      {publications.map((publication) => (
        <li key={publication.id} className={cn(ligne, "items-start")}>
          <span className="min-w-0">
            <span className="text-encre block truncate text-sm font-medium">{publication.titre}</span>
            {/* L'origine est une donnée de parcours : « publié » ne dit pas où
                on l'a publié. */}
            <span className="text-encre-3 block font-mono text-xs uppercase">
              {LIBELLE_ORIGINE[publication.origine]}
            </span>
          </span>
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
          <span className="min-w-0">
            <span className="text-encre block truncate text-sm font-medium">{section.nom}</span>
            <time
              dateTime={section.modifieLe}
              className="text-encre-2 block text-xs whitespace-nowrap tabular-nums"
            >
              {formatDate(section.modifieLe)}
            </time>
          </span>
          <Repere texte={LIBELLE_STATUT[section.statut]} ton={TON_STATUT[section.statut]} />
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
          <span className="text-encre min-w-0 text-sm text-pretty">{alerte.message}</span>
          <Repere texte={LIBELLE_NIVEAU[alerte.niveau]} ton={TON_NIVEAU[alerte.niveau]} />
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
          {/* Une ligne de journal = qui, quoi, dans quelle famille, quand. Les
              quatre colonnes sont lues dans cet ordre, sans souligner le
              verbe : c'est l'acteur qui ouvre, pas l'action. */}
          <span className="text-encre min-w-0 truncate text-sm">
            <span className="font-medium">{acteur}</span> {libelle}{" "}
            <span className="text-encre-3 font-mono text-xs uppercase">{entite}</span>
          </span>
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
