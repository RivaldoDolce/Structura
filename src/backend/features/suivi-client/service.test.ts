import { describe, expect, it, vi } from "vitest";

import { createSuiviClientService, type SuiviClientRepository } from "./service";

const USER_ID = "3f1c2b44-3c56-4d1e-9d79-0f6a1f0f2a11";
const CHANTIER_ID = "5e6f7a8b-9c0d-4e1f-8a2b-3c4d5e6f7a99";

function construction() {
  const repository: SuiviClientRepository = {
    listerChantiers: vi.fn(async () => [
      {
        id: CHANTIER_ID,
        reference: "CH-2026-0001",
        titre: "Villa Bonapriso",
        localisation: "Douala",
        phaseActuelle: "FONDATIONS" as const,
        pourcentageAvancement: 35,
        dateFinPrevue: new Date("2026-06-30T00:00:00.000Z"),
      },
    ]),
    chargerChantier: vi.fn(async () => null),
    prochaineEcheance: vi.fn(async () => ({
      tacheId: "aa1b2c3d-4e5f-4671-8293-a4b5c6d7e8f9",
      titre: "Fondations",
      montantFcfa: 1_500_000,
      dateDebut: new Date("2026-01-25T00:00:00.000Z"),
    })),
  };
  const service = createSuiviClientService({
    repository,
    now: () => new Date("2026-01-15T10:00:00.000Z"),
  });
  return { repository, service };
}

describe("suivi client", () => {
  it("liste les chantiers du client avec leur prochaine échéance", async () => {
    const { service, repository } = construction();

    const chantiers = await service.listerChantiers(USER_ID);

    expect(repository.listerChantiers).toHaveBeenCalledWith(USER_ID);
    expect(chantiers).toHaveLength(1);
    expect(chantiers[0].prochaineEcheance).toMatchObject({
      montantFcfa: 1_500_000,
      joursRestants: 9,
    });
  });

  it("refuse un chantier qui n'appartient pas au demandeur (404, pas 403)", async () => {
    const { service } = construction();

    // Le dépôt ne renvoie rien si le chantier appartient à autrui : l'absence
    // de ressource ne révèle pas son existence à un tiers.
    await expect(service.chargerChantier(USER_ID, CHANTIER_ID)).rejects.toMatchObject({
      status: 404,
    });
  });

  it("présente le détail d'un chantier appartenant au client", async () => {
    const { repository, service } = construction();
    vi.mocked(repository.chargerChantier).mockResolvedValue({
      id: CHANTIER_ID,
      reference: "CH-2026-0001",
      titre: "Villa Bonapriso",
      localisation: "Douala",
      phaseActuelle: "FONDATIONS" as const,
      pourcentageAvancement: 35,
      dateFinPrevue: null,
      taches: [
        {
          id: "aa1b2c3d-4e5f-4671-8293-a4b5c6d7e8f9",
          titre: "Fondations",
          statut: "EN_ATTENTE" as const,
          dateDebut: new Date("2026-01-25T00:00:00.000Z"),
          montantFcfa: 1_500_000,
        },
      ],
    });

    const detail = await service.chargerChantier(USER_ID, CHANTIER_ID);

    expect(repository.chargerChantier).toHaveBeenCalledWith(USER_ID, CHANTIER_ID);
    expect(detail!.prochaineEcheance).toMatchObject({ joursRestants: 9 });
    expect(detail!.taches).toHaveLength(1);
  });

  it("refuse un identifiant de chantier non UUID sans toucher au dépôt", async () => {
    const { service, repository } = construction();

    await expect(service.chargerChantier(USER_ID, "../etc/passwd")).rejects.toMatchObject({
      status: 404,
    });
    expect(repository.chargerChantier).not.toHaveBeenCalled();
  });
});
