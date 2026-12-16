import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import { isAbsolute, resolve } from "node:path";

import { ApiError } from "@/backend/core/errors";

import type { StockagePieces } from "./service";

/**
 * Stockage local privé des pièces jointes.
 *
 * Le répertoire est hors `public/` : aucun fichier n'est jamais servi par le
 * site, seul le back-office y accède. L'écriture est atomique (fichier
 * temporaire puis renommage) pour qu'un crash ne laisse pas de brouillon.
 * Le chemin demandé est toujours vérifié sous la racine — défense en
 * profondeur au cas où un appelant assemblerait un chemin hostile.
 */
export class StockagePiecesLocal implements StockagePieces {
  private readonly racine: string;

  constructor(racine: string) {
    if (!isAbsolute(racine)) {
      throw new ApiError("INTERNE", "Le répertoire de stockage doit être absolu.", 500);
    }
    this.racine = resolve(racine);
  }

  async ecrire(cheminRelatif: string, octets: Uint8Array): Promise<void> {
    const cheminComplet = resolve(this.racine, cheminRelatif);
    if (!cheminComplet.startsWith(this.racine + "/")) {
      throw new ApiError("INTERNE", "Chemin de stockage invalide.", 500);
    }

    const dossier = cheminComplet.slice(0, cheminComplet.lastIndexOf("/"));
    await mkdir(dossier, { recursive: true });
    const temporaire = cheminComplet + ".tmp-" + Date.now();
    await writeFile(temporaire, octets);
    await rename(temporaire, cheminComplet);
  }

  /** Suppression silencieuse : une pièce déjà absente n'est pas une erreur. */
  async supprimer(cheminRelatif: string): Promise<void> {
    const cheminComplet = resolve(this.racine, cheminRelatif);
    if (!cheminComplet.startsWith(this.racine + "/")) {
      throw new ApiError("INTERNE", "Chemin de stockage invalide.", 500);
    }
    await rm(cheminComplet, { force: true });
  }
}
