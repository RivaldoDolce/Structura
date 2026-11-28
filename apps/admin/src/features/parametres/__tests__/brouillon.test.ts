import { describe, expect, it } from "vitest";

import { PARAMETRES_DEMO } from "@/fixtures/parametres";
import { schemaSaisieParametres } from "@/schemas/parametres";

import {
  brouillonDepuis,
  brouillonModifie,
  erreursParametres,
  saisieDepuis,
} from "../brouillon";

describe("brouillon des paramètres", () => {
  it("convertit les nombres en texte et les valeurs absentes en vide", () => {
    const brouillon = brouillonDepuis(PARAMETRES_DEMO);

    expect(brouillon.delaiReponseHeures).toBe("24");
    expect(brouillon.messageMaintenance).toBe("");
    expect(brouillon.emailCopie).toBe("direction@structura.cm");
  });

  it("reconstruit une saisie valide depuis le brouillon", () => {
    const brouillon = brouillonDepuis(PARAMETRES_DEMO);
    const resultat = schemaSaisieParametres.safeParse(saisieDepuis(brouillon));

    expect(resultat.success).toBe(true);
    if (resultat.success) {
      expect(resultat.data).toMatchObject({
        identite: { nomCommercial: "Structura", ville: "Douala" },
        exploitation: { delaiReponseHeures: 24 },
      });
    }
  });

  it("ignore le message de maintenance quand elle est désactivée", () => {
    const brouillon = brouillonDepuis(PARAMETRES_DEMO);
    const resultat = schemaSaisieParametres.safeParse(
      saisieDepuis({
        ...brouillon,
        maintenance: false,
        messageMaintenance: "court",
      })
    );

    expect(resultat.success).toBe(true);
    if (resultat.success) {
      expect(resultat.data.exploitation.messageMaintenance).toBeNull();
    }
  });

  it("ne signale une modification que sur un contenu différent", () => {
    const brouillon = brouillonDepuis(PARAMETRES_DEMO);
    expect(brouillonModifie(brouillon, PARAMETRES_DEMO)).toBe(false);
    expect(
      brouillonModifie({ ...brouillon, ville: "Yaoundé" }, PARAMETRES_DEMO)
    ).toBe(true);
  });

  it("indexe les erreurs de Zod par chemin de champ", () => {
    const brouillon = brouillonDepuis(PARAMETRES_DEMO);
    const resultat = schemaSaisieParametres.safeParse(
      saisieDepuis({ ...brouillon, nomCommercial: "", delaiReponseHeures: "0" })
    );

    expect(resultat.success).toBe(false);
    if (!resultat.success) {
      const erreurs = erreursParametres(resultat.error);
      expect(erreurs["identite.nomCommercial"]).toBe("Nom commercial requis");
      expect(erreurs["exploitation.delaiReponseHeures"]).toBe("Délai hors bornes");
    }
  });
});
