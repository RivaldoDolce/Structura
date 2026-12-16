-- Tâches financières : une tâche peut porter un montant à réunir (échéance
-- client). Les tâches sans montant restent libres : la notification J-14
-- ne s'applique qu'aux tâches payantes.
ALTER TABLE "taches" ADD COLUMN "montant_fcfa" DECIMAL(12, 0);

-- Pièces jointes des demandes de devis : stockées hors base, le chemin est
-- unique par ligne et la pièce n'appartient qu'à une demande de devis.
CREATE TABLE "fichiers_devis" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "devis_id" UUID,
    "nom_original" TEXT NOT NULL,
    "chemin_stocke" TEXT NOT NULL UNIQUE,
    "mime" TEXT NOT NULL,
    "taille" INTEGER NOT NULL,
    "cree_le" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX "fichiers_devis_devis_id_idx" ON "fichiers_devis"("devis_id");
CREATE INDEX "fichiers_devis_cree_le_idx" ON "fichiers_devis"("cree_le");

ALTER TABLE "fichiers_devis" ADD CONSTRAINT "fichiers_devis_devis_id_fkey" FOREIGN KEY ("devis_id") REFERENCES "devis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Déduplication durcie en base : une seule notification de paiement par
-- tâche et par utilisateur, même si deux exécutions du cron se croisent.
CREATE UNIQUE INDEX "notifications_paiement_tache_unique"
  ON "notifications" ("user_id", (("metadata"->>'tacheId')))
  WHERE "type" = 'PAIEMENT_TACHE';
