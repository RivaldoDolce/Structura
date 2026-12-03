import { describe, expect, it } from "vitest";

import {
  ACTIONS_AUDIT,
  ENTITES_AUDIT,
  LIBELLES_ACTIONS_AUDIT,
  LIBELLES_ENTITES_AUDIT,
  filtrerEvenements,
  mesuresActivite,
} from "../activite";

import type { ActionAudit, EntiteAudit, EvenementAudit } from "@/schemas/activite";

function evenement(
  id: string,
  action: ActionAudit,
  entite: EntiteAudit,
  creeLe: string,
  acteurNom: string,
  resume: string,
  acteurId = "3f1a2b7c-9d4e-4f60-8a1b-2c3d4e5f6a7b"
): EvenementAudit {
  return {
    id,
    acteurId,
    acteurNom,
    action,
    entite,
    entiteId: null,
    resume,
    ancien: null,
    nouveau: null,
    ip: "196.207.44.18",
    creeLe,
  };
}

const MAINTENANT = new Date("2026-11-28T12:00:00.000Z");
const SANS_FILTRE = { recherche: "", action: null, entite: null, periode: null };

const EVENEMENTS = [
  evenement("a1", "UPDATE", "Contenu", "2026-11-28T10:00:00.000Z", "Samuel Talla", "Mise à jour du guide"),
  evenement("a2", "ROLE_CHANGE", "Utilisateur", "2026-11-26T10:00:00.000Z", "Nadine Fotso", "Rôle de Claude Ndzana", "b2c3d4e5-6666-4a5b-8c9d-000000000002"),
  evenement("a3", "SETTING_CHANGE", "Parametre", "2026-11-20T10:00:00.000Z", "Claude Ndzana", "Réglages de la plateforme", "c3d4e5f6-7777-4a5b-8c9d-000000000003"),
  evenement("a4", "PUBLISH", "SectionMetier", "2026-11-27T10:00:00.000Z", "Samuel Talla", "Publication de la section Charpente"),
];

describe("journal d'activité", () => {
  it("trie du plus récent au plus ancien", () => {
    const resultat = filtrerEvenements(EVENEMENTS, SANS_FILTRE, MAINTENANT);
    expect(resultat.map((evenement) => evenement.id)).toEqual(["a1", "a4", "a2", "a3"]);
  });

  it("filtre par période sans dépendre de l'heure du test", () => {
    const filtres = { ...SANS_FILTRE, periode: "24H" as const };
    expect(filtrerEvenements(EVENEMENTS, filtres, MAINTENANT)).toHaveLength(1);

    const septJours = filtrerEvenements(EVENEMENTS, { ...filtres, periode: "7J" }, MAINTENANT);
    expect(septJours.map((evenement) => evenement.id)).toEqual(["a1", "a4", "a2"]);

    const trenteJours = filtrerEvenements(EVENEMENTS, { ...filtres, periode: "30J" }, MAINTENANT);
    expect(trenteJours).toHaveLength(4);
  });

  it("cherche sans tenir compte des accents ni des libellés techniques", () => {
    const filtres = { ...SANS_FILTRE, recherche: "samuel" };
    expect(filtrerEvenements(EVENEMENTS, filtres, MAINTENANT).map((e) => e.id)).toEqual([
      "a1",
      "a4",
    ]);

    const libelle = { ...SANS_FILTRE, recherche: "changement de role" };
    expect(filtrerEvenements(EVENEMENTS, libelle, MAINTENANT).map((e) => e.id)).toEqual([
      "a2",
    ]);
  });

  it("combine action et entité", () => {
    const resultat = filtrerEvenements(
      EVENEMENTS,
      { recherche: "", action: "ROLE_CHANGE", entite: "Utilisateur", periode: null },
      MAINTENANT
    );
    expect(resultat.map((e) => e.id)).toEqual(["a2"]);

    const publication = filtrerEvenements(
      EVENEMENTS,
      { recherche: "", action: "PUBLISH", entite: null, periode: null },
      MAINTENANT
    );
    expect(publication).toHaveLength(1);
  });

  it("résume le journal pour le cartouche", () => {
    const mesures = mesuresActivite(EVENEMENTS);
    expect(mesures.total).toBe(4);
    expect(mesures.acteurs).toBe(3);
    expect(mesures.sensibles).toBe(2);
    expect(mesures.dernier?.id).toBe("a1");
  });

  it("distingue deux acteurs homonymes par leur identifiant", () => {
    const homonyme = evenement(
      "a5",
      "LOGIN",
      "Utilisateur",
      "2026-11-28T11:00:00.000Z",
      "Nadine Fotso",
      "Connexion au back-office",
      "d4e5f6a7-8888-4a5b-8c9d-000000000004"
    );

    expect(mesuresActivite([...EVENEMENTS, homonyme]).acteurs).toBe(4);
  });

  it("donne un libellé français à chaque action et chaque entité", () => {
    expect(Object.keys(LIBELLES_ACTIONS_AUDIT).sort()).toEqual([...ACTIONS_AUDIT].sort());
    expect(Object.keys(LIBELLES_ENTITES_AUDIT).sort()).toEqual([...ENTITES_AUDIT].sort());
  });
});
