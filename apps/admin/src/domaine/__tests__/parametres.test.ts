import { describe, expect, it } from "vitest";

import { PARAMETRES_DEMO } from "@/fixtures/parametres";
import {
  differencesParametres,
  estMaintenanceActive,
  parametresEquivalents,
  resumeParametres,
} from "../parametres";

import type { SaisieParametres } from "@/schemas/parametres";

function saisieDemo(): SaisieParametres {
  return {
    identite: { ...PARAMETRES_DEMO.identite },
    exploitation: { ...PARAMETRES_DEMO.exploitation },
    notifications: { ...PARAMETRES_DEMO.notifications },
  };
}

describe("paramètres de la plateforme", () => {
  it("compare le contenu sans tenir compte de l'horodatage", () => {
    const gauche = saisieDemo();
    const droite = saisieDemo();

    expect(parametresEquivalents(gauche, droite)).toBe(true);
  });

  it("détecte une modification réelle", () => {
    const gauche = saisieDemo();
    const droite = saisieDemo();
    droite.exploitation.delaiReponseHeures = 48;

    expect(parametresEquivalents(gauche, droite)).toBe(false);
  });

  it("résume l'exploitation en une phrase", () => {
    const parametres = saisieDemo();
    expect(resumeParametres(parametres)).toBe("Réponse promise sous 24 h");
    expect(estMaintenanceActive(parametres)).toBe(false);

    parametres.exploitation.maintenance = true;
    parametres.exploitation.messageMaintenance = "Intervention sur la base de données.";
    expect(resumeParametres(parametres)).toBe("Maintenance active");
    expect(estMaintenanceActive(parametres)).toBe(true);
  });

  it("ne journalise que les champs qui ont changé", () => {
    const avant = saisieDemo();
    const apres = saisieDemo();
    apres.identite.ville = "Yaoundé";
    apres.exploitation.maintenance = true;
    apres.exploitation.messageMaintenance = "Intervention planifiée.";

    const difference = differencesParametres(avant, apres);
    expect(difference?.ancien).toEqual({
      "identite.ville": "Douala",
      "exploitation.maintenance": false,
      "exploitation.messageMaintenance": null,
    });
    expect(difference?.nouveau).toEqual({
      "identite.ville": "Yaoundé",
      "exploitation.maintenance": true,
      "exploitation.messageMaintenance": "Intervention planifiée.",
    });
  });

  it("ne renvoie aucune différence pour un contenu identique", () => {
    expect(differencesParametres(saisieDemo(), saisieDemo())).toBeNull();
  });
});
