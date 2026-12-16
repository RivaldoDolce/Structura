-- Invariants portes par PostgreSQL : ils restent vrais meme si un script,
-- une migration future ou un acces direct contourne la couche applicative.

-- Une seule attribution active par chantier. Les doublons historiques sont
-- resolus en conservant la ligne la plus recente, puis les autres sont
-- desactivees sans réécrire leur date de revocation si elle existe deja.
WITH classement AS (
  SELECT
    id,
    row_number() OVER (
      PARTITION BY chantier_id
      ORDER BY cree_le DESC, id DESC
    ) AS rang
  FROM attributions_chantier
  WHERE active = true
)
UPDATE attributions_chantier AS attribution
SET active = false,
    cle_active = NULL,
    revoquee_le = COALESCE(attribution.revoquee_le, now())
FROM classement
WHERE attribution.id = classement.id
  AND classement.rang > 1;

UPDATE attributions_chantier SET cle_active = NULL;
UPDATE attributions_chantier
SET cle_active = chantier_id
WHERE active = true;

ALTER TABLE attributions_chantier
  ADD CONSTRAINT attributions_chantier_coherence_active
  CHECK (
    (active = true AND cle_active IS NOT NULL AND cle_active = chantier_id)
    OR (active = false AND cle_active IS NULL)
  );

-- L avancement expose au client reste dans une plage affichable et testable.
UPDATE chantiers SET pourcentage_avancement = 0 WHERE pourcentage_avancement < 0;
UPDATE chantiers SET pourcentage_avancement = 100 WHERE pourcentage_avancement > 100;

ALTER TABLE chantiers
  ADD CONSTRAINT chantiers_avancement_borne
  CHECK (pourcentage_avancement BETWEEN 0 AND 100);

-- Les purge et exports d audit filtrent par date.
CREATE INDEX audit_logs_cree_le_idx ON audit_logs (cree_le);
