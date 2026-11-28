import { describe, expect, it } from "vitest";

import { PARAMETRES_DEMO } from "@/fixtures/parametres";
import {
  schemaParametresPlateforme,
  schemaSaisieParametres,
} from "../parametres";

import type { SaisieParametres } from "../parametres";

function saisieDemo(): SaisieParametres {
  return {
    identite: { ...PARAMETRES_DEMO.identite },
    exploitation: { ...PARAMETRES_DEMO.exploitation },
    notifications: { ...PARAMETRES_DEMO.notifications },
  };
}

describe("schémas des paramètres", () => {
  it("accepte les réglages de démonstration", () => {
    const resultat = schemaParametresPlateforme.safeParse(PARAMETRES_DEMO);
    expect(resultat.success).toBe(true);
  });

  it("refuse un champ inconnu plutôt que de l'ignorer", () => {
    const saisie = { ...saisieDemo(), champsLibre: "non" };
    expect(schemaSaisieParametres.safeParse(saisie).success).toBe(false);

    const identite = {
      ...saisieDemo(),
      identite: { ...PARAMETRES_DEMO.identite, intrusion: "non" },
    };
    expect(schemaSaisieParametres.safeParse(identite).success).toBe(false);
  });

  it("exige un message quand la maintenance est active", () => {
    const saisie = saisieDemo();
    saisie.exploitation.maintenance = true;
    saisie.exploitation.messageMaintenance = null;

    const resultat = schemaSaisieParametres.safeParse(saisie);
    expect(resultat.success).toBe(false);
    if (!resultat.success) {
      expect(resultat.error.issues[0]?.path).toEqual([
        "exploitation",
        "messageMaintenance",
      ]);
    }
  });

  it("accepte une maintenance expliquée", () => {
    const saisie = saisieDemo();
    saisie.exploitation.maintenance = true;
    saisie.exploitation.messageMaintenance =
      "Intervention planifiée sur la base de données.";

    expect(schemaSaisieParametres.safeParse(saisie).success).toBe(true);
  });

  it("refuse une adresse de copie invalide", () => {
    const saisie = saisieDemo();
    saisie.notifications.emailCopie = "pas-une-adresse";
    expect(schemaSaisieParametres.safeParse(saisie).success).toBe(false);
  });

  it("borne les délais et les seuils", () => {
    for (const valeur of [0, 73, 2.5]) {
      const saisie = saisieDemo();
      saisie.exploitation.delaiReponseHeures = valeur;
      expect(schemaSaisieParametres.safeParse(saisie).success).toBe(false);
    }

    const saisie = saisieDemo();
    saisie.exploitation.seuilAlertePaiementHeures = 0;
    expect(schemaSaisieParametres.safeParse(saisie).success).toBe(false);
  });
});
