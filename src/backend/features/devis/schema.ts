import { z } from "zod";

import { PROJETS_DEVIS_PUBLICS, TYPES_DEVIS_PUBLICS } from "@/shared/contracts/devis";

const CARACTERES_INTERDITS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

/**
 * Contrat public de demande de devis. Strict : aucun champ supplementaire,
 * donc aucun role ni identifiant ne peut etre injecte dans la creation.
 */
export const devisRequestSchema = z
  .object({
    type: z.enum(TYPES_DEVIS_PUBLICS),
    nom: z
      .string()
      .trim()
      .min(2, "Le nom est trop court.")
      .max(80, "Le nom est trop long.")
      .regex(/^[\p{L}\p{M} '’-]+$/u, "Le nom contient des caractères invalides."),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(254, "Adresse email trop longue.")
      .email("Adresse email invalide.")
      .optional(),
    telephone: z
      .string()
      .trim()
      .max(30, "Numéro de téléphone trop long.")
      .regex(/^\+?[0-9 ().-]{8,24}$/, "Numéro de téléphone invalide.")
      .transform((valeur) => valeur.replace(/[ ().-]/g, ""))
      .refine((valeur) => valeur.length >= 8 && valeur.length <= 16, {
        message: "Numéro de téléphone invalide.",
      })
      .optional(),
    description: z
      .string()
      .trim()
      .max(2000, "La description est trop longue.")
      .refine((valeur) => !CARACTERES_INTERDITS.test(valeur), {
        message: "La description contient des caractères invalides.",
      })
      .optional(),
    superficieM2: z.number().positive().max(100_000).optional(),
    nbNiveaux: z.number().int().min(1).max(60).optional(),
    // Préférences déclaratives du tunnel : liste blanche stricte, aucun champ
    // libre ne doit pouvoir être injecté dans le JSONB. `pieces` référence des
    // fichiers déjà déposés (identifiants UUID servis par le serveur) ;
    // `fraisDemande` est un littéral fixe, recalculé côté service et jamais lu
    // depuis le client.
    details: z
      .object({
        typeProjet: z.enum(PROJETS_DEVIS_PUBLICS),
        whatsapp: z.boolean(),
        pieces: z.array(z.string().uuid()).max(5).optional(),
        fraisDemande: z.literal(25_000).optional(),
      })
      .strict()
      .optional(),
    // Champ piege : rempli par les robots, ignore par le service.
    siteWeb: z.string().max(200).optional(),
  })
  .strict()
  .superRefine((valeur, contexte) => {
    if (!valeur.email && !valeur.telephone) {
      contexte.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Un email ou un téléphone est requis.",
        path: ["email"],
      });
    }
  });

export type DevisRequest = z.infer<typeof devisRequestSchema>;
