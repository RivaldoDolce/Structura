import { z } from "zod";

import { PERMISSIONS } from "@contracts/permissions";
import { ROLES } from "@contracts/roles";
import type { RoleKey } from "@contracts/roles";

import { MODULES } from "@/types/navigation";

import {
  schemaCompteur as schemaCompteurPartage,
  schemaDateIso,
  schemaIdentifiant,
  schemaStatutPublication,
} from "./base";

/**
 * Frontière de validation de l'application admin.
 *
 * Aucun DTO n'atteint un écran sans être passé ici : le transport (mock
 * aujourd'hui, HTTP en Phase 6) est la seule chose qui change, la forme des
 * données reste contrôlée. Les types applicatifs sont dérivés des schémas —
 * une structure ne peut donc pas diverger entre le runtime et la compilation.
 */

const rolesConnus = Object.keys(ROLES) as [RoleKey, ...RoleKey[]];

/** Permission du catalogue partagé : toute clé inconnue échoue (fail closed). */
const schemaPermission = z
  .string()
  .refine((valeur) => (PERMISSIONS as readonly string[]).includes(valeur), {
    message: "Permission inconnue du catalogue",
  });

export const schemaRole = z.enum(rolesConnus);

export const schemaUtilisateurAdmin = z.object({
  id: schemaIdentifiant,
  prenom: z.string().min(1, "Prénom requis"),
  nom: z.string().min(1, "Nom requis"),
  email: z
    .string()
    .refine((valeur) => valeur.includes("@"), { message: "Adresse électronique invalide" }),
  role: schemaRole,
  derniereConnexion: schemaDateIso,
});

export const schemaSession = z.object({
  utilisateur: schemaUtilisateurAdmin,
  permissions: z.array(schemaPermission),
});

export type SessionAdmin = z.infer<typeof schemaSession>;
export type UtilisateurAdmin = z.infer<typeof schemaUtilisateurAdmin>;

/** Actions traçables, catalogue fermé du cahier §37. */
export const schemaActionAudit = z.enum([
  "CREATE",
  "UPDATE",
  "PUBLISH",
  "UNPUBLISH",
  "ARCHIVE",
  "DELETE",
  "RESTORE",
  "LOGIN",
  "LOGOUT",
  "ROLE_CHANGE",
  "MEDIA_UPLOAD",
  "MEDIA_DELETE",
  "SETTING_CHANGE",
]);

export const schemaNiveauAlerte = z.enum(["INFO", "ATTENTION", "CRITIQUE"]);
export const schemaPriorite = z.enum(["HAUTE", "MOYENNE", "BASSE"]);
export const schemaModuleCible = z.enum(MODULES);
export const schemaTypeAction = z.enum(["LEAD", "DEVIS", "COMMANDE", "CONTENU"]);
export const schemaOriginePublication = z.enum(["SECTION", "CONTENU", "PLAN", "PRODUIT", "BIEN"]);

/** Compteurs du tableau de bord : des entiers, jamais négatifs, jamais fractionnaires. */
const schemaCompteur = schemaCompteurPartage;

export const schemaCompteurs = z.object({
  leadsNouveaux: schemaCompteur,
  devisATraiter: schemaCompteur,
  commandesEnAttente: schemaCompteur,
  contenusBrouillons: schemaCompteur,
});

export const schemaActionATraiter = z.object({
  id: schemaIdentifiant,
  module: schemaModuleCible,
  type: schemaTypeAction,
  libelle: z.string().min(1),
  detail: z.string().min(1),
  priorite: schemaPriorite,
});

export const schemaResumeSection = z.object({
  id: schemaIdentifiant,
  nom: z.string().min(1),
  statut: schemaStatutPublication,
  modifieLe: schemaDateIso,
});

export const schemaPublicationRecente = z.object({
  id: schemaIdentifiant,
  titre: z.string().min(1),
  origine: schemaOriginePublication,
  publieLe: schemaDateIso,
  auteur: z.string().min(1),
});

export const schemaAlerte = z.object({
  id: schemaIdentifiant,
  niveau: schemaNiveauAlerte,
  message: z.string().min(1),
});

export const schemaActivite = z.object({
  id: schemaIdentifiant,
  acteur: z.string().min(1),
  action: schemaActionAudit,
  entite: z.string().min(1),
  libelle: z.string().min(1),
  date: schemaDateIso,
});

/**
 * Un point d'une série : une étiquette lisible et un entier.
 *
 * La série vient déjà mise en forme du serveur (libellé d'axe court, valeur
 * arrêtée) : un front qui ré-agrège des bruts aurait ses propres arrondis, et
 * deux écrans du même chiffre ne tomberaient plus d'accord.
 */
export const schemaPointSerie = z.object({
  libelle: z.string().min(1),
  valeur: z.number().int().nonnegative(),
});

/** Une part d'une répartition : identifiant stable, libellé, valeur. */
export const schemaSegmentRepartition = z.object({
  id: z.string().min(1),
  libelle: z.string().min(1),
  valeur: z.number().int().nonnegative(),
});

/**
 * Bandes que le mock écrit à la main : files d'attente, publications, alertes,
 * journal. Elles racontent une journée de démonstration.
 */
const bandesStatiques = {
  compteurs: schemaCompteurs,
  aTraiter: z.array(schemaActionATraiter),
  sectionsModifiees: z.array(schemaResumeSection),
  publicationsRecentes: z.array(schemaPublicationRecente),
  alertes: z.array(schemaAlerte),
  activite: z.array(schemaActivite),
};

/**
 * Séries chiffrées du tableau de bord : elles ne se saisissent pas, elles se
 * calculent (`domaine/tableau-de-bord`). Les séparer du socle statique évite
 * qu'un chiffre inventé dans un fixture contredise la liste qu'il résume.
 */
export const schemaSeriesTableauDeBord = z.object({
  /** Publications de la semaine, douze dernières dans l'ordre chronologique. */
  serieActivite: z.array(schemaPointSerie).max(12),
  /** Avant la file : combien de demandes sont devenues devis, commande, chantier. */
  pipeline: z.array(schemaSegmentRepartition).max(6),
  /** Charge d'exécution répartie par phase, dans l'ordre d'avancement. */
  chantiersParPhase: z.array(schemaSegmentRepartition).max(12),
});

export const schemaTableauDeBord = z.object({ ...bandesStatiques, ...schemaSeriesTableauDeBord.shape });

/** Ce que le fixture a le droit de contenir : le statique, jamais les séries. */
export const schemaTableauDeBordStatique = z.object(bandesStatiques);

export type Compteurs = z.infer<typeof schemaCompteurs>;
export type ActionATraiter = z.infer<typeof schemaActionATraiter>;
export type ResumeSection = z.infer<typeof schemaResumeSection>;
export type PublicationRecente = z.infer<typeof schemaPublicationRecente>;
export type AlerteSysteme = z.infer<typeof schemaAlerte>;
export type ActiviteAdmin = z.infer<typeof schemaActivite>;
export type TableauDeBord = z.infer<typeof schemaTableauDeBord>;
export type SocleTableauDeBord = z.infer<typeof schemaTableauDeBordStatique>;
export type NiveauAlerte = z.infer<typeof schemaNiveauAlerte>;
export type PointSerie = z.infer<typeof schemaPointSerie>;
export type SegmentRepartition = z.infer<typeof schemaSegmentRepartition>;
export type ActionAudit = z.infer<typeof schemaActionAudit>;
export type PrioriteAction = z.infer<typeof schemaPriorite>;
