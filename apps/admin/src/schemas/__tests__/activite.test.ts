import { describe, expect, it } from "vitest";

import { EVENEMENTS_AUDIT_DEMO } from "@/fixtures/activite";
import {
  schemaEntreeAudit,
  schemaEvenementAudit,
  schemaFiltresActivite,
} from "../activite";

describe("schémas de l'activité", () => {
  it("accepte le journal de démonstration", () => {
    const resultat = schemaEvenementAudit.array().safeParse(EVENEMENTS_AUDIT_DEMO);
    expect(resultat.success).toBe(true);
  });

  it("refuse une action ou une entité inconnue", () => {
    const action = { ...EVENEMENTS_AUDIT_DEMO[0], action: "PIRATAGE" };
    expect(schemaEvenementAudit.safeParse(action).success).toBe(false);

    const entite = { ...EVENEMENTS_AUDIT_DEMO[0], entite: "Inconnue" };
    expect(schemaEvenementAudit.safeParse(entite).success).toBe(false);
  });

  it("refuse un identifiant ou une date invalide", () => {
    const identifiant = { ...EVENEMENTS_AUDIT_DEMO[0], id: "pas-un-uuid" };
    expect(schemaEvenementAudit.safeParse(identifiant).success).toBe(false);

    const date = { ...EVENEMENTS_AUDIT_DEMO[0], creeLe: "hier" };
    expect(schemaEvenementAudit.safeParse(date).success).toBe(false);
  });

  it("refuse un champ inconnu et un résumé vide", () => {
    const inconnu = { ...EVENEMENTS_AUDIT_DEMO[0], intrusion: true };
    expect(schemaEvenementAudit.safeParse(inconnu).success).toBe(false);

    const resume = { ...EVENEMENTS_AUDIT_DEMO[0], resume: "" };
    expect(schemaEvenementAudit.safeParse(resume).success).toBe(false);
  });

  it("valide une entrée d'audit sans identité d'acteur", () => {
    const resultat = schemaEntreeAudit.safeParse({
      action: "UPDATE",
      entite: "Contenu",
      entiteId: null,
      resume: "Mise à jour d'un contenu",
      ancien: { titre: "Avant" },
      nouveau: { titre: "Après" },
    });
    expect(resultat.success).toBe(true);
  });

  it("refuse une période inconnue", () => {
    const resultat = schemaFiltresActivite.safeParse({
      recherche: "",
      action: null,
      entite: null,
      periode: "1AN",
    });
    expect(resultat.success).toBe(false);
  });
});
