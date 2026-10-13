import { z } from "zod";

import { PERMISSIONS } from "@contracts/permissions";
import { ROLES } from "@contracts/roles";
import type { RoleKey } from "@contracts/roles";

import { MODULES } from "@/types/navigation";

/**
 * Frontière de validation de l'application admin.
 *
 * Aucun DTO n'atteint un écran sans être passé ici : le transport (mock
 * aujourd'hui, HTTP en Phase 6) est la seule chose qui change, la forme des
 * données reste contrôlée. Les types applicatifs sont dérivés des schémas —
 * une structure ne peut donc pas diverger entre le runtime et la compilation.
 */

const rolesConnus = Object.keys(ROLES) as [RoleKey, ...RoleKey[]];

/** Un identifiant d'entrée d'activité, du domaine applicatif. */
const schemaIdentifiant = z
  .string()
  .regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, "Identifiant invalide");

/** Date au format ISO 8601 : refusée si le moteur de date ne la comprend pas. */
const schemaDateIso = z
  .string()
  .refine((valeur) => !Number.isNaN(Date.parse(valeur)), { message: "Date ISO invalide" });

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

/** Cycle de publication du cahier §17 — `PROGRAMME` volontairement absent du MVP. */
export const schemaStatutPublication = z.enum(["BROUILLON", "PUBLIE", "ARCHIVE"]);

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
const schemaCompteur = z.number().int().min(0);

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

export const schemaTableauDeBord = z.object({
  compteurs: schemaCompteurs,
  aTraiter: z.array(schemaActionATraiter),
  sectionsModifiees: z.array(schemaResumeSection),
  publicationsRecentes: z.array(schemaPublicationRecente),
  alertes: z.array(schemaAlerte),
  activite: z.array(schemaActivite),
});

export type Compteurs = z.infer<typeof schemaCompteurs>;
export type ActionATraiter = z.infer<typeof schemaActionATraiter>;
export type ResumeSection = z.infer<typeof schemaResumeSection>;
export type PublicationRecente = z.infer<typeof schemaPublicationRecente>;
export type AlerteSysteme = z.infer<typeof schemaAlerte>;
export type ActiviteAdmin = z.infer<typeof schemaActivite>;
export type TableauDeBord = z.infer<typeof schemaTableauDeBord>;
export type StatutPublication = z.infer<typeof schemaStatutPublication>;
export type NiveauAlerte = z.infer<typeof schemaNiveauAlerte>;
export type ActionAudit = z.infer<typeof schemaActionAudit>;
export type PrioriteAction = z.infer<typeof schemaPriorite>;
