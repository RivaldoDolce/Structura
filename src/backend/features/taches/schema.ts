import { z } from "zod";

const CARACTERES_INTERDITS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

const PRIORITES = ["BASSE", "NORMALE", "HAUTE", "CRITIQUE"] as const;

/** Champs partagés entre saisie complète et modification partielle. */
const champsTache = z.object({
  titre: z
    .string()
    .trim()
    .min(2, "Le titre est trop court.")
    .max(150, "Le titre est trop long.")
    .refine((valeur) => !CARACTERES_INTERDITS.test(valeur), {
      message: "Le titre contient des caractères invalides.",
    }),
  description: z
    .string()
    .trim()
    .max(2000, "La description est trop longue.")
    .refine((valeur) => !CARACTERES_INTERDITS.test(valeur), {
      message: "La description contient des caractères invalides.",
    })
    .optional(),
  priorite: z.enum(PRIORITES).default("NORMALE"),
  // ISO 8601 avec fuseau. La conversion en Date se fait dans le service : le
  // schéma reste idempotent (entrée = sortie), ce qui permet à la route et au
  // service de le consommer sans double transformation.
  dateDebut: z.string().datetime({ offset: true }).optional(),
  dateFin: z.string().datetime({ offset: true }).optional(),
  montantFcfa: z
    .number()
    .int("Le montant doit être un entier.")
    .min(0)
    .max(2_000_000_000)
    .optional(),
});

/** Cohérence des dates, vérifiée seulement quand les deux sont fournies. */
function verifierOrdreDates(
  valeur: {
    dateDebut?: string;
    dateFin?: string;
  },
  contexte: z.RefinementCtx
): void {
  if (valeur.dateDebut && valeur.dateFin && valeur.dateFin < valeur.dateDebut) {
    contexte.addIssue({
      code: z.ZodIssueCode.custom,
      message: "La date de fin précède la date de début.",
      path: ["dateFin"],
    });
  }
}

export const saisieTacheSchema = champsTache.strict().superRefine(verifierOrdreDates);

export type SaisieTache = z.output<typeof saisieTacheSchema>;

/** Modification partielle : mêmes bornes, aucun champ requis. */
export const modificationTacheSchema = champsTache
  .partial()
  .strip()
  .superRefine(verifierOrdreDates);

export type ModificationTache = z.infer<typeof modificationTacheSchema>;

export const PRIORITES_TACHE = PRIORITES;
