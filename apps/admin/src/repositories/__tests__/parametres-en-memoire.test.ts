import { describe, expect, it, vi } from "vitest";

import { PARAMETRES_DEMO } from "@/fixtures/parametres";
import { ParametresEnMemoire } from "../parametres-en-memoire";

import type { ActeurAudit } from "@/domaine/activite";
import type { SaisieParametres } from "@/schemas/parametres";

const ACTEUR: ActeurAudit = {
  id: "3f1a2b7c-9d4e-4f60-8a1b-2c3d4e5f6a7b",
  role: "ADMIN",
  nom: "Aïssa Mballa",
};

function saisieDemo(): SaisieParametres {
  return {
    identite: { ...PARAMETRES_DEMO.identite },
    exploitation: { ...PARAMETRES_DEMO.exploitation },
    notifications: { ...PARAMETRES_DEMO.notifications },
  };
}

describe("ParametresEnMemoire", () => {
  it("lit les paramètres pour un rôle autorisé", async () => {
    const magasin = new ParametresEnMemoire(PARAMETRES_DEMO, ACTEUR);
    await expect(magasin.lire()).resolves.toEqual(PARAMETRES_DEMO);
  });

  it("refuse la lecture sans settings.read", async () => {
    const magasin = new ParametresEnMemoire(PARAMETRES_DEMO, {
      ...ACTEUR,
      role: "CHEF_DE_PROJET",
    });
    await expect(magasin.lire()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("enregistre une modification et la signe", async () => {
    const magasin = new ParametresEnMemoire(
      PARAMETRES_DEMO,
      ACTEUR,
      undefined,
      () => "2026-11-28T04:00:00.000Z"
    );
    const saisie = saisieDemo();
    saisie.exploitation.delaiReponseHeures = 48;

    const resultat = await magasin.enregistrer(saisie);
    expect(resultat.exploitation.delaiReponseHeures).toBe(48);
    expect(resultat.misAJourLe).toBe("2026-11-28T04:00:00.000Z");
    expect(resultat.modifiePar).toBe("Aïssa Mballa");
  });

  it("refuse une saisie invalide sans rien écrire", async () => {
    const journal = vi.fn();
    const magasin = new ParametresEnMemoire(PARAMETRES_DEMO, ACTEUR, journal);
    const saisie = saisieDemo();
    saisie.exploitation.maintenance = true;
    saisie.exploitation.messageMaintenance = null;

    await expect(magasin.enregistrer(saisie)).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
    expect(journal).not.toHaveBeenCalled();
    expect((await magasin.lire()).exploitation.maintenance).toBe(false);
  });

  it("n'écrit rien quand le contenu est identique", async () => {
    const journal = vi.fn();
    const magasin = new ParametresEnMemoire(PARAMETRES_DEMO, ACTEUR, journal);

    const resultat = await magasin.enregistrer(saisieDemo());
    expect(resultat.misAJourLe).toBe(PARAMETRES_DEMO.misAJourLe);
    expect(journal).not.toHaveBeenCalled();
  });

  it("journalise uniquement les champs modifiés", async () => {
    const journal = vi.fn();
    const magasin = new ParametresEnMemoire(PARAMETRES_DEMO, ACTEUR, journal);
    const saisie = saisieDemo();
    saisie.identite.ville = "Yaoundé";

    await magasin.enregistrer(saisie);
    expect(journal).toHaveBeenCalledWith({
      action: "SETTING_CHANGE",
      entite: "Parametre",
      entiteId: null,
      resume: "Paramètres de la plateforme mis à jour",
      ancien: { "identite.ville": "Douala" },
      nouveau: { "identite.ville": "Yaoundé" },
    });
  });

  it("ne laisse pas l'appelant corrompre le singleton", async () => {
    const magasin = new ParametresEnMemoire(PARAMETRES_DEMO, ACTEUR);
    const lu = await magasin.lire();
    lu.identite.ville = "Kribi";

    expect((await magasin.lire()).identite.ville).toBe("Douala");
  });

  it("refuse une source invalide au montage", () => {
    const invalide = { ...PARAMETRES_DEMO, identite: { ...PARAMETRES_DEMO.identite, ville: "" } };
    expect(() => new ParametresEnMemoire(invalide, ACTEUR)).toThrow(/invalides/);
  });
});
