import { describe, expect, it } from "vitest";

import { EVENEMENTS_AUDIT_DEMO } from "@/fixtures/activite";
import { schemaIdentifiant } from "@/schemas/base";
import { JournalAuditEnMemoire } from "../journal-audit-en-memoire";

import type { ActeurAudit } from "@/domaine/activite";

const ACTEUR: ActeurAudit = {
  id: "3f1a2b7c-9d4e-4f60-8a1b-2c3d4e5f6a7b",
  role: "ADMIN",
  nom: "Samuel Talla",
};

describe("JournalAuditEnMemoire", () => {
  it("lit le journal du plus récent au plus ancien", async () => {
    const magasin = new JournalAuditEnMemoire([...EVENEMENTS_AUDIT_DEMO].reverse(), ACTEUR);
    const evenements = await magasin.lister();

    expect(evenements).toHaveLength(EVENEMENTS_AUDIT_DEMO.length);
    expect(evenements[0]?.id).toBe(EVENEMENTS_AUDIT_DEMO[0]?.id);
    expect(evenements.every((e, i) => i === 0 || Date.parse(e.creeLe) <= Date.parse(evenements[i - 1]!.creeLe))).toBe(true);
  });

  it("refuse la lecture à un chef de projet", async () => {
    const magasin = new JournalAuditEnMemoire(EVENEMENTS_AUDIT_DEMO, {
      ...ACTEUR,
      role: "CHEF_DE_PROJET",
    });
    await expect(magasin.lister()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("refuse la lecture à un client", async () => {
    const magasin = new JournalAuditEnMemoire(EVENEMENTS_AUDIT_DEMO, {
      ...ACTEUR,
      role: "CLIENT",
    });
    await expect(magasin.lister()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("signe une écriture avec l'acteur et l'horloge injectée", async () => {
    const magasin = new JournalAuditEnMemoire(
      EVENEMENTS_AUDIT_DEMO,
      ACTEUR,
      () => "2026-11-28T04:00:00.000Z"
    );

    const evenement = magasin.consigner({
      action: "UPDATE",
      entite: "Contenu",
      entiteId: null,
      resume: "Mise à jour d'un contenu",
      ancien: { titre: "Avant" },
      nouveau: { titre: "Après" },
    });

    expect(schemaIdentifiant.safeParse(evenement.id).success).toBe(true);
    expect(evenement.acteurId).toBe(ACTEUR.id);
    expect(evenement.acteurNom).toBe(ACTEUR.nom);
    expect(evenement.creeLe).toBe("2026-11-28T04:00:00.000Z");
    expect(evenement.ip).toBeNull();
    expect((await magasin.lister())[0]?.resume).toBe("Mise à jour d'un contenu");
  });

  it("refuse une entrée invalide", () => {
    const magasin = new JournalAuditEnMemoire(EVENEMENTS_AUDIT_DEMO, ACTEUR);
    expect(() =>
      magasin.consigner({
        action: "PIRATAGE",
        entite: "Contenu",
        entiteId: null,
        resume: "Invalide",
        ancien: null,
        nouveau: null,
      })
    ).toThrow();
  });

  it("ne laisse pas l'appelant corrompre le journal", async () => {
    const magasin = new JournalAuditEnMemoire(EVENEMENTS_AUDIT_DEMO, ACTEUR);
    const lus = await magasin.lister();
    lus[0]!.resume = "Falsifié";

    expect((await magasin.lister())[0]?.resume).not.toBe("Falsifié");
  });

  it("refuse deux événements de même identifiant", () => {
    expect(
      () =>
        new JournalAuditEnMemoire(
          [EVENEMENTS_AUDIT_DEMO[0]!, EVENEMENTS_AUDIT_DEMO[0]!],
          ACTEUR
        )
    ).toThrow(/identifiant/);
  });
});
