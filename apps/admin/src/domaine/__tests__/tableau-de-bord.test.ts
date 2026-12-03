import { describe, expect, it } from "vitest";

import {
  compteursMetier,
  dernierePublication,
  repartitionParPhase,
  segmentsPipeline,
  seriePublications,
} from "../tableau-de-bord";

import type { EvenementAudit } from "@/schemas/activite";

/**
 * Les séries du tableau de bord sont des projections, pas des valeurs posées.
 *
 * Un chiffre de graphique recopié dans un fixture peut contredire la liste
 * qu'il prétend résumer — et c'est le graphique qu'on croit, parce qu'il est
 * plus grand que le tableau. Ces trois fonctions ne font donc que dériver ce
 * que les dépôts savent déjà.
 */

/** Un événement d'audit réduit au strict besoin des séries. */
function evenement(action: EvenementAudit["action"], creeLe: string): EvenementAudit {
  return {
    id: "550e8400-e29b-41d4-a716-446655440000",
    action,
    entite: "Contenu",
    entiteId: null,
    resume: "a publié « Ferraillage dalle R+1 »",
    ancien: null,
    nouveau: null,
    acteurId: null,
    acteurNom: "Samuel Talla",
    ip: null,
    creeLe,
  };
}

describe("seriePublications", () => {
  // Un lundi : les semaines de la série commencent toutes le lundi.
  const MAINTENANT = new Date("2026-09-28T12:00:00.000Z");

  it("compte les publications de la semaine courante dans le dernier point", () => {
    const serie = seriePublications([evenement("PUBLISH", "2026-09-28T08:00:00.000Z")], MAINTENANT);

    expect(serie).toHaveLength(12);
    expect(serie.at(-1)).toEqual({ libelle: "28/09", valeur: 1 });
  });

  it("ignore tout ce qui n'est pas une publication", () => {
    const serie = seriePublications(
      [
        evenement("PUBLISH", "2026-09-28T08:00:00.000Z"),
        evenement("UPDATE", "2026-09-28T09:00:00.000Z"),
        evenement("LOGIN", "2026-09-28T10:00:00.000Z"),
      ],
      MAINTENANT
    );

    expect(serie.reduce((total, point) => total + point.valeur, 0)).toBe(1);
  });

  it("remplit les douze semaines, y compris les semaines sans activité", () => {
    // Une semaine vide doit rester visible : une série qui ne montre que les
    // semaines pleines exagère le rythme de l'équipe.
    const serie = seriePublications([evenement("PUBLISH", "2026-08-03T08:00:00.000Z")], MAINTENANT);

    expect(serie).toHaveLength(12);
    expect(serie[0]).toEqual({ libelle: "13/07", valeur: 0 });
    expect(serie[3]).toEqual({ libelle: "03/08", valeur: 1 });
    expect(serie.map((point) => point.libelle)).toEqual([
      "13/07",
      "20/07",
      "27/07",
      "03/08",
      "10/08",
      "17/08",
      "24/08",
      "31/08",
      "07/09",
      "14/09",
      "21/09",
      "28/09",
    ]);
  });

  it("oublie ce qui précède la douzième semaine", () => {
    const serie = seriePublications([evenement("PUBLISH", "2025-01-06T08:00:00.000Z")], MAINTENANT);
    expect(serie.reduce((total, point) => total + point.valeur, 0)).toBe(0);
  });

  it("tolère une liste vide sans produire de division par zéro", () => {
    const serie = seriePublications([], MAINTENANT);
    expect(serie).toHaveLength(12);
    expect(serie.every((point) => point.valeur === 0)).toBe(true);
  });
});

describe("segmentsPipeline", () => {
  it("suit l'ordre de transformation de la demande", () => {
    const segments = segmentsPipeline({ leads: 42, devis: 12, commandes: 8, chantiers: 5 });

    expect(segments.map((segment) => segment.id)).toEqual([
      "leads",
      "devis",
      "commandes",
      "chantiers",
    ]);
    expect(segments.map((segment) => segment.valeur)).toEqual([42, 12, 8, 5]);
    expect(segments[0]?.libelle).toBe("Leads");
  });
});

describe("repartitionParPhase", () => {
  it("compte les chantiers de chaque phase, dans l'ordre de construction", () => {
    const repartition = repartitionParPhase([
      { phase: "ELEVATION" },
      { phase: "ELEVATION" },
      { phase: "ETUDE" },
      { phase: "LIVRAISON" },
    ]);

    expect(repartition.map((segment) => segment.libelle)).toEqual([
      "Étude",
      "Élévation",
      "Livraison",
    ]);
    expect(repartition.reduce((total, segment) => total + segment.valeur, 0)).toBe(4);
    expect(repartition[1]?.valeur).toBe(2);
  });

  it("ne garde que les phases qui portent un chantier", () => {
    // Huit barres dont sept à zéro ne comparent rien : elles remplissent un
    // panneau. La phase vide n'est pas une information.
    const repartition = repartitionParPhase([{ phase: "FINITIONS" }]);
    expect(repartition).toEqual([{ id: "FINITIONS", libelle: "Finitions", valeur: 1 }]);
  });

  it("rend une répartition vide sans chantiers", () => {
    expect(repartitionParPhase([])).toEqual([]);
  });
});

describe("compteursMetier", () => {
  it("ne compte que ce qui attend encore une décision", () => {
    const compteurs = compteursMetier({
      leads: [{ statut: "NOUVEAU" }, { statut: "NOUVEAU" }, { statut: "PERDU" }],
      devis: [{ statut: "RECU" }, { statut: "EN_COURS" }, { statut: "ACCEPTE" }, { statut: "EXPIRE" }],
      commandes: [{ statut: "EN_ATTENTE" }, { statut: "PAYE" }],
      contenus: [{ statut: "BROUILLON" }, { statut: "PUBLIE" }, { statut: "BROUILLON" }],
    });

    expect(compteurs).toEqual({
      leadsNouveaux: 2,
      devisATraiter: 2,
      commandesEnAttente: 1,
      contenusBrouillons: 2,
    });
  });

  it("rend zéro plutôt qu'une valeur absente", () => {
    expect(compteursMetier({ leads: [], devis: [], commandes: [], contenus: [] })).toEqual({
      leadsNouveaux: 0,
      devisATraiter: 0,
      commandesEnAttente: 0,
      contenusBrouillons: 0,
    });
  });
});

describe("dernierePublication", () => {
  it("s'arrête à la publication la plus récente, pas au dernier événement", () => {
    const reference = dernierePublication([
      evenement("PUBLISH", "2026-09-21T08:00:00.000Z"),
      evenement("LOGIN", "2026-12-01T08:00:00.000Z"),
      evenement("PUBLISH", "2026-09-28T08:00:00.000Z"),
    ]);

    expect(reference?.toISOString()).toBe("2026-09-28T08:00:00.000Z");
  });

  it("rend null sans publication : la fenêtre retombe sur l'horloge", () => {
    expect(dernierePublication([evenement("LOGIN", "2026-09-28T08:00:00.000Z")])).toBeNull();
  });
});
