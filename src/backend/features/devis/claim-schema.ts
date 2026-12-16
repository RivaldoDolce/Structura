import { z } from "zod";

import { CLAIM_TOKEN_PATTERN } from "@/backend/security/tokens";

/**
 * Jeton de réclamation : 256 bits encodés en base64url, ni espaces internes
 * ni champ supplémentaire. Le nettoyage des bords tolère un copier-coller sans
 * élargir l alphabet accepté.
 */
export const quoteClaimSchema = z
  .object({
    token: z.string().trim().regex(CLAIM_TOKEN_PATTERN, "Le jeton de réclamation est invalide."),
  })
  .strict();

export type QuoteClaimRequest = z.infer<typeof quoteClaimSchema>;
