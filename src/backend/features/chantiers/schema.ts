import { PhaseChantier } from "@prisma/client";
import { z } from "zod";

/** Contrats de mutation des chantiers : stricts et bornes. */
export const avancementSchema = z
  .object({
    pourcentageAvancement: z.number().int().min(0).max(100),
    phaseActuelle: z.nativeEnum(PhaseChantier),
  })
  .strict();

export type AvancementInput = z.infer<typeof avancementSchema>;

export const attributionSchema = z
  .object({
    chefProjetId: z.string().uuid("Chef de projet invalide."),
  })
  .strict();

export type AttributionInput = z.infer<typeof attributionSchema>;
